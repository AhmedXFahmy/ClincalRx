import argparse
import json
import shutil
import sqlite3
import tempfile
import zipfile
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path


def extract_sqlite_from_apk(apk_path: Path, work_dir: Path) -> Path:
    extracted_zip = work_dir / "iMDX.zip"
    sqlite_path = work_dir / "iMDX.sqlite"

    with zipfile.ZipFile(apk_path) as apk:
        with apk.open("assets/iMDX.zip") as source, extracted_zip.open("wb") as target:
            shutil.copyfileobj(source, target)

    with zipfile.ZipFile(extracted_zip) as inner:
        with inner.open("iMDX.sqlite") as source, sqlite_path.open("wb") as target:
            shutil.copyfileobj(source, target)

    return sqlite_path


def rows(cur, sql, params=()):
    return [dict(row) for row in cur.execute(sql, params).fetchall()]


def write_json(path: Path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="\n") as handle:
        json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"))


def export_drugs(sqlite_path: Path, output_dir: Path, source_label: str):
    output_dir.mkdir(parents=True, exist_ok=True)
    details_dir = output_dir / "details"
    details_dir.mkdir(parents=True, exist_ok=True)

    con = sqlite3.connect(sqlite_path)
    con.row_factory = sqlite3.Row
    cur = con.cursor()

    about = rows(cur, "select dataset, version, bornDate, padlockDate, componentId, productId from drug_about")
    sections_raw = rows(cur, "select section_id, title from drug_section order by section_id")
    subsections_raw = rows(
        cur,
        "select sub_section_id, section_id, title from drug_sub_section order by section_id, sub_section_id",
    )
    section_by_id = {item["section_id"]: item for item in sections_raw}
    subsections_by_section = defaultdict(list)
    subsection_by_id = {}
    for item in subsections_raw:
        subsections_by_section[item["section_id"]].append(item)
        subsection_by_id[item["sub_section_id"]] = item

    sections = [
        {
            "sectionId": section["section_id"],
            "title": section["title"],
            "subSections": [
                {
                    "subSectionId": subsection["sub_section_id"],
                    "title": subsection["title"],
                }
                for subsection in subsections_by_section[section["section_id"]]
            ],
        }
        for section in sections_raw
    ]

    drug_idx = rows(cur, "select drug_id, title, has_generic from drug_idx order by upper(title), drug_id")
    generic_names = {
        row["drug_id"]: row["title"]
        for row in rows(cur, "select drug_id, title from drug_generic_name order by drug_id")
    }
    class_rows = rows(cur, "select class_id, title from drug_class_idx order by upper(title), class_id")
    class_members = rows(
        cur,
        "select class_id, title, drug_id from drug_class_int order by class_id, upper(title), drug_id",
    )

    names_by_drug = defaultdict(list)
    for item in drug_idx:
        names_by_drug[item["drug_id"]].append(
            {
                "title": item["title"],
                "hasGeneric": bool(item["has_generic"]),
            }
        )

    classes_by_id = {item["class_id"]: item["title"] for item in class_rows}
    classes_by_drug = defaultdict(dict)
    drugs_by_class = defaultdict(list)
    for item in class_members:
        class_id = item["class_id"]
        drug_id = item["drug_id"]
        class_title = classes_by_id.get(class_id, item["title"])
        classes_by_drug[drug_id][class_id] = class_title
        drugs_by_class[class_id].append({"drugId": drug_id, "title": item["title"]})

    monographs_by_drug = defaultdict(dict)
    for row in cur.execute("select drug_id, sub_section_id, monograph from drug_mono order by drug_id, sub_section_id"):
        monographs_by_drug[row["drug_id"]][row["sub_section_id"]] = row["monograph"] or ""

    null_subsections_by_drug = defaultdict(set)
    for row in cur.execute("select drug_id, sub_section_id from drug_null_sections order by drug_id, sub_section_id"):
        null_subsections_by_drug[row["drug_id"]].add(row["sub_section_id"])

    all_drug_ids = sorted(set(names_by_drug) | set(generic_names) | set(monographs_by_drug))
    drug_index = []

    for drug_id in all_drug_ids:
        names = names_by_drug.get(drug_id, [])
        generic_name = generic_names.get(drug_id)
        canonical_title = generic_name or (names[0]["title"] if names else str(drug_id))
        drug_classes = [
            {"classId": class_id, "title": title}
            for class_id, title in sorted(classes_by_drug.get(drug_id, {}).items(), key=lambda item: item[1].upper())
        ]
        monographs = monographs_by_drug.get(drug_id, {})
        null_subsections = null_subsections_by_drug.get(drug_id, set())

        logical_sections = []
        for section in sections_raw:
            logical_subsections = []
            for subsection in subsections_by_section[section["section_id"]]:
                sub_id = subsection["sub_section_id"]
                is_available = sub_id not in null_subsections
                monograph = monographs.get(sub_id, "")
                if is_available or sub_id in monographs:
                    logical_subsections.append(
                        {
                            "subSectionId": sub_id,
                            "title": subsection["title"],
                            "available": is_available,
                            "monograph": monograph,
                        }
                    )

            if logical_subsections:
                logical_sections.append(
                    {
                        "sectionId": section["section_id"],
                        "title": section["title"],
                        "subSections": logical_subsections,
                    }
                )

        detail = {
            "drugId": drug_id,
            "title": canonical_title,
            "genericName": generic_name,
            "names": names,
            "classes": drug_classes,
            "sections": logical_sections,
            "nullSubSectionIds": sorted(null_subsections),
        }
        write_json(details_dir / f"{drug_id}.json", detail)

        drug_index.append(
            {
                "drugId": drug_id,
                "title": canonical_title,
                "genericName": generic_name,
                "names": [name["title"] for name in names],
                "classes": [item["title"] for item in drug_classes],
                "sectionCount": len(logical_sections),
                "monographCount": len(monographs),
            }
        )

    classes = [
        {
            "classId": item["class_id"],
            "title": item["title"],
            "drugs": drugs_by_class.get(item["class_id"], []),
        }
        for item in class_rows
    ]

    metadata = {
        "generatedAtUtc": datetime.now(timezone.utc).isoformat(),
        "source": source_label,
        "extractedFrom": "assets/iMDX.zip/iMDX.sqlite",
        "about": about[0] if about else None,
        "counts": {
            "drugNameRows": len(drug_idx),
            "distinctDrugs": len(all_drug_ids),
            "genericNames": len(generic_names),
            "monographs": cur.execute("select count(*) from drug_mono").fetchone()[0],
            "classes": len(class_rows),
            "classLinks": len(class_members),
            "sections": len(sections_raw),
            "subSections": len(subsections_raw),
            "nullSections": cur.execute("select count(*) from drug_null_sections").fetchone()[0],
        },
    }

    write_json(output_dir / "metadata.json", metadata)
    write_json(output_dir / "sections.json", sections)
    write_json(output_dir / "classes.json", classes)
    write_json(output_dir / "drug-index.json", drug_index)

    sqlite_copy = output_dir / "iMDX.sqlite"
    if sqlite_path.resolve() != sqlite_copy.resolve():
        shutil.copyfile(sqlite_path, sqlite_copy)

    con.close()


def main():
    parser = argparse.ArgumentParser(description="Import Drug Reference APK SQLite data into ClinicalRx JSON files.")
    parser.add_argument("--apk", type=Path, help="Path to Drug_Reference APK.")
    parser.add_argument("--sqlite", type=Path, help="Path to an already extracted iMDX.sqlite file.")
    parser.add_argument("--output", type=Path, required=True, help="Output data/drugs directory.")
    parser.add_argument("--source-label", help="Human-readable source label to store in metadata.")
    args = parser.parse_args()

    if not args.apk and not args.sqlite:
        raise SystemExit("Provide either --apk or --sqlite.")

    if args.sqlite:
        sqlite_path = args.sqlite
        source_label = args.source_label or str(args.sqlite)
        export_drugs(sqlite_path, args.output, source_label)
    else:
        with tempfile.TemporaryDirectory(dir=args.output.parent, ignore_cleanup_errors=True) as temp:
            work_dir = Path(temp)
            sqlite_path = extract_sqlite_from_apk(args.apk, work_dir)
            source_label = args.source_label or str(args.apk)
            export_drugs(sqlite_path, args.output, source_label)


if __name__ == "__main__":
    main()
