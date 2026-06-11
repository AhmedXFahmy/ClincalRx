import argparse
import json
import sqlite3
from pathlib import Path


def load_json(path: Path):
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def main():
    parser = argparse.ArgumentParser(description="Verify exported drug JSON files against source iMDX.sqlite.")
    parser.add_argument("--sqlite", required=True, type=Path)
    parser.add_argument("--drugs-dir", required=True, type=Path)
    args = parser.parse_args()

    con = sqlite3.connect(args.sqlite)
    con.row_factory = sqlite3.Row
    cur = con.cursor()

    metadata = load_json(args.drugs_dir / "metadata.json")
    index = load_json(args.drugs_dir / "drug-index.json")
    sections = load_json(args.drugs_dir / "sections.json")
    classes = load_json(args.drugs_dir / "classes.json")
    details_dir = args.drugs_dir / "details"

    expected_counts = {
        "drugNameRows": cur.execute("select count(*) from drug_idx").fetchone()[0],
        "distinctDrugs": cur.execute("select count(distinct drug_id) from drug_generic_name").fetchone()[0],
        "genericNames": cur.execute("select count(*) from drug_generic_name").fetchone()[0],
        "monographs": cur.execute("select count(*) from drug_mono").fetchone()[0],
        "classes": cur.execute("select count(*) from drug_class_idx").fetchone()[0],
        "classLinks": cur.execute("select count(*) from drug_class_int").fetchone()[0],
        "sections": cur.execute("select count(*) from drug_section").fetchone()[0],
        "subSections": cur.execute("select count(*) from drug_sub_section").fetchone()[0],
        "nullSections": cur.execute("select count(*) from drug_null_sections").fetchone()[0],
    }

    problems = []
    if metadata["counts"] != expected_counts:
        problems.append(("metadata.counts", metadata["counts"], expected_counts))

    if len(index) != expected_counts["distinctDrugs"]:
        problems.append(("drug-index length", len(index), expected_counts["distinctDrugs"]))

    if len(list(details_dir.glob("*.json"))) != expected_counts["distinctDrugs"]:
        problems.append(("detail file count", len(list(details_dir.glob("*.json"))), expected_counts["distinctDrugs"]))

    if len(sections) != expected_counts["sections"]:
        problems.append(("sections length", len(sections), expected_counts["sections"]))

    if len(classes) != expected_counts["classes"]:
        problems.append(("classes length", len(classes), expected_counts["classes"]))

    section_rows = cur.execute("select section_id, title from drug_section order by section_id").fetchall()
    exported_section_titles = [(item["sectionId"], item["title"]) for item in sections]
    expected_section_titles = [(row["section_id"], row["title"]) for row in section_rows]
    if exported_section_titles != expected_section_titles:
        problems.append(("section order/titles", exported_section_titles, expected_section_titles))

    checked_drugs = 0
    checked_monographs = 0
    missing_monographs = []
    mismatch_monographs = []

    drug_rows = cur.execute("select drug_id, title from drug_generic_name order by drug_id").fetchall()
    for row in drug_rows:
        detail_path = details_dir / f"{row['drug_id']}.json"
        if not detail_path.exists():
            problems.append(("missing detail", row["drug_id"], detail_path))
            continue

        detail = load_json(detail_path)
        exported = {}
        for section in detail["sections"]:
            for sub in section["subSections"]:
                exported[sub["subSectionId"]] = sub.get("monograph", "")

        mono_rows = cur.execute(
            "select sub_section_id, monograph from drug_mono where drug_id = ? order by sub_section_id",
            (row["drug_id"],),
        ).fetchall()
        for mono in mono_rows:
            checked_monographs += 1
            actual = exported.get(mono["sub_section_id"])
            expected = mono["monograph"] or ""
            if actual is None:
                missing_monographs.append((row["drug_id"], mono["sub_section_id"]))
            elif actual != expected:
                mismatch_monographs.append((row["drug_id"], mono["sub_section_id"]))

        checked_drugs += 1

    print(json.dumps({
        "status": "ok" if not problems and not missing_monographs and not mismatch_monographs else "failed",
        "checkedDrugs": checked_drugs,
        "checkedMonographs": checked_monographs,
        "counts": expected_counts,
        "problems": problems[:10],
        "missingMonographs": missing_monographs[:10],
        "mismatchMonographs": mismatch_monographs[:10],
    }, ensure_ascii=False, indent=2))

    con.close()


if __name__ == "__main__":
    main()
