using ClinicalRx.Domain.Diseases;
using ClinicalRx.Domain.Guidelines;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Infrastructure.Persistence;

internal static class SurgicalProphylaxisSeedData
{
    private const string GuidelineIdCode = "SAP-SG-2022";
    private const string GuidelineTitle = "National Surgical Antibiotic Prophylaxis Guideline (Singapore)";
    private const string SourceUrl = "https://www.ncid.sg/Health-Professionals/Documents/NationalSAPGuidelineSingapore.pdf";

    public static IReadOnlyList<Disease> CreateDiseases()
        => Procedures.Select(p => MakeDisease(p.Code, p.Name, p.SectionTitle, p.Aliases)).ToArray();

    public static SeededProtocol CreateProtocol(IReadOnlyDictionary<string, Guid> diseaseIds)
    {
        var guideline = new Guideline
        {
            Code = GuidelineIdCode,
            Title = GuidelineTitle,
            Organization = "NCID Singapore / NASEP",
            LocalVersion = "1.0",
            SourceYear = 2022,
            SourceUrl = SourceUrl,
            ProtocolType = "Guideline",
            ClinicalCategory = "Surgical Prophylaxis",
            DiseaseId = diseaseIds.TryGetValue(Procedures[0].Code, out var firstDiseaseId) ? firstDiseaseId : null,
            Status = GuidelineStatus.Active,
            ApprovedAt = DateTimeOffset.UtcNow,
            ApprovedBy = "seed"
        };

        var sections = Procedures
            .GroupBy(p => new { p.SectionOrder, p.SectionTitle })
            .OrderBy(g => g.Key.SectionOrder)
            .Select(g => Section(guideline.Id, g.Key.SectionTitle, g.Key.SectionOrder))
            .ToArray();

        guideline.Sections.AddRange(sections);
        var sectionByTitle = sections.ToDictionary(s => s.Title, StringComparer.OrdinalIgnoreCase);
        var rules = new List<ClinicalRule>();

        foreach (var procedure in Procedures)
        {
            var section = sectionByTitle[procedure.SectionTitle];
            var rule = Rule(guideline.Id, section.Id, procedure, rules.Count + 1);
            rule.Conditions.Add(Condition(rule.Id, "diagnosisCode", "eq", procedure.Code));

            var order = 1;
            foreach (var block in procedure.Blocks)
            {
                rule.Recommendations.Add(Recommendation(rule.Id, block, order++));
            }

            rules.Add(rule);
        }

        return new SeededProtocol(guideline, rules, [], []);
    }

    public static bool IsSingaporeSapGuideline(Guideline guideline)
        => string.Equals(guideline.Code, GuidelineIdCode, StringComparison.OrdinalIgnoreCase);

    private static Disease MakeDisease(string code, string name, string section, IReadOnlyList<string> aliases)
    {
        var disease = new Disease
        {
            Code = code,
            DisplayName = name,
            Icd10Code = null,
            Specialty = "Surgical Prophylaxis",
            Aliases = aliases
                .Prepend(section)
                .Prepend("surgical prophylaxis")
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Select((alias, index) => new DiseaseAlias
                {
                    Alias = alias,
                    AliasType = index < 2 ? "category" : "synonym",
                    Weight = Math.Max(1, 10 - index)
                })
                .ToList()
        };

        disease.Aliases.ForEach(alias => alias.DiseaseId = disease.Id);
        return disease;
    }

    private static GuidelineSection Section(Guid guidelineId, string title, int order)
        => new()
        {
            GuidelineId = guidelineId,
            Title = title,
            SortOrder = order,
            Content = "Structured surgical antibiotic prophylaxis recommendations from Section 4 of the Singapore National SAP Guideline."
        };

    private static ClinicalRule Rule(Guid guidelineId, Guid sectionId, ProcedureSeed procedure, int priority)
        => new()
        {
            GuidelineId = guidelineId,
            GuidelineSectionId = sectionId,
            RuleName = procedure.Name,
            DiagnosisCode = procedure.Code,
            Priority = priority,
            IsActive = true,
            Status = RuleStatus.Active,
            SourceSectionTitle = procedure.SectionTitle,
            EvidenceText = null
        };

