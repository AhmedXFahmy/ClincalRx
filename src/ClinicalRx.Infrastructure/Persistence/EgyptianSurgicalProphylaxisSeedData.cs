using ClinicalRx.Domain.Diseases;
using ClinicalRx.Domain.Guidelines;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Infrastructure.Persistence;

internal static class EgyptianSurgicalProphylaxisSeedData
{
    private const string GuidelineIdCode = "SAP-EG-2022";
    private const string GuidelineTitle = "National Guidance for Antimicrobial Prophylaxis in Surgery (Egypt)";
    private const string SourceUrl = "https://edaegypt.gov.eg/media/42tfsvm4/2-national-guidance-for-antimicrobial-prophylaxis-in-surgery_3.pdf";

    public static IReadOnlyList<Disease> CreateDiseases()
        => Procedures.Select(p => MakeDisease(p.Code, p.Name, p.SectionTitle, p.Aliases)).ToArray();

    public static SeededProtocol CreateProtocol(IReadOnlyDictionary<string, Guid> diseaseIds)
    {
        var guideline = new Guideline
        {
            Code = GuidelineIdCode,
            Title = GuidelineTitle,
            Organization = "Egyptian Drug Authority / Central Administration of Pharmaceutical Care",
            LocalVersion = "1.0",
            SourceYear = 2022,
            SourceUrl = SourceUrl,
            ProtocolType = "Guideline",
            ClinicalCategory = "Surgical Prophylaxis",
            DiseaseId = diseaseIds.TryGetValue(Procedures[0].Code, out var firstDiseaseId) ? firstDiseaseId : null,
            Status = GuidelineStatus.Draft
        };

        var sections = Procedures
            .GroupBy(p => new { p.SectionOrder, p.SectionTitle })
            .OrderBy(g => g.Key.SectionOrder)
            .Select(g => Section(guideline.Id, g.Key.SectionTitle, g.Key.SectionOrder, g.Count()))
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

    public static bool IsEgyptianSapGuideline(Guideline guideline)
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

    private static GuidelineSection Section(Guid guidelineId, string title, int order, int procedureCount)
    {
        var isNeonate = title.Contains("Neonatal", StringComparison.OrdinalIgnoreCase);
        var tableName = isNeonate
            ? "Surgical prophylaxis antibiotics summary in the most common surgeries in neonates"
            : "Summary of Antibiotic Use for Surgical Prophylaxis in Adults and Pediatrics";
        var pages = isNeonate ? "PDF pages 23-24" : "PDF pages 10-22";

        return new GuidelineSection
        {
            GuidelineId = guidelineId,
            Title = title,
            SortOrder = order,
            Content = $"{procedureCount} Egyptian EDA surgical prophylaxis procedure group(s) mapped from {tableName} ({pages}). Dose details are merged from the recommended doses and re-dosing intervals table."
        };
    }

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
            EvidenceText = string.IsNullOrWhiteSpace(procedure.Notes) ? null : procedure.Notes
        };

    private static RuleCondition Condition(Guid ruleId, string field, string op, string value)
        => new() { ClinicalRuleId = ruleId, Field = field, Operator = op, Value = value };

    private static TherapyRecommendation Recommendation(Guid ruleId, RecommendationBlock block, int order)
    {
        var profiles = FindDoseProfiles(block.Regimen);

        return new TherapyRecommendation
        {
            ClinicalRuleId = ruleId,
            DrugName = block.Regimen,
            DrugClass = "surgical-prophylaxis-regimen",
            Dose = profiles.Count > 0 ? BuildDoseSummary(profiles) : block.Dose,
            Frequency = profiles.Count > 0 ? BuildTimingSummary(profiles) : block.Frequency,
            Duration = block.Duration,
            Route = block.Route,
            TherapyLine = block.Line,
            TherapyLineOrder = order,
            TherapyLineRationale = block.Rationale,
            DoseProfiles = profiles.Select(ToTherapyDoseProfile).ToList()
        };
    }

    private static IReadOnlyList<SurgicalDoseProfile> FindDoseProfiles(string regimen)
    {
        var normalizedRegimen = NormalizeDrugKey(regimen);
        return DoseProfiles
            .Select(profile => new
            {
                Profile = profile,
                Index = profile.Aliases
                    .Select(alias => normalizedRegimen.IndexOf(NormalizeDrugKey(alias), StringComparison.Ordinal))
                    .Where(index => index >= 0)
                    .DefaultIfEmpty(int.MaxValue)
                    .Min()
            })
            .Where(match => match.Index != int.MaxValue)
            .OrderBy(match => match.Index)
            .Select(match => match.Profile)
            .ToArray();
    }

    private static string NormalizeDrugKey(string value)
    {
        var normalized = value
            .ToLowerInvariant()
            .Replace('\u2013', '-')
            .Replace('\u2014', '-')
            .Replace("/", string.Empty)
            .Replace("+", string.Empty)
            .Replace("-", string.Empty);

        return new string(normalized.Where(char.IsLetterOrDigit).ToArray());
    }

    private static string BuildDoseSummary(IReadOnlyList<SurgicalDoseProfile> profiles)
        => string.Join(" | ", profiles.Select(profile =>
            $"{profile.DisplayName}: adult {DisplayValue(profile.AdultDose)}; pediatric {DisplayValue(profile.PediatricDose)}"));