    private static RuleCondition Condition(Guid ruleId, string field, string op, string value)
        => new() { ClinicalRuleId = ruleId, Field = field, Operator = op, Value = value };

    private static TherapyRecommendation Recommendation(Guid ruleId, RecommendationBlock block, int order)
        => new()
        {
            ClinicalRuleId = ruleId,
            DrugName = block.Regimen,
            DrugClass = "surgical-prophylaxis-regimen",
            Dose = block.Dose,
            Frequency = block.Frequency,
            Duration = block.Duration,
            Route = block.Route,
            TherapyLine = block.Line,
            TherapyLineOrder = order,
            TherapyLineRationale = block.Rationale
        };

    private static RecommendationBlock First(string regimen, string duration, string? rationale = null)
        => new("First line", regimen, "See regimen", "Per protocol timing", duration, "As listed", rationale);

    private static RecommendationBlock Allergy(string regimen, string duration, string? rationale = null)
        => new("Alternative for Severe Penicillin Allergy", regimen, "See regimen", "Per protocol timing", duration, "As listed", rationale);

    private static RecommendationBlock Conditional(string label, string regimen, string duration, string? rationale = null)
        => new(label, regimen, "See regimen", "Per protocol timing", duration, "As listed", rationale);

    private static readonly ProcedureSeed[] Procedures =
    [
        P(1, "4.1. Breast Surgery", "Table 2", 12, "SURG_BREAST_CANCER_NO_RECON", "Breast cancer surgery without oncoplastic/reconstruction surgery",
            ["breast cancer surgery without reconstruction", "breast surgery no reconstruction"],
            First("Not recommended\nFor patients with risk factors: IV cefazolin 2g", "Single dose", "Risk factors: post neo-adjuvant chemotherapy; immunocompromised individuals."),
            Allergy("Not recommended\nFor patients with risk factors: IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg", "Single dose", "Risk factors: post neo-adjuvant chemotherapy; immunocompromised individuals.")),
        P(1, "4.1. Breast Surgery", "Table 2", 12, "SURG_BREAST_CANCER_RECON", "Breast cancer surgery with oncoplastic/reconstruction surgery",
            ["breast cancer surgery with reconstruction", "oncoplastic breast surgery"],
            First("IV cefazolin 2g; followed by IV cefazolin 1-2g q8h", "Up to 24 hours"),
            Allergy("IV clindamycin 600-900mg followed by 600mg q8h OR IV vancomycin 15-20mg/kg followed by 15mg/kg q12h", "Up to 24 hours")),
        P(1, "4.1. Breast Surgery", "Table 2", 12, "SURG_BREAST_LUMP_BIOPSY", "Breast lump excision biopsy / wire localisation excision biopsy",
            ["breast lump excision biopsy", "wire localisation excision biopsy"],
            First("Not recommended", "NA", "If prophylactic antibiotic is used, it should not exceed a single dose."),
            Allergy("Not recommended", "NA")),

        P(2, "4.2. Cardiothoracic and Vascular Surgery", "Table 3", 14, "SURG_CARDIAC_PROCEDURES", "Cardiac procedures",
            ["CABG", "valve replacement", "pacemaker insertion", "LVAD", "aortic dissection", "TEVAR"],
            First("IV cefazolin 2g; followed by IV cefazolin 1-2g q8h", "24-48 hours", "MRSA colonised: add IV vancomycin 15-20mg/kg, followed by 15mg/kg q12h. At onset of bypass, consider additional IV cefazolin 1-2g via bypass circuit."),
            Allergy("IV vancomycin 15-20mg/kg; followed by 15mg/kg q12h", "24-48 hours", "A 20mg/kg pre-operative vancomycin dose may be preferred to achieve tissue concentrations.")),
        P(2, "4.2. Cardiothoracic and Vascular Surgery", "Table 3", 14, "SURG_THORACIC_PROCEDURES", "Thoracic procedures",
            ["decortication", "lobectomy", "thymectomy", "VATS"],
            First("IV cefazolin 2g; MRSA colonised: IV vancomycin 15-20mg/kg", "Single dose"),
            Allergy("IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg", "Single dose")),
        P(2, "4.2. Cardiothoracic and Vascular Surgery", "Table 3", 14, "SURG_VASCULAR_PROCEDURES", "Vascular procedures",
            ["artery repair", "vein repair", "AVF", "AVG", "aortic stent graft"],
            First("IV cefazolin 2g followed by 1-2g q8h; MRSA colonised: IV vancomycin 15-20mg/kg followed by 15mg/kg q12h", "Up to 24 hours"),
            Allergy("IV clindamycin 600-900mg followed by 600mg q8h OR IV vancomycin 15-20mg/kg followed by 15mg/kg q12h", "Up to 24 hours")),
        P(2, "4.2. Cardiothoracic and Vascular Surgery", "Table 3", 14, "SURG_CARDIAC_VASCULAR_STENT", "Cardiac or vascular angioplasty / stent insertion",
            ["angioplasty", "stent insertion"],
            First("Not recommended", "NA"),
            Allergy("Not recommended", "NA")),

        P(3, "4.3. Gastrointestinal Surgery", "Table 4", 15, "SURG_APPENDICITIS", "Appendectomy",
            ["appendix surgery", "appendicectomy"],
            First("IV cefazolin 2g + IV metronidazole 500mg OR IV ceftriaxone 2g + IV metronidazole 500mg OR IV amoxicillin-clavulanic acid 1.2g", "Single dose"),
            Allergy("IV gentamicin 5mg/kg + IV metronidazole 500mg OR IV gentamicin 5mg/kg + IV clindamycin 600-900mg", "Single dose")),
        P(3, "4.3. Gastrointestinal Surgery", "Table 4", 15, "SURG_GASTRODUODENAL_OESOPHAGEAL", "Gastroduodenal and oesophageal surgery",
            ["gastroduodenal surgery", "oesophageal surgery", "esophageal surgery"],
            First("IV cefazolin 2g OR IV ceftriaxone 2g OR IV amoxicillin-clavulanic acid 1.2g", "Single dose"),
            Allergy("IV gentamicin 5mg/kg +/- IV clindamycin 600-900mg", "Single dose")),
        P(3, "4.3. Gastrointestinal Surgery", "Table 4", 15, "SURG_SMALL_BOWEL", "Small bowel surgery",
            ["small intestine surgery"],
            First("IV cefazolin 2g + IV metronidazole 500mg OR IV ceftriaxone 2g + IV metronidazole 500mg OR IV amoxicillin-clavulanic acid 1.2g", "Single dose"),
            Allergy("IV gentamicin 5mg/kg + IV metronidazole 500mg OR IV gentamicin 5mg/kg + IV clindamycin 600-900mg", "Single dose")),
        P(3, "4.3. Gastrointestinal Surgery", "Table 4", 15, "SURG_COLORECTAL", "Colorectal surgery",
            ["colon surgery", "rectal surgery", "colorectal"],
            First("IV cefazolin 2g + IV metronidazole 500mg OR IV ceftriaxone 2g + IV metronidazole 500mg OR IV amoxicillin-clavulanic acid 1.2g", "Single dose"),
            Allergy("IV gentamicin 5mg/kg + IV metronidazole 500mg OR IV gentamicin 5mg/kg + IV clindamycin 600-900mg", "Single dose", "Metronidazole may be preferred if the procedure traverses the lower GI tract."),
            Conditional("Oral prophylaxis with MBP", "PO neomycin sulfate 1g + PO erythromycin base 1g OR PO neomycin sulfate 1g + PO metronidazole 1g", "Three doses with MBP over approximately 10 hours the day before operation", "Need for MBP + PO prophylaxis to be decided by individual institution.")),
        P(3, "4.3. Gastrointestinal Surgery", "Table 4", 16, "SURG_HERNIOPLASTY_MESH", "Hernioplasty with mesh placement",
            ["hernia repair with mesh", "hernioplasty"],
            First("IV cefazolin 2g", "Single dose", "Recommendations mainly derived from inguinal/femoral hernia repairs."),
            Allergy("IV vancomycin 15mg/kg", "Single dose")),
        P(3, "4.3. Gastrointestinal Surgery", "Table 4", 16, "SURG_HERNIORRHAPHY_NO_MESH", "Herniorrhaphy without mesh placement",
            ["hernia repair no mesh", "herniorrhaphy"],
            First("Not recommended", "NA"),
            Allergy("Not recommended", "NA")),

        P(4, "4.4. Hepatobiliary Surgery", "Table 5", 17, "SURG_BILIARY_TRACT", "Biliary tract surgery",
            ["cholecystectomy", "biliary surgery"],
            First("IV cefazolin 2g OR IV ceftriaxone 2g OR IV amoxicillin-clavulanic acid 1.2g", "Single dose", "Reasonable to give a single dose for laparoscopic cholecystectomy although low-risk patients may not require prophylaxis."),
            Allergy("(IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg) + (IV gentamicin 5mg/kg OR IV aztreonam 2g)", "Single dose")),
        P(4, "4.4. Hepatobiliary Surgery", "Table 5", 17, "SURG_HEPATECTOMY", "Hepatectomy",
            ["liver resection"],
            First("IV cefazolin 2g followed by 1-2g q8h OR IV ceftriaxone 2g once", "Up to 24 hours", "If lower GI tract is involved, consider adding anaerobic coverage."),
            Allergy("(IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg) + (IV gentamicin 5mg/kg OR IV aztreonam 2g)", "Up to 24 hours")),
        P(4, "4.4. Hepatobiliary Surgery", "Table 5", 17, "SURG_SPLENECTOMY_LEFT_PANCREAS", "Splenectomy or left-sided pancreatic surgery",
            ["splenectomy", "left sided pancreatic surgery", "distal pancreatectomy"],
            First("IV cefazolin 2g", "Single dose", "No need to extend antibiotic duration for patients who are not immunised; administer appropriate immunisations."),
            Allergy("IV vancomycin 15-20mg/kg", "Single dose")),
        P(4, "4.4. Hepatobiliary Surgery", "Table 5", 17, "SURG_WHIPPLE", "Whipple's operation without recent biliary intervention/stenting",
            ["whipple operation", "pancreaticoduodenectomy"],
            First("IV cefazolin 2g followed by 1-2g q8h OR IV ceftriaxone 2g once OR IV amoxicillin-clavulanic acid 1.2g followed by 1.2g q8h", "Up to 24 hours", "With recent biliary intervention/stenting, tailor antibiotic to in-house antibiogram or recent bile/blood cultures."),
            Allergy("(IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg) + (IV gentamicin 5mg/kg OR IV aztreonam 2g)", "Up to 24 hours")),
        P(4, "4.4. Hepatobiliary Surgery", "Table 5", 18, "SURG_ERCP", "Endoscopic retrograde cholangio-pancreatography (ERCP)",
            ["ERCP"],
            First("Not recommended except incomplete biliary drainage or obstructive biliary tract disease; if indicated: IV cefazolin 2g OR IV ceftriaxone 2g", "Single dose", "Antibiotic prophylaxis for ERCP was shown to increase proportion of resistant bacteria."),
            Allergy("Not recommended except incomplete biliary drainage or obstructive biliary tract disease; if indicated: IV gentamicin 5mg/kg", "Single dose")),

        P(5, "4.5. Obstetrics and Gynaecology", "Table 6", 19, "SURG_CAESAREAN_SECTION", "Caesarean section",
            ["c-section", "cesarean section"],
            First("IV cefazolin 2g", "Single dose", "Continuation up to 2 days may be considered for major SSI risk factors, e.g. BMI >=30."),
            Allergy("IV clindamycin 900mg", "Single dose")),
        P(5, "4.5. Obstetrics and Gynaecology", "Table 6", 19, "SURG_VAGINAL_DELIVERY_NON_OPERATIVE", "Normal vaginal delivery, non-operative/instrumental",
            ["normal vaginal delivery", "instrumental delivery prophylaxis"],
            First("Not recommended", "NA", "May be considered for third- or fourth-degree perineal laceration. GBS and PPROM prophylaxis are excluded."),
            Allergy("Not recommended", "NA")),
        P(5, "4.5. Obstetrics and Gynaecology", "Table 6", 19, "SURG_VAGINAL_DELIVERY_OPERATIVE", "Normal vaginal delivery, operative/instrumental",
            ["operative vaginal delivery", "instrumental vaginal delivery"],
            First("IV amoxicillin-clavulanic acid 1.2g", "Single dose after delivery"),
            Allergy("IV clindamycin 900mg", "Single dose after delivery")),
        P(5, "4.5. Obstetrics and Gynaecology", "Table 6", 19, "SURG_HYSTERECTOMY", "Hysterectomy - abdominal, vaginal, or laparoscopic",
            ["hysterectomy"],
            First("IV cefazolin 2g + IV metronidazole 500mg", "Single dose"),
            Allergy("IV clindamycin 900mg + IV gentamicin 5mg/kg", "Single dose")),
        P(5, "4.5. Obstetrics and Gynaecology", "Table 6", 19, "SURG_HYSTEROSCOPY", "Hysteroscopy",
            ["hysteroscopy"],
            First("Not recommended", "NA", "Risk of infection is very low unless high risk or infection found at procedure."),
            Allergy("Not recommended", "NA")),
        P(5, "4.5. Obstetrics and Gynaecology", "Table 6", 19, "SURG_HSG", "Hysterosalpingography (HSG)",
            ["HSG", "hysterosalpingography"],
            First("Not recommended", "NA"),
            Allergy("Not recommended", "NA")),
        P(5, "4.5. Obstetrics and Gynaecology", "Table 6", 20, "SURG_ENDOMETRIAL_CERVICAL_PROCEDURES", "Endometrial biopsy / cervical tissue excision / cervical cone procedures",
            ["endometrial biopsy", "cervical cone", "cervical tissue excision"],
            First("Not recommended", "NA"),
            Allergy("Not recommended", "NA")),
        P(5, "4.5. Obstetrics and Gynaecology", "Table 6", 20, "SURG_IUD_INSERTION", "Intra-uterine device (IUD) insertion",
            ["IUD insertion", "intrauterine device insertion"],
            First("Not recommended", "NA", "Consider STI screen in high-risk populations and complete treatment before procedure."),
            Allergy("Not recommended", "NA")),

        P(6, "4.6. Orthopaedic/Spine Surgery", "Table 7", 21, "SURG_ORTHO_CLEAN_NO_IMPLANT", "Clean orthopaedic non-spinal procedure without implantation",
            ["arthroscopy", "tendon repair surgery", "clean orthopaedic no implant"],
            First("Not recommended; for patients with risk factors: IV cefazolin 2g. MRSA colonised: IV cefazolin 2g +/- IV vancomycin 15-20mg/kg", "Single dose", "Risk factors include dermatological conditions, prolonged operative time, malnutrition, immunosuppressant use, poorly controlled diabetes."),
            Allergy("Not recommended; for patients with risk factors: IV vancomycin 15-20mg/kg OR IV clindamycin 600-900mg", "Single dose")),
        P(6, "4.6. Orthopaedic/Spine Surgery", "Table 7", 21, "SURG_ORTHO_IMPLANTS", "Clean orthopaedic surgery with implants",
            ["orthopaedic implant", "wrist arthroplasty"],
            First("IV cefazolin 2g followed by 1-2g q8h; MRSA colonised: IV cefazolin 2g + IV vancomycin 15-20mg/kg followed by cefazolin 1-2g q8h + vancomycin 15mg/kg q12h", "Up to 24 hours"),
            Allergy("IV vancomycin 15-20mg/kg followed by 15mg/kg q12h OR IV clindamycin 600-900mg followed by 600mg q8h", "Up to 24 hours")),
        P(6, "4.6. Orthopaedic/Spine Surgery", "Table 7", 21, "SURG_SPINE", "Spine surgery with or without implants",
            ["spine surgery", "spinal surgery"],
            First("IV cefazolin 2g followed by 1-2g q8h; MRSA colonised: IV cefazolin 2g + IV vancomycin 15-20mg/kg followed by cefazolin 1-2g q8h + vancomycin 15mg/kg q12h", "Up to 24 hours"),
            Allergy("IV vancomycin 15-20mg/kg followed by 15mg/kg q12h OR IV clindamycin 600-900mg followed by 600mg q8h", "Up to 24 hours")),

        P(7, "4.7. Otorhinolaryngology", "Table 8", 22, "SURG_ENT_CLEAN_HEAD_NECK", "Clean head and neck surgery",
            ["thyroidectomy", "parotidectomy", "salivary gland excision"],
            First("Not recommended", "NA"),
            Allergy("Not recommended", "NA")),
        P(7, "4.7. Otorhinolaryngology", "Table 8", 22, "SURG_ENT_CLEAN_CONTAMINATED_HEAD_NECK", "Clean-contaminated head and neck / neck dissection procedures",
            ["neck dissection", "clean contaminated head and neck"],
            First("IV amoxicillin-clavulanic acid 1.2g q8h OR IV cefazolin 2g q8h + IV metronidazole 500mg q8h", "Up to 24 hours", "Prolonged oral antibiotics have not reduced infections and may increase complications."),
            Allergy("IV clindamycin 600-900mg q8h +/- IV gentamicin 5mg/kg once", "Up to 24 hours")),
        P(7, "4.7. Otorhinolaryngology", "Table 8", 22, "SURG_ENT_CLEAN_OTOLOGIC", "Clean otologic procedures",
            ["clean ear surgery", "otologic procedure"],
            First("Not recommended", "NA"),
            Allergy("Not recommended", "NA")),
        P(7, "4.7. Otorhinolaryngology", "Table 8", 22, "SURG_ENT_CLEAN_CONTAMINATED_OTOLOGIC", "Clean-contaminated otologic procedures",
            ["clean contaminated ear surgery"],
            First("IV amoxicillin-clavulanic acid 1.2g q8h OR IV cefazolin 2g q8h + IV metronidazole 500mg q8h", "Up to 24 hours"),
            Allergy("IV clindamycin 600-900mg q8h +/- IV gentamicin 5mg/kg once", "Up to 24 hours")),
        P(7, "4.7. Otorhinolaryngology", "Table 8", 22, "SURG_TONSILLECTOMY", "Tonsillectomy",
            ["tonsillectomy"],
            First("Not recommended", "NA"),
            Allergy("Not recommended", "NA")),
        P(7, "4.7. Otorhinolaryngology", "Table 8", 22, "SURG_SIMPLE_SEPTORHINOPLASTY", "Simple septorhinoplasty",
            ["simple septorhinoplasty"],
            First("Not recommended", "NA", "Infection rates are very low, especially with nasal packing/splint use <=48 hours."),
            Allergy("Not recommended", "NA")),
        P(7, "4.7. Otorhinolaryngology", "Table 8", 23, "SURG_COMPLEX_SEPTORHINOPLASTY", "Complex septorhinoplasty",
            ["complex septorhinoplasty"],
            First("IV amoxicillin-clavulanic acid 1.2g q8h OR IV cefazolin 2g q8h + IV metronidazole 500mg q8h", "Up to 24 hours"),
            Allergy("IV clindamycin 600-900mg q8h +/- IV gentamicin 5mg/kg once", "Up to 24 hours")),
        P(7, "4.7. Otorhinolaryngology", "Table 8", 23, "SURG_ENDOSCOPIC_SINUS", "Endoscopic sinus surgery",
            ["endoscopic sinus surgery", "ESS"],
            First("IV amoxicillin-clavulanic acid 1.2g OR IV cefazolin 2g + IV metronidazole 500mg", "Single dose", "Post-operative antibiotics should not be given if no mucous is seen intra-operatively."),
            Allergy("IV clindamycin 600-900mg +/- IV gentamicin 5mg/kg", "Single dose")),

        P(8, "4.8. Neurosurgery", "Table 9", 24, "SURG_NEURO_CLEAN_WOUNDS", "Clean neurosurgical wounds",
            ["elective craniotomy", "EVD", "ICP monitor"],
            First("IV cefazolin 2g; MRSA colonised: IV vancomycin 15-20mg/kg", "Single dose", "While single-dose prophylaxis is usually sufficient, duration should be less than 24 hours."),
            Allergy("IV vancomycin 15-20mg/kg OR IV clindamycin 600-900mg", "Single dose")),
        P(8, "4.8. Neurosurgery", "Table 9", 24, "SURG_NEURO_FOREIGN_BODY", "Clean neurosurgical wounds with foreign body or instrumentation",
            ["CSF shunt", "cerebrospinal fluid shunt"],
            First("IV cefazolin 2g; MRSA colonised: IV vancomycin 15-20mg/kg", "Single dose", "While single-dose prophylaxis is usually sufficient, duration should be less than 24 hours."),
            Allergy("IV vancomycin 15-20mg/kg OR IV clindamycin 600-900mg", "Single dose")),

        P(9, "4.9. Urological Procedures", "Table 10", 25, "SURG_CYSTOURETHROSCOPY", "Cystourethroscopy",
            ["cystoscopy", "cystourethroscopy"],
            First("Not recommended except risk factors; with significant mucosal break/manipulation manage as transurethral cases", "NA", "If pre-operative urine culture shows no growth, prophylaxis is not necessary. Risk factors include frailty, urinary tract anomalies, chronic steroid use, immunocompromised state, recent chemotherapy, poorly controlled diabetes, prior severe urosepsis."),
            Allergy("Not recommended except risk factors; with significant mucosal break/manipulation manage as transurethral cases", "NA")),
        P(9, "4.9. Urological Procedures", "Table 10", 25, "SURG_TRANSURETHRAL_MIST_PROSTATE", "Transurethral cases and minimally invasive surgical therapy (MIST) to the prostate",
            ["TURP", "transurethral prostate", "MIST prostate"],
            First("IV/IM gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g", "Single dose"),
            Allergy("IV/IM gentamicin 3-5mg/kg OR PO ciprofloxacin 500mg / IV ciprofloxacin 400mg", "Single dose", "Ciprofloxacin only if organism is sensitive in pre-operative urine culture.")),
        P(9, "4.9. Urological Procedures", "Table 10", 26, "SURG_TRANSRECTAL_PROSTATE_BIOPSY", "Transrectal prostate biopsy",
            ["TRUS biopsy", "transrectal prostate biopsy"],
            First("PO ciprofloxacin 500mg + IV/IM gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g / PO 625mg + IV/IM gentamicin 3-5mg/kg OR IV ceftriaxone 2g", "Up to 48 hours", "PO ciprofloxacin dose 1-2 hours before procedure; PO amoxicillin-clavulanic acid dose 24 hours before procedure."),
            Allergy("PO ciprofloxacin 500mg + IV/IM gentamicin 3-5mg/kg", "Up to 48 hours")),
        P(9, "4.9. Urological Procedures", "Table 10", 26, "SURG_TRANSPERINEAL_PROSTATE", "Transperineal prostate procedures",
            ["transperineal prostate biopsy", "prostate brachytherapy"],
            First("Not recommended", "NA", "May be recommended with risk factors, prior severe urosepsis, or post-biopsy infection. If used: PO cephalosporins or amoxicillin-clavulanic acid 2 hours before procedure."),
            Allergy("Not recommended", "NA")),
        P(9, "4.9. Urological Procedures", "Table 10", 26, "SURG_PCNL", "Percutaneous renal surgery / percutaneous nephrolithotomy (PCNL)",
            ["PCNL", "percutaneous nephrolithotomy"],
            First("IV cefazolin 2g + IV gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g", "Single dose"),
            Allergy("IV gentamicin 3-5mg/kg + IV clindamycin 600-900mg OR IV gentamicin 3-5mg/kg + IV vancomycin 15-20mg/kg", "Single dose")),
        P(9, "4.9. Urological Procedures", "Table 10", 27, "SURG_URETEROSCOPY", "Ureteroscopy including laser lithotripsy",
            ["ureteroscopy", "laser lithotripsy"],
            First("IV gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g", "Single dose"),
            Allergy("IV gentamicin 3-5mg/kg OR PO ciprofloxacin 500mg / IV ciprofloxacin 400mg", "Single dose", "Ciprofloxacin only if organism is sensitive in pre-operative urine culture.")),
        P(9, "4.9. Urological Procedures", "Table 10", 27, "SURG_URETHROPLASTY_RECONSTRUCTION", "Urethroplasty / controlled urinary tract entry surgery",
            ["urethroplasty", "nephrectomy", "pyeloplasty", "radical prostatectomy", "partial cystectomy"],
            First("IV cefazolin 2g + IV gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g", "Single dose", "Consider pre-operative urine cultures and treat accordingly. For buccal mucosal graft, consider anaerobic coverage."),
            Allergy("IV gentamicin 3-5mg/kg + IV clindamycin 600-900mg OR IV gentamicin 3-5mg/kg + IV vancomycin 15-20mg/kg", "Single dose")),
        P(9, "4.9. Urological Procedures", "Table 10", 27, "SURG_URINARY_DIVERSION_BOWEL", "Urinary diversion involving small or large bowel",
            ["urinary diversion", "ileal conduit"],
            First("IV cefazolin 2g + IV gentamicin 3-5mg/kg + IV metronidazole 500mg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g + IV metronidazole 500mg", "Single dose", "Metronidazole may be optional for small bowel surgery."),
            Allergy("IV gentamicin 3-5mg/kg + IV metronidazole 500mg OR IV gentamicin 3-5mg/kg + IV clindamycin 600-900mg", "Single dose")),
        P(9, "4.9. Urological Procedures", "Table 10", 28, "SURG_URO_PROSTHETIC_DEVICES", "Implanted urological prosthetic devices",
            ["AUS", "IPP", "sacral neuromodulator", "artificial urinary sphincter"],
            First("IV cefazolin 2g + IV gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g; MRSA colonised: IV vancomycin 15-20mg/kg", "Single dose"),
            Allergy("IV vancomycin 15-20mg/kg + IV aztreonam 2g OR IV clindamycin 600-900mg + IV gentamicin 3-5mg/kg", "Single dose")),
        P(9, "4.9. Urological Procedures", "Table 10", 28, "SURG_URO_OTHERS", "Urodynamic study / penile surgery / shock-wave lithotripsy",
            ["urodynamic study", "penile surgery", "shock-wave lithotripsy", "SWL"],
            First("Not recommended except risk factors", "NA", "For shock-wave lithotripsy, consider single-dose IV gentamicin or IV ceftriaxone only if high infection risk: infected stones, recent instrumentation, nephrostomy tubes, positive urine culture, recent UTI/sepsis."),
            Allergy("NA", "NA"))
    ];

    private static ProcedureSeed P(int sectionOrder, string sectionTitle, string table, int page, string code, string name, string[] aliases, params RecommendationBlock[] blocks)
        => new(sectionOrder, sectionTitle, table, page, code, name, aliases, blocks);

    private sealed record ProcedureSeed(
        int SectionOrder,
        string SectionTitle,
        string Table,
        int Page,
        string Code,
        string Name,
        IReadOnlyList<string> Aliases,
        IReadOnlyList<RecommendationBlock> Blocks);

    private sealed record RecommendationBlock(
        string Line,
        string Regimen,
        string Dose,
        string Frequency,
        string Duration,
        string Route,
        string? Rationale);
}