    private static string BuildTimingSummary(IReadOnlyList<SurgicalDoseProfile> profiles)
        => string.Join(" | ", profiles.Select(profile =>
            $"{profile.DisplayName}: pre-op {DisplayValue(profile.PreoperativeDoseTime)}; re-dose {DisplayValue(profile.RedosingInterval)}"));

    private static TherapyDoseProfile ToTherapyDoseProfile(SurgicalDoseProfile profile)
        => new()
        {
            AntimicrobialName = profile.DisplayName,
            AdultDose = profile.AdultDose,
            PediatricDose = profile.PediatricDose,
            RedosingInterval = profile.RedosingInterval,
            PreoperativeDoseTime = profile.PreoperativeDoseTime,
            PostoperativeRegimen = profile.PostoperativeRegimen,
            SourceTable = "Recommended Doses and Re-Dosing Intervals for Commonly Used Antimicrobials for Surgical Prophylaxis"
        };

    private static string DisplayValue(string? value)
        => string.IsNullOrWhiteSpace(value) ? "Not listed in the extracted EDA dose table" : value;

    private static RecommendationBlock First(string regimen, string duration = "Per EDA surgical prophylaxis dosing table", string? rationale = null)
        => new("Recommended - no penicillin allergy", regimen, "See EDA dosing table", "Per protocol timing", duration, "As listed", rationale);

    private static RecommendationBlock Allergy(string regimen, string duration = "Per EDA surgical prophylaxis dosing table", string? rationale = null)
        => new("Alternative - penicillin allergy", regimen, "See EDA dosing table", "Per protocol timing", duration, "As listed", rationale);

    private static RecommendationBlock Conditional(string label, string regimen, string duration, string? rationale = null)
        => new(label, regimen, "See EDA dosing table", "Per protocol timing", duration, "As listed", rationale);

    private static readonly SurgicalDoseProfile[] DoseProfiles =
    [
        DP("Ampicillin-sulbactam",
            ["ampicillin sulbactam", "ampicillin/sulbactam", "ampicillin-sulbactam"],
            "3 g (ampicillin 2 g/sulbactam 1 g)",
            "50 mg/kg of the ampicillin component",
            "2 hours",
            "60 minutes before incision",
            "3 grams every 6 h up to 3 doses."),
        DP("Cefuroxime",
            ["cefuroxime"],
            "1.5 g",
            "50 mg/kg",
            "4 hours",
            "60 minutes before incision",
            "1.5 grams /8h up to 2 doses"),
        DP("Cefoxitin",
            ["cefoxitin"],
            "2 g",
            "40 mg/kg",
            "2 hours",
            "60 minutes before incision",
            "2 grams /6h up to 3 doses"),
        DP("Cefotaxime",
            ["cefotaxime"],
            "1 gram, 2 g for patients weighing >=120 kg",
            "50 mg/kg",
            "3 hours",
            "60 minutes before incision",
            ""),
        DP("Fluconazole",
            ["fluconazole"],
            "400 mg",
            "6 mg/kg",
            "",
            "60 minutes before incision",
            ""),
        DP("Gentamicin",
            ["gentamicin", "aminoglycoside", "aminoglycosides"],
            "5 mg/kg based on dosing weight (single dose). If on dialysis or creatinine clearance >20 ml/min, use 2 mg/kg.",
            "2.5 mg/kg based on dosing weight",
            "Not applicable, but for unusually long procedures, re-dosing may be needed. Surgical prophylaxis should be limited to a single preoperative dose.",
            "",
            ""),
        DP("Ciprofloxacin",
            ["ciprofloxacin", "cipro"],
            "400 mg",
            "10 mg/kg",
            "Not applicable",
            "120 minutes before incision",
            "400 mg q12h up to 1 dose. EUS-FNA drainage of cystic lesions needs ciprofloxacin up to 3 days after the procedure."),
        DP("Metronidazole",
            ["metronidazole"],
            "500 mg",
            "15 mg/kg. Neonates weighing <1200 g should receive a single 7.5 mg/kg dose.",
            "6-8 hours",
            "60 minutes before incision",
            "500 mg q8h up to 2 doses. Type III fracture with contamination: use antibiotics for 48 hours after wound closure."),
        DP("Cefazolin",
            ["cefazolin"],
            "2 g, 3 g for patients weighing >=120 kg",
            "30 mg/kg",
            "4 hours",
            "60 minutes before incision",
            "Adults: 2 grams /8h up to 2 doses. Neonates and pediatrics: 30 mg/kg/dose; age <=7 days old every 12 hours; age >7 days old every 8 hours. Cardiac surgery closed sternum: discontinue 48 hours after surgery end time. Open sternum: discontinue 24 hours after sternal closure."),
        DP("Ceftriaxone",
            ["ceftriaxone"],
            "2 grams",
            "",
            "",
            "",
            "2 grams every 24 hours. Type III fractures without gross contamination: use antibiotics for 48 hours or 24 hours after wound closure, whichever is shorter. If contaminated: use antibiotics for 48 hours after wound closure."),
        DP("Clindamycin",
            ["clindamycin"],
            "900 mg",
            "10 mg/kg",
            "6 hours",
            "60 minutes before incision",
            "900 mg q8h up to 2 doses. Type III fractures without gross contamination: use antibiotics for 48 hours or 24 hours after wound closure, whichever is shorter. If contaminated: use antibiotics for 48 hours after wound closure."),
        DP("Levofloxacin",
            ["levofloxacin"],
            "500 mg",
            "",
            "",
            "120 minutes before incision",
            "500 mg every 24 hours. Type III fractures without gross contamination: use antibiotics for 48 hours or 24 hours after wound closure, whichever is shorter. If contaminated: use antibiotics for 48 hours after wound closure."),
        DP("Piperacillin-tazobactam",
            ["piperacillin tazobactam", "piperacillin/tazobactam", "piperacillin-tazobactam"],
            "3.375 g",
            "Infants 2-9 months: 80 mg/kg of the piperacillin component; children >9 months and <=40 kg: 100 mg/kg of the piperacillin component",
            "2 hours",
            "60 minutes before incision",
            "3.375 g q8h extended infusion up to 2 doses. Type III fracture with standing water contamination: use antibiotics for 48 hours after wound closure."),
        DP("Vancomycin",
            ["vancomycin"],
            "15 mg/kg",
            "15 mg/kg",
            "Not applicable, but for unusually long procedures, re-dosing may be needed.",
            "120 minutes before incision",
            "Neonates: 15 mg/kg/dose; age <=7 days old every 12 hours; age >7 days old every 8 hours. Cardiac surgery closed sternum: discontinue 48 hours after surgery end time. Open sternum: discontinue 24 hours after sternal closure.")
    ];

    private static SurgicalDoseProfile DP(
        string displayName,
        string[] aliases,
        string adultDose,
        string pediatricDose,
        string redosingInterval,
        string preoperativeDoseTime,
        string postoperativeRegimen)
        => new(displayName, aliases, adultDose, pediatricDose, redosingInterval, preoperativeDoseTime, postoperativeRegimen);

    private static readonly ProcedureSeed[] Procedures =
    [
        PN(1, "Cardiothoracic", "Adult/Pediatric Summary", 10, "SURG_CARDIAC_PROCEDURES", "Cardiac Procedures",
            ["coronary artery bypass", "CABG", "cardiac device insertion", "pacemaker implantation", "ventricular assist devices"],
            "Data support a duration ranging from a single dose up to 24 hours postoperatively.",
            First("Cefazolin OR cefuroxime", "Single dose up to 24 hours postoperatively"),
            Allergy("Clindamycin", "Single dose up to 24 hours postoperatively")),
        PN(1, "Cardiothoracic", "Adult/Pediatric Summary", 10, "SURG_EG_CARDIAC_CATHETERIZATION", "Cardiac Catheterization",
            ["cardiac catheterization", "catheterization", "angiography", "coronary angiography"],
            "No prophylaxis needed for cardiac catheterization. - Data support a duration ranging from a single dose up to 24 hours postoperatively",
            First("Not recommended", "NA", "No prophylaxis needed for cardiac catheterization.")),
        P(1, "Cardiothoracic", "Adult/Pediatric Summary", 10, "SURG_THORACIC_PROCEDURES", "Thoracic Surgeries",
            ["lobectomy", "pneumonectomy", "lung resection", "thoracotomy", "video-assisted thoracoscopic surgery", "VATS"],
            First("Cefazolin OR ampicillin/sulbactam"),
            Allergy("Clindamycin")),
        P(1, "Cardiothoracic", "Adult/Pediatric Summary", 10, "SURG_EG_ESOPHAGEAL_SURGERIES", "Esophageal Surgeries",
            ["esophageal surgery", "oesophageal surgery"],
            First("Cefazolin OR amoxicillin + gentamicin"),
            Allergy("Clindamycin")),

        PN(2, "Gastrointestinal", "Adult/Pediatric Summary", 11, "SURG_BILIARY_TRACT", "Biliary Open or Laparoscopic Procedures",
            ["biliary surgery high risk", "open cholecystectomy", "laparoscopic cholecystectomy", "acute cholecystitis", "obstructive jaundice", "common duct stone", "DM", "pregnancy", "immunosuppression"],
            "Antibiotics should be reserved for high risk patients who fulfill one or more of the following criteria: Age > 70 years, acute cholecystitis, non-functioning gallbladder, obstructive jaundice, common duct stone, DM, pregnancy, immunosuppression. No need for antibiotic prophylaxis in case of elective, low-risk laparoscopic procedures.",
            First("Cefazolin OR cefoxitin", "Single dose", "Reserve antibiotics for high-risk patients. No antibiotic prophylaxis is needed for elective low-risk laparoscopic procedures."),
            Allergy("Clindamycin + gentamicin OR metronidazole + gentamicin", "Single dose")),
        PN(2, "Gastrointestinal", "Adult/Pediatric Summary", 11, "SURG_ERCP", "Cholangiopancreatography (ERCP)",
            ["ERCP", "ERCP obstruction", "cholangiopancreatography obstruction"],
            "Use in case of obstruction. No need for antibiotic prophylaxis if there is no obstruction.",
            First("Piperacillin/tazobactam", "Per obstruction protocol", "No antibiotic prophylaxis is needed if there is no obstruction."),
            Allergy("Ciprofloxacin", "Per obstruction protocol")),
        P(2, "Gastrointestinal", "Adult/Pediatric Summary", 11, "SURG_EG_PEG_PEJ", "Percutaneous endoscopic gastrostomy / jejunostomy (PEG/PEJ)",
            ["PEG", "PEJ", "gastrostomy", "jejunostomy"],
            First("Cefazolin", "Single dose")),
        PN(2, "Gastrointestinal", "Adult/Pediatric Summary", 11, "SURG_EG_EUS_FNA_CYST", "Endoscopic ultrasound guided fine needle aspiration (EUS-FNA) of mediastinal, pancreatic, or peripancreatic cysts",
            ["EUS-FNA cyst", "endoscopic ultrasound fine needle aspiration cyst", "mediastinal cyst aspiration", "pancreatic cyst aspiration", "peripancreatic cyst aspiration"],
            "Surgical antibiotic prophylaxis is not needed for EUS-FNA of solid lesions of the GI tract.",
            First("Ciprofloxacin", "Up to 3 days after cystic lesion drainage", "Surgical antibiotic prophylaxis is not needed for EUS-FNA of solid GI tract lesions.")),
        P(2, "Gastrointestinal", "Adult/Pediatric Summary", 12, "SURG_EG_GI_LUMEN_ENTRY", "Procedures involving entry into lumen of gastrointestinal tract",
            ["bariatric surgery", "pancreaticoduodenectomy", "GI lumen entry"],
            First("Cefazolin", "Single dose"),
            Allergy("Clindamycin + gentamicin", "Single dose")),
        P(2, "Gastrointestinal", "Adult/Pediatric Summary", 12, "SURG_EG_GI_NO_LUMEN_ENTRY", "Procedures without entry into gastrointestinal tract",
            ["anti-reflux surgery", "highly selective vagotomy", "morbid obesity", "decreased motility", "decreased gastric acid", "bleeding", "cancer"],
            First("Cefazolin", "Single dose", "For high-risk patients, including morbid obesity, decreased motility or gastric acid, bleeding, or cancer."),
            Allergy("Clindamycin + gentamicin", "Single dose")),
        P(2, "Gastrointestinal", "Adult/Pediatric Summary", 12, "SURG_EG_SMALL_INTESTINE_NON_OBSTRUCTED", "Surgeries of the Small Intestine (Non-Obstructed)",
            ["small intestine surgery non-obstructed", "small bowel surgery non-obstructed"],
            First("Cefazolin", "Single dose"),
            Allergy("Clindamycin + gentamicin", "Single dose")),
        PN(2, "Gastrointestinal", "Adult/Pediatric Summary", 13, "SURG_EG_SPLENECTOMY", "Splenectomy",
            ["splenectomy", "spleen removal"],
            "Amoxicillin 250 mg orally once daily (or Erythromycin 500 mg orally twice daily in penicillin allergic patients) is essential in the first 2 years after the operation. Vaccinations are strongly recommended.",
            First("Cefazolin", "Single dose",
                "Post-splenectomy: Amoxicillin 250 mg orally once daily (or erythromycin 500 mg twice daily if penicillin-allergic) is essential for the first 2 years after the operation. Vaccinations are strongly recommended."),
            Allergy("Clindamycin", "Single dose"),
            Conditional("Post-operative prophylaxis (no penicillin allergy)",
                "Amoxicillin 250 mg orally once daily",
                "First 2 years after operation",
                "Essential in the first 2 years after the operation."),
            Conditional("Post-operative prophylaxis (penicillin allergy)",
                "Erythromycin 500 mg orally twice daily",
                "First 2 years after operation",
                "Essential in the first 2 years after the operation.")),
        PN(2, "Gastrointestinal", "Adult/Pediatric Summary", 13, "SURG_APPENDICITIS", "Appendectomy (Uncomplicated Appendicitis)",
            ["uncomplicated appendicitis", "appendectomy"],
            "Complicated appendicitis is treated as a complicated intra-abdominal infection: 3 to 5 days of IV antibiotics is recommended.",
            First("Cefazolin + metronidazole OR cefoxitin", "Single dose"),
            Allergy("Metronidazole + gentamicin", "Single dose")),
        P(2, "Gastrointestinal", "Adult/Pediatric Summary", 13, "SURG_EG_COMPLICATED_APPENDICITIS", "Complicated appendicitis",
            ["complicated appendicitis", "perforated appendicitis", "complicated intra-abdominal infection", "perforated bowel"],
            First("Cefoxitin", "3-5 days IV", "Treat as complicated intra-abdominal infection, not as simple prophylaxis."),
            Allergy("Metronidazole + gentamicin", "3-5 days IV")),
        P(2, "Gastrointestinal", "Adult/Pediatric Summary", 12, "SURG_EG_SMALL_INTESTINE_OBSTRUCTED", "Surgeries of the Small Intestine (Obstructed)",
            ["small intestine surgery obstructed", "small bowel surgery obstructed", "small bowel obstruction surgery"],
            First("Cefazolin + metronidazole OR cefoxitin", "Single dose"),
            Allergy("Metronidazole + gentamicin", "Single dose")),
        P(2, "Gastrointestinal", "Adult/Pediatric Summary", 13, "SURG_COLORECTAL", "Colorectal Surgeries",
            ["colorectal surgery", "colon surgery", "rectal surgery", "mechanical bowel preparation"],
            First("Cefazolin + metronidazole OR cefoxitin", "Single dose"),
            Allergy("Metronidazole + gentamicin", "Single dose"),
            Conditional("Oral prophylaxis (bowel prep day)",
                "Neomycin sulfate 1 g + erythromycin base 1 g (or metronidazole 1 g)",
                "Three doses: 1:00 pm, 2:00 pm, and 11:00 pm - day before 8:00 am surgery",
                "Given orally in addition to mechanical bowel preparation and IV prophylaxis. Must not be used as sole prophylaxis.")),
        P(2, "Gastrointestinal", "Adult/Pediatric Summary", 13, "SURG_HERNIOPLASTY_MESH", "Hernia Repair (Hernioplasty and Herniorrhaphy)",
            ["hernia repair", "hernioplasty", "herniorrhaphy"],
            First("Cefazolin", "Single dose"),
            Allergy("Clindamycin", "Single dose")),
        PN(3, "Transplantation", "Adult/Pediatric Summary", 14, "SURG_EG_LIVER_TRANSPLANT", "Liver Transplantation",
            ["liver transplant"],
            "The prophylactic regimen may need to be modified to provide coverage against any potential pathogens, including vancomycin resistant enterococci, isolated from the recipient before transplantation.",
            First("Piperacillin/tazobactam", "Per transplant protocol", "Modify prophylaxis to cover potential pathogens isolated from the recipient before transplantation, including VRE when relevant."),
            Allergy("Clindamycin + gentamicin", "Per transplant protocol")),
        P(3, "Transplantation", "Adult/Pediatric Summary", 14, "SURG_EG_PANCREAS_TRANSPLANT", "Pancreas and Pancreas-Kidney Transplantation",
            ["pancreas transplant", "pancreas kidney transplant"],
            First("Cefazolin +/- fluconazole", "Per transplant protocol", "Add fluconazole for patients at high risk of fungal infection, such as enteric drainage of the pancreas."),
            Allergy("Clindamycin + gentamicin", "Per transplant protocol")),

        PN(4, "Endo-urologic Surgeries", "Adult/Pediatric Summary", 15, "SURG_PCNL", "Percutaneous nephrolithotomy (PCNL)",
            ["PCNL", "percutaneous nephrolithotomy", "percutaneous renal surgery"],
            "Do not use antibiotic prophylaxis to reduce the incidence rates of symptomatic urinary infections following: urodynamics, cystoscopy.",
            First("Cefoxitin OR cefotaxime OR ampicillin/sulbactam", "Single dose"),
            Allergy("Gentamicin + clindamycin", "Single dose", "The source table highlights this alternative particularly for PCNL.")),
        PN(4, "Endo-urologic Surgeries", "Adult/Pediatric Summary", 15, "SURG_URETEROSCOPY", "Ureteroscopy",
            ["ureteroscopy", "laser lithotripsy"],
            "Do not use antibiotic prophylaxis to reduce the incidence rates of symptomatic urinary infections following: urodynamics, cystoscopy.",
            First("Cefoxitin OR cefotaxime OR ampicillin/sulbactam", "Single dose"),
            Allergy("Gentamicin + clindamycin", "Single dose")),
        PN(4, "Endo-urologic Surgeries", "Adult/Pediatric Summary", 15, "SURG_EG_TUR_BLADDER", "Transurethral resection of the bladder",
            ["TURBT", "transurethral resection of bladder", "bladder tumor resection", "postoperative sepsis risk"],
            "Do not use antibiotic prophylaxis to reduce the incidence rates of symptomatic urinary infections following: urodynamics, cystoscopy. Patients who have a high risk of suffering postoperative sepsis may benefit from prophylaxis.",
            First("Cefoxitin OR cefotaxime OR ampicillin/sulbactam", "Single dose", "For patients who have a high risk of suffering postoperative sepsis."),
            Allergy("Gentamicin + clindamycin", "Single dose")),
        PN(4, "Endo-urologic Surgeries", "Adult/Pediatric Summary", 15, "SURG_EG_TUR_PROSTATE", "Transurethral resection of the prostate",
            ["TURP", "transurethral resection of prostate"],
            "Do not use antibiotic prophylaxis to reduce the incidence rates of symptomatic urinary infections following: urodynamics, cystoscopy.",
            First("Cefoxitin OR cefotaxime OR ampicillin/sulbactam", "Single dose"),
            Allergy("Gentamicin + clindamycin", "Single dose")),
        PN(4, "Endo-urologic Surgeries", "Adult/Pediatric Summary", 15, "SURG_EG_ESWL_HIGH_RISK", "Extracorporeal shockwave lithotripsy (ESWL)",
            ["ESWL", "shockwave lithotripsy", "large stone burden", "pyuria", "nephrostomy"],
            "Use prophylaxis only in patients at high risk of infectious complications, such as large stone burden, associated pyuria, history of pyelonephritis, and adjunctive operative procedure including stent, nephrostomy insertion, PCNL or ureteroscopy. Pre-procedural antibiotics do not significantly reduce the risk of UTI and fever in patients undergoing ESWL without high risk of infectious complications.",
            First("Cefazolin OR cefuroxime", "Single dose", "Pre-procedural antibiotics do not significantly reduce UTI or fever in ESWL without high infectious risk."),
            Allergy("Gentamicin OR clindamycin", "Single dose")),

        PN(5, "Urologic Surgeries", "Adult/Pediatric Summary", 16, "SURG_TRANSRECTAL_PROSTATE_BIOPSY", "Lower tract instrumentation with risk factors for infection",
            ["transrectal prostate biopsy", "lower tract instrumentation", "clean-contaminated urologic procedure"],
            "Patients with preoperative bacteriuria or UTI should be treated before the procedure, when possible, to reduce the risk of postoperative infection. Continuing antimicrobial prophylaxis until urinary catheters have been removed is not recommended.",
            First("Cefazolin; add metronidazole if clean-contaminated", "Single dose", "Treat preoperative bacteriuria or UTI before the procedure when possible. Do not continue prophylaxis until urinary catheters are removed."),
            Allergy("Gentamicin +/- clindamycin; add clindamycin in clean-contaminated procedures", "Single dose")),
        PN(5, "Urologic Surgeries", "Adult/Pediatric Summary", 17, "SURG_EG_URO_CLEAN_NO_ENTRY", "Clean surgeries without entry into urinary tract",
            ["clean urologic surgery", "penile prosthesis"],
            "Patients with preoperative bacteriuria or UTI should be treated before the procedure, when possible, to reduce the risk of postoperative infection. Continuing antimicrobial prophylaxis until urinary catheters have been removed is not recommended.",
            First("Cefazolin +/- single-dose aminoglycoside if prosthetic material is placed", "Single dose"),
            Allergy("Clindamycin", "Single dose")),
        PN(5, "Urologic Surgeries", "Adult/Pediatric Summary", 18, "SURG_URO_PROSTHETIC_DEVICES", "Clean surgeries with entry into urinary tract",
            ["urologic prosthesis", "implanted urologic prosthesis", "urinary tract entry prosthesis"],
            "Patients with preoperative bacteriuria or UTI should be treated before the procedure, when possible, to reduce the risk of postoperative infection. Continuing antimicrobial prophylaxis until urinary catheters have been removed is not recommended. If procedure involving implanted prosthesis, use Clindamycin +/- Gentamicin. If clean with entry into urinary tract, use Gentamicin +/- Clindamycin.",
            First("Cefazolin +/- gentamicin", "Single dose"),
            Allergy("Clindamycin +/- gentamicin OR gentamicin +/- clindamycin", "Single dose", "Use clindamycin +/- gentamicin if the procedure involves implanted prosthesis; use gentamicin +/- clindamycin if clean with entry into urinary tract.")),

        P(6, "Gynecological Surgeries", "Adult/Pediatric Summary", 19, "SURG_CAESAREAN_SECTION", "Cesarean Delivery",
            ["cesarean delivery", "caesarean section", "c-section"],
            First("Cefazolin", "Single dose"),
            Allergy("Clindamycin + gentamicin", "Single dose")),
        P(6, "Gynecological Surgeries", "Adult/Pediatric Summary", 19, "SURG_HYSTERECTOMY", "Hysterectomy (Vaginal or Abdominal)",
            ["hysterectomy", "vaginal hysterectomy", "abdominal hysterectomy", "laparoscopic hysterectomy"],
            First("Cefazolin", "Single dose"),
            Allergy("Clindamycin + gentamicin", "Single dose")),
        P(7, "Head and Neck and Neurosurgeries", "Adult/Pediatric Summary", 19, "SURG_ENT_CLEAN_CONTAMINATED_HEAD_NECK", "Clean-contaminated cancer surgery, and other clean-contaminated procedure",
            ["clean-contaminated cancer surgery", "clean contaminated head and neck", "neck dissection"],
            First("Cefazolin + metronidazole OR cefuroxime", "Single dose or per procedure duration"),
            Allergy("Clindamycin", "Single dose or per procedure duration")),
        PN(7, "Head and Neck and Neurosurgeries", "Adult/Pediatric Summary", 20, "SURG_EG_HEAD_NECK_PROSTHESIS", "Clean with placement of prosthesis",
            ["head and neck prosthesis", "clean with placement of prosthesis", "tympanostomy tubes"],
            "Except for tympanostomy tubes. No need for antibiotic prophylaxis in clean procedures without prosthesis placement.",
            First("Cefazolin OR cefuroxime", "Single dose", "No antibiotic prophylaxis is needed for clean procedures without the listed prosthesis indication."),
            Allergy("Clindamycin", "Single dose")),
        PN(7, "Head and Neck and Neurosurgeries", "Adult/Pediatric Summary", 20, "SURG_NEURO_CLEAN_WOUNDS", "Elective craniotomy and cerebrospinal fluid-shunting procedures",
            ["elective craniotomy", "CSF shunt", "cerebrospinal fluid shunt"],
            "Neurosurgery: Either a single-dose prophylaxis regimen or a regimen with a duration of 24-48 hours postoperatively is acceptable.",
            First("Cefazolin", "Single dose or 24-48 hours postoperatively", "Neurosurgery may use either single-dose prophylaxis or a regimen lasting 24-48 hours postoperatively."),
            Allergy("Clindamycin", "Single dose or 24-48 hours postoperatively")),
        PN(7, "Head and Neck and Neurosurgeries", "Adult/Pediatric Summary", 20, "SURG_EG_INTRATHECAL_PUMPS", "Implantation of Intrathecal Pumps",
            ["intrathecal pump", "intrathecal pump implantation"],
            "Neurosurgery: Either a single-dose prophylaxis regimen or a regimen with a duration of 24-48 hours postoperatively is acceptable.",
            First("Cefazolin", "Single dose or 24-48 hours postoperatively", "Neurosurgery may use either single-dose prophylaxis or a regimen lasting 24-48 hours postoperatively."),
            Allergy("Clindamycin", "Single dose or 24-48 hours postoperatively")),

        PN(8, "Orthopedic Surgeries", "Adult/Pediatric Summary", 20, "SURG_SPINE", "Spinal procedures with and without instrumentation",
            ["spinal procedures", "spine surgery", "spinal surgery", "instrumentation"],
            "Antibiotic prophylaxis is not needed for clean hand, knee, or foot operations without implantation of foreign materials. Open fracture types I or II: Use antibiotics for 24 hours.",
            First("Cefazolin", "Single dose", "Antibiotic prophylaxis is not needed for clean hand, knee, or foot operations without implantation of foreign materials."),
            Allergy("Clindamycin", "Single dose")),
        PN(8, "Orthopedic Surgeries", "Adult/Pediatric Summary", 20, "SURG_EG_HIP_FRACTURE_REPAIR", "Hip Fracture Repair",
            ["hip fracture repair", "internal fixation", "nails", "screws", "plates", "wires"],
            "Implantation of internal fixation devices (e.g., nails, screws, plates, wires). Antibiotic prophylaxis is not needed for clean hand, knee, or foot operations without implantation of foreign materials.",
            First("Cefazolin", "Single dose", "Implantation of internal fixation devices, e.g. nails, screws, plates, or wires."),
            Allergy("Clindamycin", "Single dose")),
        PN(8, "Orthopedic Surgeries", "Adult/Pediatric Summary", 20, "SURG_ORTHO_IMPLANTS", "Total Joint Replacement Orthopedic Surgeries - open fracture type I or II",
            ["total joint replacement", "open fracture type I", "open fracture type II", "clean wound less than 1 cm", "laceration greater than 1 cm"],
            "Open fracture types I or II: Use antibiotics for 24 hours. Type I fracture: open fracture with clean wound <1 cm long. Type II fracture: open fracture with laceration >1 cm long without extensive soft tissue damage.",
            First("Cefazolin", "24 hours for open fracture type I or II"),
            Allergy("Clindamycin", "24 hours for open fracture type I or II")),
        PN(8, "Orthopedic Surgeries", "Adult/Pediatric Summary", 21, "SURG_EG_OPEN_FRACTURE_TYPE_III", "Orthopedic Surgeries - open fracture type III",
            ["open fracture type III", "gross contamination", "soil contamination", "fecal contamination", "standing water contamination"],
            "Type III fracture: open segmental fracture, open fracture with extensive soft tissue damage, or traumatic amputation. If no gross contamination, use antibiotics for 48 hours or 24 hours after wound closure, whichever is shorter. If contaminated, use antibiotics for 48 hours after wound closure.",
            First("Ceftriaxone; add metronidazole if contaminated with soil or fecal material. Use piperacillin/tazobactam if contaminated with standing water.", "48 hours or 24 hours after wound closure if no gross contamination, whichever is shorter; 48 hours after wound closure if contaminated."),
            Allergy("Clindamycin + levofloxacin if not contaminated OR levofloxacin + metronidazole if contamination is present", "48 hours or 24 hours after wound closure if no gross contamination, whichever is shorter; 48 hours after wound closure if contaminated.")),
        P(8, "Orthopedic Surgeries", "Adult/Pediatric Summary", 21, "SURG_EG_OPEN_SURGERY_CLOSED_FRACTURE", "Open surgery for closed fracture",
            ["open surgery for closed fracture", "closed fracture surgery"],
            First("Cefazolin", "Single dose"),
            Allergy("Clindamycin", "Single dose")),

        PN(9, "Vascular Surgeries", "Adult/Pediatric Summary", 22, "SURG_VASCULAR_PROCEDURES", "Vascular Surgeries",
            ["vascular surgery", "carotid endarterectomy", "vascular prosthesis", "vascular patch"],
            "Prophylaxis is not routinely indicated for brachiocephalic procedures. However, patients undergoing brachiocephalic procedures involving vascular prostheses or patch implantation (e.g., carotid endarterectomy) may benefit from prophylaxis.",
            First("Cefazolin", "Single dose", "Prophylaxis is not routinely indicated for brachiocephalic procedures, but procedures involving vascular prostheses or patch implantation may benefit."),
            Allergy("Clindamycin", "Single dose")),

        P(10, "Plastic Surgeries", "Adult/Pediatric Summary", 22, "SURG_EG_PLASTIC_SURGERIES", "Plastic Surgeries",
            ["plastic surgery", "clean plastic surgery risk factors", "clean-contaminated plastic surgery"],
            First("Cefazolin", "Single dose"),
            Allergy("Clindamycin + gentamicin OR clindamycin alone if clean with risk factors or clean-contaminated", "Single dose")),

        PN(11, "Ophthalmic Surgeries", "Adult/Pediatric Summary", 22, "SURG_EG_OPHTHALMIC_SURGERIES", "Ophthalmic Surgeries",
            ["ophthalmic surgery", "eye surgery", "intracameral cefazolin", "intracameral cefuroxime"],
            "Optional\nAddition of cefazolin 100 mg by subconjunctival injection or intracameral cefazolin 1-2.5 mg or cefuroxime 1 mg at the end of the procedure is optional.",
            new RecommendationBlock("Recommended - no penicillin allergy", "Topical neomycin + polymyxin B + gramicidin", "given as 1 drop every 5-15 min for 5 doses.", "Per protocol timing", "given as 1 drop every 5-15 min for 5 doses.", "topical", null),
            new RecommendationBlock("Alternative - penicillin allergy", "fourth-generation topical fluoroquinolones (gatifloxacin or moxifloxacin)", "given as 1 drop every 5-15 min for 5 doses.", "Per protocol timing", "given as 1 drop every 5-15 min for 5 doses.", "topical", null)),

        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_BILIARY_CHOLODOCHAL", "Neonatal biliary tract / choledochal cyst",
            ["neonate biliary tract", "choledochal cyst"],
            "The following types of surgeries do NOT require preoperative antibiotic prophylaxis: Central Venous Catheter (CVC/Broviac/Port), Bronchoscopy, Circumcision, Inguinal hernia, Neonatal testicular torsion, Ovarian cyst, Gastroschisis/Omphalocele.",
            First("One dose of cefazolin", "Single dose")),
        P(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_NO_PROPHYLAXIS", "Neonatal procedures where preoperative prophylaxis is not required",
            ["central venous catheter", "CVC", "Broviac", "Port", "bronchoscopy", "circumcision", "inguinal hernia", "neonatal testicular torsion", "ovarian cyst", "gastroschisis", "omphalocele"],
            First("Not recommended", "NA", "The EDA neonate table lists these procedures as not requiring preoperative antibiotic prophylaxis.")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_CONGENITAL_DIAPHRAGMATIC_HERNIA", "Congenital Diaphragmatic Hernia",
            ["congenital diaphragmatic hernia"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_DUODENAL_ATRESIA", "Duodenal Atresia",
            ["duodenal atresia"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_GASTROSTOMY_TUBE", "Gastrostomy Tube",
            ["gastrostomy tube"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_NISSEN_FUNDOPLICATION", "Nissen Fundoplication",
            ["nissen fundoplication"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_LIVER_BIOPSY", "Liver Biopsy",
            ["liver biopsy"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_HEAD_NECK", "Head and Neck Surgeries",
            ["head and neck surgeries"],
            "Duration: Single dose.",
            First("One dose of cefazolin", "Single dose")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_JEJUNAL_ILEAL_ATRESIA", "Jejunal/Ileal Atresia",
            ["jejunal atresia", "ileal atresia"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_EA_TEF", "Esophageal Atresia with or without Tracheoesophageal Fistula (EA/TEF)",
            ["esophageal atresia", "tracheoesophageal fistula", "ea/tef"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_HIRSCHPRUNG", "Hirschprung Disease Pull-through",
            ["hirschprung disease pull-through", "hirschprung"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_OSTOMY_CLOSURE", "Ostomy closure",
            ["ostomy closure"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 23, "SURG_EG_NEONATE_PSARP", "Posterior sagittal Anorectoplasty (PSARP)",
            ["posterior sagittal anorectoplasty", "psarp"],
            "Duration: 24-48 hours.",
            First("Cefazolin/metronidazole OR piperacillin/tazobactam OR cefoxitin", "24-48 hours")),
        PN(12, "Neonatal Surgical Prophylaxis", "Neonate Summary", 24, "SURG_EG_NEONATE_CARDIAC", "Cardiac Surgeries through Lateral Thoracotomy or Median Sternotomy (Closed or Open Sternum)",
            ["neonate cardiac surgery", "lateral thoracotomy", "median sternotomy", "closed sternum", "open sternum"],
            "Use vancomycin if known colonization/infection with MRSA.",
            First("Cefazolin", "Not specified in source table"),
            Conditional("Alternative - known MRSA colonization/infection", "Vancomycin", "Not specified in source table", "Use vancomycin if known colonization/infection with MRSA."))
    ];

    private static ProcedureSeed P(int sectionOrder, string sectionTitle, string table, int page, string code, string name, string[] aliases, params RecommendationBlock[] blocks)
        => new(sectionOrder, sectionTitle, table, page, code, name, aliases, blocks, null);

    private static ProcedureSeed PN(int sectionOrder, string sectionTitle, string table, int page, string code, string name, string[] aliases, string notes, params RecommendationBlock[] blocks)
        => new(sectionOrder, sectionTitle, table, page, code, name, aliases, blocks, notes);

    private sealed record ProcedureSeed(
        int SectionOrder,
        string SectionTitle,
        string Table,
        int Page,
        string Code,
        string Name,
        IReadOnlyList<string> Aliases,
        IReadOnlyList<RecommendationBlock> Blocks,
        string? Notes);

    private sealed record RecommendationBlock(
        string Line,
        string Regimen,
        string Dose,
        string Frequency,
        string Duration,
        string Route,
        string? Rationale);

    private sealed record SurgicalDoseProfile(
        string DisplayName,
        IReadOnlyList<string> Aliases,
        string AdultDose,
        string PediatricDose,
        string RedosingInterval,
        string PreoperativeDoseTime,
        string PostoperativeRegimen);
}

