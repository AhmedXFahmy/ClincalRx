using ClinicalRx.Domain.Diseases;
using ClinicalRx.Domain.Guidelines;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Infrastructure.Persistence;

internal static class NonSurgicalAntimicrobialProphylaxisSeedData
{
    public const string GuidelineIdCode = "NSAP-EDA-2023";
    public const string GuidelineTitle = "National Guidance for Non-Surgical Antimicrobial Prophylaxis";
    public const string SourceUrl = "https://edaegypt.gov.eg/media/2exgmxed/8-national-guidance-for-non-surgical-antimicrobial-prophylaxis_33.pdf";

    public static IReadOnlyList<Disease> CreateDiseases() =>
    [
        CreateUmbrellaDisease(),
        CreateConditionDisease(
            "NSAP_ENDOCARDITIS",
            "Endocarditis",
            [
                "endocarditis prophylaxis",
                "infective endocarditis",
                "IE dental prophylaxis",
                "dental prophylaxis cardiac condition",
                "prosthetic valve dental prophylaxis"
            ]),
        CreateConditionDisease("NSAP_RHEUMATIC_FEVER", "Rheumatic fever", ["acute rheumatic fever", "rheumatic heart disease", "mitral stenosis", "Cardiac Conditions"]),
        CreateConditionDisease("NSAP_CHEMO_NEUTROPENIA", "Chemotherapy induced neutropenia", ["neutropenia", "chemotherapy neutropenia", "acute leukemia", "Cancer Related Infections"]),
        CreateConditionDisease("NSAP_CMV_HCT", "Cytomegalovirus (CMV)", ["CMV", "cytomegalovirus", "hematopoietic cell transplant", "Cancer Related Infections"]),
        CreateConditionDisease("NSAP_PJP_CANCER", "Pneumocystis jirovecii (PJP)", ["PJP", "pneumocystis jirovecii", "pneumocystis pneumonia", "Cancer Related Infections"]),
        CreateConditionDisease("NSAP_HSV_VZV_SOT", "Herpes simplex virus (HSV), Varicella-Zoster virus (VZV) Prevention", ["HSV", "VZV", "varicella zoster", "solid organ transplant", "Solid Organ Transplant"]),
        CreateConditionDisease("NSAP_ASPERGILLUS_SOT", "Aspergillus", ["aspergillus", "lung transplant", "Solid Organ Transplant"]),
        CreateConditionDisease("NSAP_CANDIDIASIS_SOT", "Candidiasis", ["candidiasis", "candida", "liver transplant", "pancreas transplant", "Solid Organ Transplant"]),
        CreateConditionDisease("NSAP_PCP_IMMUNOCOMPROMISED", "Pneumocystis pneumonia", ["PCP", "PJP", "HIV", "AIDS", "CD4", "Immunocompromised Patients"]),
        CreateConditionDisease("NSAP_COCCIDIOIDES", "Coccidioides immitis", ["coccidioides", "coccidioidomycosis", "positive serology", "Immunocompromised Patients"]),
        CreateConditionDisease("NSAP_CMV_SOT", "Cytomegalovirus (CMV) in solid organ transplant", ["CMV", "cytomegalovirus", "kidney transplant", "Solid Organ Transplant"]),
        CreateConditionDisease("NSAP_TOXOPLASMOSIS", "Toxoplasmosis", ["toxoplasma", "toxoplasmosis", "AIDS", "post transplantation", "Immunocompromised Patients"]),
        CreateConditionDisease("NSAP_TB_BIOLOGICS", "Tuberculosis (TB) before biologics", ["TB", "tuberculosis", "latent TB", "TNF blockers", "biologics"]),
        CreateConditionDisease("NSAP_PRE_EXPOSURE_INFLUENZA", "Influenza pre-exposure prophylaxis", ["influenza", "flu", "pre exposure", "Pre Exposure Prophylaxis"]),
        CreateConditionDisease("NSAP_MALARIA", "Malaria", ["malaria", "travel prophylaxis", "malarious areas", "Pre Exposure Prophylaxis"]),
        CreateConditionDisease("NSAP_POST_EXPOSURE_INFLUENZA", "Influenza post-exposure prophylaxis", ["influenza", "flu", "post exposure", "Post Exposure Prophylaxis"]),
        CreateConditionDisease("NSAP_MENINGITIS", "Meningitis exposure prophylaxis", ["meningitis", "Hib", "haemophilus influenzae", "neisseria meningitidis", "Post Exposure Prophylaxis"]),
        CreateConditionDisease("NSAP_PERTUSSIS", "Pertussis exposure prophylaxis", ["pertussis", "whooping cough", "household contacts", "Post Exposure Prophylaxis"]),
        CreateConditionDisease("NSAP_RECURRENT_CELLULITIS", "Recurrent cellulitis", ["cellulitis", "erysipelas", "recurrent cellulitis", "Dermatological Condition"]),
        CreateConditionDisease("NSAP_NON_INFECTED_BURN", "Non-infected burn", ["burn", "non infected burn", "mechanical ventilation", "Dermatological Condition"]),
        CreateConditionDisease("NSAP_SCLEROSING_CHOLANGITIS", "Sclerosing cholangitis", ["sclerosing cholangitis", "recurrent cholangitis", "biliary sepsis", "Hepatic Conditions"]),
        CreateConditionDisease("NSAP_SBP", "Spontaneous bacterial peritonitis (SBP)", ["SBP", "spontaneous bacterial peritonitis", "ascites", "cirrhosis", "Hepatic Conditions"]),
        CreateConditionDisease("NSAP_VARICEAL_BLEEDING", "Variceal bleeding", ["variceal bleeding", "GI hemorrhage", "cirrhosis", "Hepatic Conditions"]),
        CreateConditionDisease("NSAP_HEPATIC_ENCEPHALOPATHY", "Hepatic encephalopathy", ["hepatic encephalopathy", "HE", "rifaximin", "Hepatic Conditions"]),
        CreateConditionDisease("NSAP_RECURRENT_CYSTITIS", "Recurrent cystitis", ["cystitis", "recurrent UTI", "urinary tract infection", "Genitourinary & Dialysis"]),
        CreateConditionDisease("NSAP_PERITONEAL_DIALYSIS", "Peritoneal dialysis (PD)", ["peritoneal dialysis", "PD", "catheter", "Genitourinary & Dialysis"]),
        CreateConditionDisease("NSAP_COPD_BRONCHIECTASIS", "COPD / Bronchiectasis", ["COPD", "bronchitis", "bronchiectasis", "Respiratory Conditions"]),
        CreateConditionDisease("NSAP_CYSTIC_FIBROSIS", "Cystic fibrosis (CF)", ["cystic fibrosis", "CF", "pseudomonas aeruginosa", "Respiratory Conditions"]),
        CreateConditionDisease("NSAP_ENDOTRACHEAL_INTUBATION", "Endotracheal intubation", ["endotracheal intubation", "VAP", "ventilator associated pneumonia", "ICU"]),
        CreateConditionDisease("NSAP_INTRAVASCULAR_CATHETER", "Intravascular catheter", ["intravascular catheter", "CRBSI", "catheter related bloodstream infection", "ICU"]),
        CreateConditionDisease("NSAP_ACUTE_PANCREATITIS", "Acute pancreatitis", ["acute pancreatitis", "infected necrosis", "ICU"]),
        CreateConditionDisease("NSAP_CHEST_DRAIN", "Chest drain insertion", ["chest drain", "thoracostomy", "ICU"]),
        CreateConditionDisease("NSAP_CEREBRAL_INTRAVENTRICULAR_DRAIN", "Cerebral intraventricular drains", ["cerebral intraventricular drain", "EVD", "neurocritical care", "ICU"]),
        CreateConditionDisease("NSAP_POSTTRAUMATIC_CSF_FISTULAE", "Posttraumatic cerebrospinal fistulae and skull fractures", ["CSF fistula", "basilar skull fracture", "facial fracture", "ICU"]),
        CreateConditionDisease("NSAP_URINARY_CATHETER", "Urinary Catheter", ["urinary catheter", "CAUTI", "ICU"]),
        CreateConditionDisease("NSAP_MDR_PROPHYLAXIS", "Prophylaxis against Multidrug Resistant Microorganisms (MDR)", ["MDR", "multidrug resistant", "ICU"])
    ];

    public static Disease CreateUmbrellaDisease()
    {
        var disease = new Disease
        {
            Code = "NSAP",
            DisplayName = "Non-Surgical Antimicrobial Prophylaxis",
            Icd10Code = null,
            Specialty = "Non-Surgical Antimicrobial Prophylaxis",
            Aliases =
            [
                new DiseaseAlias { Alias = "non surgical antimicrobial prophylaxis", AliasType = "synonym", Weight = 10 },
                new DiseaseAlias { Alias = "non-surgical antimicrobial prophylaxis", AliasType = "synonym", Weight = 10 },
                new DiseaseAlias { Alias = "medical antimicrobial prophylaxis", AliasType = "synonym", Weight = 8 },
                new DiseaseAlias { Alias = "NSAP", AliasType = "abbreviation", Weight = 10 },
                new DiseaseAlias { Alias = "EDA non surgical prophylaxis", AliasType = "source", Weight = 7 }
            ]
        };

        disease.Aliases.ForEach(alias => alias.DiseaseId = disease.Id);
        return disease;
    }

    public static SeededProtocol CreateProtocol(Guid diseaseId)
    {
        var guideline = new Guideline
        {
            Code = GuidelineIdCode,
            Title = GuidelineTitle,
            Organization = "Egyptian Drug Authority / Central Administration of Pharmaceutical Care",
            LocalVersion = "1.0",
            SourceYear = 2023,
            SourceUrl = SourceUrl,
            ProtocolType = "Guideline",
            ClinicalCategory = "Non-Surgical Antimicrobial Prophylaxis",
            DiseaseId = diseaseId,
            Status = GuidelineStatus.Active,
            ApprovedAt = new DateTimeOffset(2026, 5, 17, 0, 0, 0, TimeSpan.FromHours(2)),
            ApprovedBy = "clinical-review"
        };

        guideline.Sections.AddRange(CreateSections(guideline.Id));
        var rules = CreateRules(guideline);
        return new SeededProtocol(guideline, rules, [], []);
    }

    public static IReadOnlyList<GuidelineSection> CreateSections(Guid guidelineId) =>
    [
        Section(guidelineId, "Introduction", 1),
        Section(guidelineId, "Risks of Antibiotics Misuse", 2),
        Section(guidelineId, "Appropriate Use of Antimicrobials", 3),
        Section(guidelineId, "Non-Surgical Prophylactic Antimicrobials", 4),
        Section(guidelineId, "Cardiac Conditions", 5),
        Section(guidelineId, "Cancer Related Infections", 6),
        Section(guidelineId, "Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients", 7),
        Section(guidelineId, "Pre Exposure Prophylaxis", 8),
        Section(guidelineId, "Post Exposure Prophylaxis", 9),
        Section(guidelineId, "Dermatological Condition", 10),
        Section(guidelineId, "Hepatic Conditions", 11),
        Section(guidelineId, "Genitourinary & Dialysis", 12),
        Section(guidelineId, "Respiratory Conditions", 13),
        Section(guidelineId, "Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)", 14),
        Section(guidelineId, "Common Instructions to Avoid Misuse of Antimicrobials", 15),
        Section(guidelineId, "Contributors", 16),
        Section(guidelineId, "References", 17)
    ];

    public static bool IsNonSurgicalAntimicrobialProphylaxisGuideline(Guideline guideline)
        => string.Equals(guideline.Code, GuidelineIdCode, StringComparison.OrdinalIgnoreCase);

    private static IReadOnlyList<ClinicalRule> CreateRules(Guideline guideline)
    {
        var rules = new List<ClinicalRule>();
        var sections = guideline.Sections.ToDictionary(s => s.Title.Trim(), StringComparer.OrdinalIgnoreCase);

        ClinicalRule Rule(string sectionTitle, string name, string code, string evidence, int priority = 10)
        {
            var rule = new ClinicalRule
            {
                GuidelineId = guideline.Id,
                GuidelineSectionId = sections.TryGetValue(sectionTitle.Trim(), out var sec) ? sec.Id : guideline.Sections.First().Id,
                RuleName = name,
                DiagnosisCode = code,
                RuleType = RuleType.ClinicalSelection,
                Priority = priority,
                IsActive = true,
                Status = RuleStatus.Active,
                SourceSectionTitle = sectionTitle,
                EvidenceText = evidence
            };
            rule.Conditions.Add(Condition(rule.Id, "diagnosisCode", "eq", code));
            return rule;
        }

        // 1. Endocarditis (already existing in code)
        var endo = Rule("Cardiac Conditions", "Endocarditis prophylaxis for at-risk cardiac patients undergoing dental procedures", "NSAP_ENDOCARDITIS", "Vulnerable people: Prosthetic cardiac valve or prosthetic material used for cardiac valve repair; Previous infective endocarditis (IE); Congenital heart disease (CHD) (unrepaired cyanotic CHD, including palliative shunts and conduits; completely repaired congenital heart defect with prosthetic material or device within the first 6 months after the procedure; repaired CHD with residual defects at the site or adjacent to the site of a prosthetic patch or prosthetic device); Prophylaxis is recommended for patients with these conditions who undergo dental procedures involving manipulation of gingival tissue, dental periapical regions, or perforation of the oral mucosa.");
        endo.Recommendations.AddRange(new[]
        {
            Recommendation(endo.Id, "Amoxicillin", "penicillin", "2 g", "once", "30-60 minutes before procedure", "PO", "FirstLine", 1, "Vulnerable people: prosthetic cardiac valve or prosthetic material used for cardiac valve repair; previous infective endocarditis; congenital heart disease. Procedure scope: manipulation of gingival tissue, dental periapical regions, or perforation of the oral mucosa."),
            Recommendation(endo.Id, "Cephalexin", "cephalosporin", "2 g", "once", "30-60 minutes before procedure", "PO", "If penicillin allergy", 2, "Penicillin allergy alternative. Avoid cephalosporins in patients with severe immediate penicillin hypersensitivity unless reviewed."),
            Recommendation(endo.Id, "Azithromycin", "macrolide", "500 mg", "once", "30-60 minutes before procedure", "PO", "If penicillin allergy", 3, "Penicillin allergy alternative."),
            Recommendation(endo.Id, "Clarithromycin", "macrolide", "500 mg", "once", "30-60 minutes before procedure", "PO", "If penicillin allergy", 4, "Penicillin allergy alternative."),
            Recommendation(endo.Id, "Cefazolin or Ceftriaxone", "cephalosporin", "1 g", "once", "30-60 minutes before procedure", "IV/IM", "If penicillin allergy", 5, "Parenteral penicillin allergy alternative.")
        });
        rules.Add(endo);

        var r0 = Rule("Cardiac Conditions", "Rheumatic fever secondary prophylaxis", "NSAP_RHEUMATIC_FEVER", "Vulnerable people: Patients with previous documented rheumatic fever or those with rheumatic heart disease (specifically mitral stenosis); Prophylaxis duration based on carditis: 1) No carditis: continue prophylaxis for 5 years after the acute rheumatic fever or until age 21, whichever is longer; 2) Carditis without residual heart disease: continue prophylaxis for 10 years after the acute rheumatic fever or until age 21, whichever is longer; 3) Carditis with residual valvular disease: continue prophylaxis for 10 years since the last episode or until age 40, whichever is longer (lifetime prophylaxis may be needed).");
        r0.Recommendations.AddRange(new[]
        {
            Recommendation(r0.Id, "Benzathine Penicillin G (Weight >= 27 kg)", "penicillin", "1.2 million units", "every 3-4 weeks", "If no rheumatic carditis: continue prophylaxis 5 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis without residual heart disease: continue prophylaxis for 10 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis with residual valvular disease: continue prophylaxis for 10 years since last episode or until age 40, whichever is longer, lifetime prophylaxis may be needed", "IM", "FirstLine", 1, "First-line injection for patients weighing 27 kg or more. Duration is based on carditis status."),
            Recommendation(r0.Id, "Benzathine Penicillin G (Weight < 27 kg)", "penicillin", "600,000 units", "every 3-4 weeks", "If no rheumatic carditis: continue prophylaxis 5 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis without residual heart disease: continue prophylaxis for 10 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis with residual valvular disease: continue prophylaxis for 10 years since last episode or until age 40, whichever is longer, lifetime prophylaxis may be needed", "IM", "FirstLine", 2, "First-line injection for patients weighing less than 27 kg. Duration is based on carditis status."),
            Recommendation(r0.Id, "Penicillin V", "penicillin", "250 mg", "twice daily (bid)", "If no rheumatic carditis: continue prophylaxis 5 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis without residual heart disease: continue prophylaxis for 10 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis with residual valvular disease: continue prophylaxis for 10 years since last episode or until age 40, whichever is longer, lifetime prophylaxis may be needed", "PO", "Alternative", 3, "Alternative oral regimen. Duration is based on carditis status."),
            Recommendation(r0.Id, "Azithromycin (Weight >= 27 kg)", "macrolide", "250 mg", "once daily", "If no rheumatic carditis: continue prophylaxis 5 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis without residual heart disease: continue prophylaxis for 10 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis with residual valvular disease: continue prophylaxis for 10 years since last episode or until age 40, whichever is longer, lifetime prophylaxis may be needed", "PO", "If penicillin allergy", 4, "Preferred oral regimen if penicillin allergic for patients weighing 27 kg or more. Duration is based on carditis status."),
            Recommendation(r0.Id, "Azithromycin (Weight < 27 kg)", "macrolide", "5 mg/kg", "once daily", "If no rheumatic carditis: continue prophylaxis 5 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis without residual heart disease: continue prophylaxis for 10 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis with residual valvular disease: continue prophylaxis for 10 years since last episode or until age 40, whichever is longer, lifetime prophylaxis may be needed", "PO", "If penicillin allergy", 5, "Preferred oral regimen if penicillin allergic for patients weighing less than 27 kg. Duration is based on carditis status."),
            Recommendation(r0.Id, "Erythromycin", "macrolide", "10 mg/kg (up to 250 mg)", "twice daily (bid)", "If no rheumatic carditis: continue prophylaxis 5 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis without residual heart disease: continue prophylaxis for 10 years after the acute rheumatic fever or until age 21, whichever is longer. Carditis with residual valvular disease: continue prophylaxis for 10 years since last episode or until age 40, whichever is longer, lifetime prophylaxis may be needed", "PO", "If penicillin allergy", 6, "Alternative oral macrolide if penicillin allergic. Duration is based on carditis status.")
        });
        rules.Add(r0);

        var r1 = Rule("Cancer Related Infections", "Chemotherapy Induced Neutropenia Prophylaxis", "NSAP_CHEMO_NEUTROPENIA", "Vulnerable people: Intermediate risk patients (Autologous HCT, Lymphoma, Multiple myeloma, CLL, Purine analog therapy like fludarabine/clofarabine/nelarabine/cladribine, or anticipated neutropenia ANC > 1000 for 7-10 days); High risk patients (Allogeneic HCT, Acute leukemia during induction/consolidation/maintenance, Alemtuzumab therapy, moderate to severe GVHD, or anticipated neutropenia greater than 10 days); Low risk patients (Standard chemotherapy for most solid tumors, anticipated neutropenia < 7 days) if they have a prior HSV episode; Patients receiving proteasome inhibitors (high risk for VZV).");
        r1.Recommendations.AddRange(new[]
        {
            Recommendation(r1.Id, "Levofloxacin", "fluoroquinolone", "500-750 mg", "once daily (every 24 hours)", "Until recovery of neutropenia", "PO/IV", "FirstLine", 1, "Antibacterial prophylaxis"),
            Recommendation(r1.Id, "Ciprofloxacin", "fluoroquinolone", "500-750 mg PO q12h OR 400 mg IV q8-12h", "every 12 hours (PO) or every 8-12 hours (IV)", "Until recovery of neutropenia", "PO/IV", "Alternative", 2, "Antibacterial prophylaxis alternative. IV is indicated if PO is not tolerated/feasible."),
            Recommendation(r1.Id, "Sulfamethoxazole/trimethoprim", "sulfonamide", "1 DS tab", "3 times per week", "Until recovery of neutropenia", "PO", "Alternative", 3, "Antibacterial prophylaxis"),
            Recommendation(r1.Id, "Fluconazole", "antifungal", "400 mg", "once daily (every 24 hours)", "Until recovery of neutropenia", "PO/IV", "FirstLine", 4, "Antifungal prophylaxis (ALL, auto HCT)"),
            Recommendation(r1.Id, "Posaconazole", "antifungal", "200 mg", "three times daily (TID)", "Until recovery of neutropenia", "PO", "Alternative", 5, "Antifungal prophylaxis (AML, MDS)"),
            Recommendation(r1.Id, "Micafungin", "antifungal", "150 mg", "once daily", "Until recovery of neutropenia", "IV", "Alternative", 6, "Antifungal prophylaxis (AML, MDS)"),
            Recommendation(r1.Id, "Acyclovir", "antiviral", "400-800 mg", "twice daily (bid)", "For intermediate risk: Consider during active therapy and possibly longer depending on degree of immunosuppression. If autologous hematopoietic cell transplant (HCT): Consider for at least 6-12 months after autologous HCT. For high risk: During active therapy including periods of neutropenia. For High risk (on Alemtuzumab therapy): Minimum of 2 months after alemtuzumab and until CD4 >= 200 cells/mcL. For allogeneic HCT: Prophylaxis should be considered for at least 1 year after allogeneic HCT. If post-Varicella-Zoster virus (VZV) exposure prophylaxis: Acyclovir 800 mg PO 5 times daily.", "PO", "FirstLine", 7, "Antiviral prophylaxis (HSV/VZV)"),
            Recommendation(r1.Id, "Acyclovir (Post-VZV Exposure)", "antiviral", "800 mg", "5 times daily", "Post-Varicella-Zoster virus (VZV) exposure prophylaxis", "PO", "Alternative", 8, "Post-Varicella-Zoster virus (VZV) exposure prophylaxis")
        });
        rules.Add(r1);

        var r2 = Rule("Cancer Related Infections", "Cytomegalovirus (CMV) in HCT", "NSAP_CMV_HCT", "Vulnerable people: High-risk CMV patients (Allogeneic HCT recipients or patients receiving Alemtuzumab); CMV seropositive recipient (R+) of a CMV seronegative donor (D-); Patients undergoing T-cell depleted or cord blood transplants; Patients with Graft versus Host Disease (GVHD).");
        r2.Recommendations.AddRange(new[]
        {
            Recommendation(r2.Id, "Ganciclovir", "antiviral", "5 mg/kg", "every 12 hours", "Antiviral is needed for at least 2 weeks and until CMV is no longer detected. Surveillance typically required for at least: 3 to 6 months after transplant in CMV IgG seropositive cases, Graft versus host diseases (GVHD) requiring therapy, and for a minimum of 2 months after alemtuzumab.", "IV", "FirstLine", 1, "If viremia detected and patient is asymptomatic in high-risk patients"),
            Recommendation(r2.Id, "Valganciclovir", "antiviral", "900 mg", "twice daily (bid)", "Induction dose: 900 mg twice daily (bid) for at least 2 weeks and until CMV is no longer detected. Maintenance dose: consider additional 900 mg PO daily for at least 7 days after a negative test. Surveillance typically required for at least: 3 to 6 months after transplant in CMV IgG seropositive cases, Graft versus host diseases (GVHD) requiring therapy, and for a minimum of 2 months after alemtuzumab.", "PO", "Alternative", 2, "Induction dose for pre-emptive therapy")
        });
        rules.Add(r2);

        var r3 = Rule("Cancer Related Infections", "PJP in cancer-related immunosuppression", "NSAP_PJP_CANCER", "Vulnerable people: Allogeneic HCT recipients; Patients with Acute Lymphoblastic Leukemia (ALL); Patients receiving Alemtuzumab; Patients receiving selected phosphoinositide 3-kinase (PI3K) inhibitors with or without rituximab; Patients receiving prolonged corticosteroids (>= 20 mg/day prednisone equivalent for >= 1 month); Patients receiving temozolomide + radiation therapy; Recipients of purine analog therapy and other T-cell-depleting agents; Autologous HCT recipients.");
        r3.Recommendations.AddRange(new[]
        {
            Recommendation(r3.Id, "Sulfamethoxazole/trimethoprim", "sulfonamide", "1 DS tab", "3 times per week", "Allogeneic HCT: For at least 6 months and while receiving Immunosuppressive therapy (IST). ALL: Throughout anti-leukemic therapy. Receiving Alemtuzumab: For a minimum of 2 months after alemtuzumab and until CD4 count is >200 cells/mcL. Receiving PI3K inhibitors or prolonged corticosteroids or temozolomide + radiation: At least through active treatment. Recipients of purine analog therapy and other T-cell-depleting agents: Continue until CD4 count >200 cells/mcL. Autologous HCT: 3-6 months after Transplant.", "PO", "FirstLine", 1, "Primary prophylaxis")
        });
        rules.Add(r3);

        var transplantSection = "Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients";

        var r4 = Rule(transplantSection, "HSV/VZV prevention in solid organ transplant", "NSAP_HSV_VZV_SOT", "Vulnerable people: HSV-seropositive patient undergoing solid-organ transplant.");
        r4.Recommendations.AddRange(new[]
        {
            Recommendation(r4.Id, "Acyclovir", "antiviral", "400-800 mg", "twice daily (bid)", "During the 1st month post-transplant if HSV seropositive and not on CMV prophylaxis. N.B., in SOT recipients, consider restarting prophylaxis during periods of intensified immunosuppression.", "PO", "FirstLine", 1, "If HSV seropositive and not on CMV prophylaxis")
        });
        rules.Add(r4);

        var r5 = Rule(transplantSection, "Aspergillus", "NSAP_ASPERGILLUS_SOT", "Vulnerable people: Lung transplant recipients during periods of increased risk (intensified immunosuppression).");
        r5.Recommendations.AddRange(new[]
        {
            Recommendation(r5.Id, "Posaconazole", "antifungal", "Suspension: 200 mg; Intravenous (IV): 300 mg over 90 minutes", "4 times a day (qid), then twice daily (bid) after stabilization (Suspension); twice daily (bid) on day 1, then once daily (IV)", "During periods of increased risk (intensified immune suppression)", "PO/IV", "FirstLine", 1, "Suspension: 200 mg 4 times a day (qid), then 400 mg twice daily (bid) after stabilization. Intravenous (IV): 300 mg over 90 minutes twice daily (bid) on day 1, then 300 mg IV once daily."),
            Recommendation(r5.Id, "Voriconazole", "antifungal", "200 mg", "twice daily (bid)", "During periods of increased risk (intensified immune suppression)", "PO", "Alternative", 2, "Lung transplant recipient"),
            Recommendation(r5.Id, "Caspofungin", "antifungal", "70 mg loading over one hour on day 1, then 50 mg daily", "once daily", "During periods of increased risk (intensified immune suppression)", "IV", "Alternative", 3, "70 mg loading dose on day 1, then 50 mg IV daily"),
            Recommendation(r5.Id, "Itraconazole", "antifungal", "200 mg", "twice daily (bid)", "During periods of increased risk (intensified immune suppression)", "PO", "Alternative", 4, "Lung transplant recipient")
        });
        rules.Add(r5);

        var r6 = Rule(transplantSection, "Candidiasis", "NSAP_CANDIDIASIS_SOT", "Vulnerable people: Liver transplant recipients with >= 2 risk factors (prolonged/repeat operation, retransplantation, renal failure, high transfusion requirement, choledocojejunostomy, or perioperative Candida colonization); Pancreas transplant recipients with enteric drainage, vascular thrombosis, or post-perfusion pancreatitis; Small-bowel recipients with graft rejection/dysfunction, enhanced immunosuppression, anastomotic disruption, abdominal reoperation, or multi-visceral transplantation; Note that lung transplant recipients should be considered for antifungal prophylaxis that includes activity against Aspergillus.");
        r6.Recommendations.AddRange(new[]
        {
            Recommendation(r6.Id, "Fluconazole", "antifungal", "400 mg", "once daily (every 24 hours)", "Duration varies by risk factors and which organ transplanted", "PO/IV", "FirstLine", 1, "Solid organ transplant recipients: 1) Liver with >=2 risk factors (prolonged/repeat surgery, retransplantation, renal failure, high transfusion, choledocojejunostomy, or perioperative colonization). 2) Pancreas with enteric drainage, vascular thrombosis, or post perfusion pancreatitis. 3) Small-bowel with graft rejection/dysfunction, enhanced immunosuppression, anastomotic disruption, abdominal reoperation, or multi-visceral transplantation. [N.B. Lung transplant recipients require Aspergillus-active agent]"),
            Recommendation(r6.Id, "Anidulafungin", "antifungal", "200 mg IV loading, then 100 mg daily", "once daily", "Duration varies by risk factors and which organ transplanted", "IV", "Alternative", 2, "Echinocandin alternative (200 mg loading dose). Mapped for liver, pancreas, or small-bowel transplant recipients with matching high-risk factors when fluconazole is not preferred.")
        });
        rules.Add(r6);

        var r7 = Rule(transplantSection, "Pneumocystis pneumonia", "NSAP_PCP_IMMUNOCOMPROMISED", "Vulnerable people: HIV/AIDS patients with CD4 count < 200 cells/uL; Patients taking prednisone equivalent of >= 20 mg/day for more than 1 month; Solid organ transplant recipients during periods of active immunosuppression.");
        r7.Recommendations.AddRange(new[]
        {
            Recommendation(r7.Id, "Sulfamethoxazole/trimethoprim", "sulfonamide", "1 DS tab", "once daily (every 24 hours) or 3 times per week", "Continue until CD4 count >200 for 3 months", "PO", "FirstLine", 1, "HIV/AIDS or prolonged corticosteroids")
        });
        rules.Add(r7);

        var r8 = Rule(transplantSection, "Coccidioides immitis prophylaxis", "NSAP_COCCIDIOIDES", "Vulnerable people: Organ transplant recipients (including lung and non-lung) with positive Coccidioides serology and no active infection at the time of transplant; HIV-infected patients with CD4 count < 250 cells/mm3 who have a new positive serology.");
        r8.Recommendations.AddRange(new[]
        {
            Recommendation(r8.Id, "Fluconazole", "antifungal", "400 mg once daily for 1 year, then 200 mg once daily", "once daily", "Indefinitely", "PO", "FirstLine", 1, "Non-lung solid organ transplant recipient with positive serology"),
            Recommendation(r8.Id, "Fluconazole", "antifungal", "400 mg", "once daily", "Indefinitely", "PO", "FirstLine", 2, "Lung transplant recipient with positive serology"),
            Recommendation(r8.Id, "Fluconazole", "antifungal", "400 mg", "once daily", "until antiretroviral therapy has fully suppressed HIV replication and the CD4 count is >=250 cells/mm3", "PO", "FirstLine", 3, "HIV patient with positive serology (active prophylaxis until CD4 count recovers)")
        });
        rules.Add(r8);

        var r9 = Rule(transplantSection, "CMV in solid organ transplant", "NSAP_CMV_SOT", "Vulnerable people: High-risk adult solid organ transplant recipients (donor CMV seropositive/recipient CMV seronegative) undergoing kidney or kidney/pancreas transplantation; Solid organ transplant recipients receiving lymphocyte-depleting antibodies for the treatment of rejection.");
        r9.Recommendations.AddRange(new[]
        {
            Recommendation(r9.Id, "Valganciclovir", "antiviral", "900 mg", "once daily (every 24 hours)", "3-12 months according to organ and donor/recipient CMV serostatus.", "PO", "FirstLine", 1, "Beginning post-engraftment")
        });
        rules.Add(r9);

        var r10 = Rule(transplantSection, "Toxoplasmosis", "NSAP_TOXOPLASMOSIS", "Vulnerable people: Primary prophylaxis indicated for immunocompromised patients (AIDS, post-transplantation) with CD4 count < 100 cells/uL and positive IgG antibody to toxoplasmosis; Secondary prophylaxis indicated for patients after successful treatment of cerebral toxoplasmosis.");
        r10.Recommendations.AddRange(new[]
        {
            Recommendation(r10.Id, "Sulfamethoxazole/trimethoprim", "sulfonamide", "1 DS tab", "once daily", "continue prophylactic regimen until CD4 count >200 cells/μL for 3 month", "PO", "FirstLine", 1, "Primary prophylaxis"),
            Recommendation(r10.Id, "Dapsone + Pyrimethamine + Folinic acid", "combination", "50 mg + 50 mg + 25 mg", "daily / weekly", "continue prophylactic regimen until CD4 count >200 cells/μL for 3 month", "PO", "Alternative", 2, "Dapsone 50 mg daily + pyrimethamine 50 mg weekly + folinic acid 25 mg weekly"),
            Recommendation(r10.Id, "Clindamycin + Pyrimethamine + Folinic acid", "combination", "600 mg + 25-50 mg + 10-25 mg", "every 8 hours / every 24 hours", "continue suppression until CD4 count > 200 cells/μL for 6 months", "PO", "Alternative", 3, "Secondary prophylaxis: clindamycin 600 mg every 8 hours + pyrimethamine 25-50 mg once daily + folinic acid 10-25 mg once daily"),
            Recommendation(r10.Id, "Sulfamethoxazole/trimethoprim (Secondary Prophylaxis)", "sulfonamide", "1 DS tab", "once daily", "continue suppression until CD4 count > 200 cells/μL for 6 months", "PO", "Alternative", 4, "Secondary prophylaxis after treatment of cerebral toxoplasmosis")
        });
        rules.Add(r10);

        var r11 = Rule(transplantSection, "Tuberculosis before biologics", "NSAP_TB_BIOLOGICS", "Vulnerable people: Patients scheduled to start treatment with biologic therapies including TNF blockers (etanercept, infliximab, adalimumab, certolizumab, golimumab), abatacept, alemtuzumab, anakinra, canakinumab, tocilizumab, or tofacitinib.");
        r11.Recommendations.AddRange(new[]
        {
            Recommendation(r11.Id, "Latent TB Therapy (e.g., Isoniazid)", "antitubercular", "As specified in the latent tuberculosis protocol", "As specified in the protocol", "Treat as latent TB", "PO", "FirstLine", 1, "Screen for latent TB; if present, treat as latent TB before starting biologics (such as TNF blockers). Drug/dosing not specified in source; Isoniazid is the clinical standard.")
        });
        rules.Add(r11);

        var r12 = Rule("Pre Exposure Prophylaxis", "Influenza pre-exposure prophylaxis", "NSAP_PRE_EXPOSURE_INFLUENZA", "Vulnerable people: Persons at very high risk for influenza complications (e.g., severely immunocompromised patients) who are not protected by vaccination, only during periods of widespread community outbreaks.");
        r12.Recommendations.AddRange(new[]
        {
            Recommendation(r12.Id, "Oseltamivir", "antiviral", "75 mg", "once daily", "Continue for the duration of influenza activity or for 2 weeks following vaccination", "PO", "FirstLine", 1, "For severely immunocompromised patients not protected by vaccination")
        });
        rules.Add(r12);

        var r13 = Rule("Pre Exposure Prophylaxis", "Malaria pre-exposure prophylaxis", "NSAP_MALARIA", "Vulnerable people: Individuals traveling to malaria-endemic destinations; Chloroquine/hydroxychloroquine use is restricted to destinations where chloroquine resistance is not present; Doxycycline is contraindicated in pregnant women, individuals with tetracycline allergy, and children under 8 years of age.");
        r13.Recommendations.AddRange(new[]
        {
            Recommendation(r13.Id, "Chloroquine", "antimalarial", "300 mg base", "once weekly", "Should begin 1-2 weeks before travel to malarious areas. It should be continued by taking the drug once a week, on the same day of the week, during travel in malarious areas & for 4 weeks after a traveler leaves these areas", "PO", "FirstLine", 1, "Begin 1-2 weeks before travel"),
            Recommendation(r13.Id, "Doxycycline", "tetracycline", "100 mg", "once daily", "Begin 1-2 days before travel to malarious areas. Take daily at the same time each day while in the malarious area and for 4 weeks after leaving such areas.", "PO", "Alternative", 2, "Begin 1-2 days before travel. Avoid in pregnancy or children < 8."),
            Recommendation(r13.Id, "Hydroxychloroquine sulfate", "antimalarial", "310 mg base (400 mg salt)", "once weekly", "Should begin 1-2 weeks before travel to malarious areas. It should be continued by taking the drug once a week, on the same day of the week, during travel in malarious areas & for 4 weeks after a traveler leaves these areas", "PO", "Alternative", 3, "Begin 1-2 weeks before travel. Use only where chloroquine resistance is not present.")
        });
        rules.Add(r13);

        var r14 = Rule("Post Exposure Prophylaxis", "Influenza post-exposure prophylaxis", "NSAP_POST_EXPOSURE_INFLUENZA", "Vulnerable people: People at high risk of severe disease with close contact within the past 48 hours with a confirmed or suspected influenza case; Immunosuppressed patients due to AIDS, cancer chemotherapy, or transplant; Non-immunized nursing home residents in the midst of an influenza outbreak; Adults aged >= 65 years; Pregnant women or postpartum women (within 2 weeks after delivery); Persons with BMI >= 40 kg/m2; Individuals with chronic medical conditions (pulmonary, cardiovascular, renal, hepatic, hematologic, metabolic, or neurologic).");
        r14.Recommendations.AddRange(new[]
        {
            Recommendation(r14.Id, "Oseltamivir", "antiviral", "75 mg", "once daily", "Start within 48 hours of the exposure. Continue for 1 week after last exposure (if previously vaccinated) or 2 weeks (if unvaccinated).", "PO", "FirstLine", 1, "Start within 48 hours of exposure. Duration is 1 week for previously vaccinated individuals, or 2 weeks for unvaccinated.")
        });
        rules.Add(r14);

        var r15 = Rule("Post Exposure Prophylaxis", "Meningitis exposure prophylaxis", "NSAP_MENINGITIS", "If Haemophilus influenzae type B (Hib): Close contact group: persons who reside with the patient or a non-resident who has spent 4 hours or more with the index patient for at least 5 of the 7 days preceding the day of hospitalization of the patient. Daycare contact: when two or more cases of invasive Hib disease have occurred within 60 days and unimmunized or under-immunized persons attend the facility. If Neisseria meningitidis: Close contact (e.g., housemates, daycare contacts, cellmates); Unprotected exposure to droplets, nasopharyngeal secretions of documented case (e.g., intubation, mouth-to-mouth resuscitation, kissing, nasotracheal suctioning).");
        r15.Recommendations.AddRange(new[]
        {
            Recommendation(r15.Id, "Rifampin", "rifamycin", "600 mg", "once daily (every 24 hours)", "4 days", "PO", "FirstLine", 1, "For Haemophilus influenzae type B exposure"),
            Recommendation(r15.Id, "Ciprofloxacin", "fluoroquinolone", "20 mg/kg (maximum dose 500 mg)", "single dose", "Single dose", "PO", "Alternative", 2, "For Neisseria meningitidis exposure"),
            Recommendation(r15.Id, "Ceftriaxone", "cephalosporin", "250 mg", "single dose", "Single dose", "IM", "Alternative", 3, "For Neisseria meningitidis exposure"),
            Recommendation(r15.Id, "Rifampin", "rifamycin", "600 mg", "every 12 hours", "2 days", "PO", "Alternative", 4, "For Neisseria meningitidis exposure")
        });
        rules.Add(r15);

        var r16 = Rule("Post Exposure Prophylaxis", "Pertussis exposure prophylaxis", "NSAP_PERTUSSIS", "Vulnerable people: Household contacts or individuals exposed to pertussis within 21 days who are at high risk of severe disease (such as pregnant women or immunosuppressed individuals) or who will be in contact with persons at high risk of severe disease, regardless of their vaccination status.");
        r16.Recommendations.AddRange(new[]
        {
            Recommendation(r16.Id, "Azithromycin", "macrolide", "500 mg on day 1, then 250 mg daily on days 2 to 5", "once daily", "5 days", "PO", "FirstLine", 1, "Preferred macrolide"),
            Recommendation(r16.Id, "Erythromycin", "macrolide", "500 mg", "four times daily (qid)", "14 days", "PO", "Alternative", 2, "Alternative macrolide"),
            Recommendation(r16.Id, "Clarithromycin", "macrolide", "500 mg", "twice daily (bid)", "7 days", "PO", "Alternative", 3, "Alternative macrolide"),
            Recommendation(r16.Id, "Sulfamethoxazole/trimethoprim", "sulfonamide", "1 DS tab", "twice daily (bid)", "14 days", "PO", "Alternative", 4, "If macrolide intolerant")
        });
        rules.Add(r16);

        var r17 = Rule("Dermatological Condition", "Recurrent cellulitis prophylaxis", "NSAP_RECURRENT_CELLULITIS", "Vulnerable people: Patients suffering from frequent recurrent episodes of erysipelas or cellulitis, defined as 2 or more documented episodes over the last 3 years.");
        r17.Recommendations.AddRange(new[]
        {
            Recommendation(r17.Id, "Penicillin V", "penicillin", "250 mg", "twice daily (bid)", "6 months", "PO", "FirstLine", 1, "First line prophylaxis"),
            Recommendation(r17.Id, "Benzathine Penicillin G", "penicillin", "1.2 million units", "every 4 weeks", "6 months", "IM", "Alternative", 2, "Alternative first line"),
            Recommendation(r17.Id, "Azithromycin", "macrolide", "250 mg", "once daily (every 24 hours)", "6 months", "PO", "If penicillin allergy", 3, "Penicillin allergy alternative"),
            Recommendation(r17.Id, "Clarithromycin", "macrolide", "500 mg", "once daily (every 24 hours)", "6 months", "PO", "If penicillin allergy", 4, "Penicillin allergy alternative"),
            Recommendation(r17.Id, "Cephalexin", "cephalosporin", "250 mg", "twice daily (bid)", "6 months", "PO", "Alternative", 5, "If penicillin intolerant")
        });
        rules.Add(r17);

        var r18 = Rule("Dermatological Condition", "Non-infected burn prophylaxis", "NSAP_NON_INFECTED_BURN", "Vulnerable people: Severely burned patients with non-infected burns who require mechanical ventilation.");
        r18.Recommendations.AddRange(new[]
        {
            Recommendation(r18.Id, "Cefazolin", "cephalosporin", "Dose not specified in source", "Frequency not specified in source", "1 week", "IV", "FirstLine", 1, "In severely burned patients requiring mechanical ventilation. Specific dose/frequency not specified in source (1 g IV q8h is common clinical practice)."),
            Recommendation(r18.Id, "Ampicillin sulbactam", "penicillin", "Dose not specified in source", "Frequency not specified in source", "1 week", "IV", "Alternative", 2, "Alternative regimen. Specific dose/frequency not specified in source (1.5-3 g IV q6h is common clinical practice).")
        });
        rules.Add(r18);

        var r19 = Rule("Hepatic Conditions", "Sclerosing cholangitis prophylaxis", "NSAP_SCLEROSING_CHOLANGITIS", "Vulnerable people: Patients with recurrent bacterial cholangitis (recurrent liver/biliary sepsis) due to complex intrahepatic cholangiopathy; Patients with extensive involvement of the biliary tree who present with recurrent episodes of cholangitis requiring long-term oral prophylaxis.");
        r19.Recommendations.AddRange(new[]
        {
            Recommendation(r19.Id, "Sulfamethoxazole/trimethoprim", "sulfonamide", "Dose not specified in source", "Frequency not specified in source", "3 to 4 weeks (for short-term episodes, or long-term prophylaxis as clinically indicated)", "PO", "FirstLine", 1, "For recurrent bacterial cholangitis. Dose/frequency not specified in source (1 DS tab daily is a common clinical practice)."),
            Recommendation(r19.Id, "Ciprofloxacin", "fluoroquinolone", "500 mg", "once daily", "3 to 4 weeks (for short-term episodes, or long-term prophylaxis as clinically indicated)", "PO", "Alternative", 2, "Alternative regimen"),
            Recommendation(r19.Id, "Cephalexin", "cephalosporin", "Dose not specified in source", "once daily", "3 to 4 weeks (for short-term episodes, or long-term prophylaxis as clinically indicated)", "PO", "Alternative", 3, "Alternative long-term oral antibiotic mentioned in source"),
            Recommendation(r19.Id, "Ampicillin", "penicillin", "Dose not specified in source", "once daily", "3 to 4 weeks (for short-term episodes, or long-term prophylaxis as clinically indicated)", "PO", "Alternative", 4, "Alternative long-term oral antibiotic mentioned in source")
        });
        rules.Add(r19);

        var r20 = Rule("Hepatic Conditions", "Spontaneous bacterial peritonitis (SBP)", "NSAP_SBP", "Vulnerable people: Patients with low protein ascites and advanced liver failure (Child-Turcotte-Pugh score > 9 points with serum bilirubin level > 3 mg/dL); Patients with low protein ascites and impaired renal function (serum creatinine level > 1.2 mg/dL, blood urea nitrogen level > 25 mg/dL, or serum sodium level < 130 mEq/L); Patients with chronic ascites who have recovered from a documented episode of spontaneous bacterial peritonitis (secondary prophylaxis).");
        r20.Recommendations.AddRange(new[]
        {
            Recommendation(r20.Id, "Norfloxacin", "fluoroquinolone", "400 mg", "once daily", "until transplantation or liver function improves to a compensated state with resolution of ascites", "PO", "FirstLine", 1, "Primary prophylaxis"),
            Recommendation(r20.Id, "Ciprofloxacin", "fluoroquinolone", "500 mg", "once daily", "until transplantation or liver function improves to a compensated state with resolution of ascites", "PO", "Alternative", 2, "Alternative prophylaxis"),
            Recommendation(r20.Id, "Sulfamethoxazole/trimethoprim", "sulfonamide", "1 DS tab", "once daily", "until transplantation or liver function improves to a compensated state with resolution of ascites", "PO", "Alternative", 3, "Alternative prophylaxis")
        });
        rules.Add(r20);

        var r21 = Rule("Hepatic Conditions", "Variceal bleeding prophylaxis", "NSAP_VARICEAL_BLEEDING", "Vulnerable people: Cirrhotic patients with active gastrointestinal hemorrhage, with or without ascites; Patients in Child-Pugh class B or C, who are at significantly higher risk of infectious complications and death.");
        r21.Recommendations.AddRange(new[]
        {
            Recommendation(r21.Id, "Ceftriaxone", "cephalosporin", "1 g", "once daily (every 24 hours)", "For maximum 7 days consider discontinuing when hemorrhage has resolved and vasoactive drugs discontinued", "IV", "FirstLine", 1, "Discontinue when hemorrhage resolved")
        });
        rules.Add(r21);

        var r22 = Rule("Hepatic Conditions", "Hepatic encephalopathy prophylaxis", "NSAP_HEPATIC_ENCEPHALOPATHY", "Vulnerable people: Patients requiring secondary prevention of hepatic encephalopathy following at least one additional episode of overt HE, as an adjunct to lactulose therapy.");
        r22.Recommendations.AddRange(new[]
        {
            Recommendation(r22.Id, "Rifaximin", "rifamycin", "550 mg", "twice daily (bid)", "Continue therapy for at least 3 months", "PO", "FirstLine", 1, "Adjunct to lactulose"),
            Recommendation(r22.Id, "Rifaximin", "rifamycin", "400 mg", "three times daily (tid)", "Continue therapy for at least 3 months", "PO", "Alternative", 2, "Alternative dosing")
        });
        rules.Add(r22);

        var r23 = Rule("Genitourinary & Dialysis", "Recurrent cystitis prophylaxis", "NSAP_RECURRENT_CYSTITIS", "Vulnerable people: Non-pregnant women with recurrent cystitis (more than 3 infections per year) where hygiene measures and vaginal estrogen are ineffective or inappropriate; Pregnant women after 2 or more separate episodes of acute cystitis or asymptomatic bacteriuria who have risk factors for pyelonephritis (immune compromise, urinary tract anomalies, or diabetes); Note that nitrofurantoin must be avoided close to birth (after 37 weeks) due to risk of neonatal jaundice and hemolytic anemia.");
        r23.Recommendations.AddRange(new[]
        {
            Recommendation(r23.Id, "Nitrofurantoin", "nitrofuran", "100 mg", "once daily at bedtime", "Ranges from 6 to 12 months, with periodic reassessment", "PO", "FirstLine", 1, "Non-pregnant women (avoid late in pregnancy)"),
            Recommendation(r23.Id, "Sulfamethoxazole/trimethoprim", "sulfonamide", "40/200 mg", "once daily or 3 times weekly", "Ranges from 6 to 12 months, with periodic reassessment", "PO", "Alternative", 2, "Non-pregnant women"),
            Recommendation(r23.Id, "Cefalexin", "cephalosporin", "250 mg", "once daily at night", "For the remainder of the pregnancy", "PO", "FirstLine", 3, "Pregnant women"),
            Recommendation(r23.Id, "Nitrofurantoin", "nitrofuran", "50 mg", "once daily at night", "For the remainder of the pregnancy", "PO", "FirstLine", 4, "Pregnant women. Avoid close to birth due to possible neonatal jaundice and haemolytic anaemia.")
        });
        rules.Add(r23);

        var r24 = Rule("Genitourinary & Dialysis", "Peritoneal dialysis (PD) prophylaxis", "NSAP_PERITONEAL_DIALYSIS", "Vulnerable people: Patients undergoing peritoneal dialysis catheter placement (systemic prophylaxis); Patients undergoing exit-site care after catheter insertion and at the end of each dialysis session (topical prophylaxis); Peritoneal dialysis patients receiving prolonged systemic antibiotic therapy for any infection (antifungal prophylaxis to prevent fungal peritonitis).");
        r24.Recommendations.AddRange(new[]
        {
            Recommendation(r24.Id, "Teicoplanin", "glycopeptide", "400 mg", "single dose", "administered 1 hour prior to catheter placement", "IV", "FirstLine", 1, "Systemic prophylaxis"),
            Recommendation(r24.Id, "Cefuroxime", "cephalosporin", "750 mg", "single dose", "administered 1 hour prior to catheter placement", "IV", "Alternative", 2, "If allergic to teicoplanin"),
            Recommendation(r24.Id, "Cefazolin", "cephalosporin", "15-20 mg/kg", "single dose", "administered 1 hour prior to catheter placement", "IV", "Alternative", 3, "If allergic to teicoplanin"),
            Recommendation(r24.Id, "Mupirocin nasal ointment 2%", "topical", "Dose not specified in source", "once daily or alternate day", "after catheter insertion and at the end of each dialysis session", "Topical", "FirstLine", 4, "Apply to exit site daily or alternate day"),
            Recommendation(r24.Id, "Gentamicin cream 0.1%", "topical", "Dose not specified in source", "once daily", "after catheter insertion and at the end of each dialysis session", "Topical", "Alternative", 5, "Use if history of Pseudomonas exit-site infection or allergy to mupirocin"),
            Recommendation(r24.Id, "Bacitracin/gramicidin/polymyxin B ointment", "topical", "Dose not specified in source", "once daily", "after catheter insertion and at the end of each dialysis session", "Topical", "Alternative", 6, "Use if history of Pseudomonas exit-site infection or allergy to mupirocin"),
            Recommendation(r24.Id, "Fluconazole", "antifungal", "200 mg", "every 48 hours", "During antibiotic therapy", "PO", "FirstLine", 7, "Systemic antifungal prophylaxis")
        });
        rules.Add(r24);

        var r25 = Rule("Respiratory Conditions", "COPD / bronchiectasis exacerbation prevention", "NSAP_COPD_BRONCHIECTASIS", "Vulnerable people: Patients with Chronic Obstructive Pulmonary Disease (COPD) experiencing frequent exacerbations (>= 2 per year despite optimal medical management, or > 3 per year with at least 1 hospital admission); Patients with bronchiectasis who experience 3 or more exacerbations per year.");
        r25.Recommendations.AddRange(new[]
        {
            Recommendation(r25.Id, "Azithromycin", "macrolide", "250 mg", "once daily", "Long term antibiotic use >= 3 months", "PO", "FirstLine", 1, "For patients with frequent exacerbations (daily option)"),
            Recommendation(r25.Id, "Azithromycin", "macrolide", "250 mg", "3 times per week", "Long term antibiotic use >= 3 months", "PO", "FirstLine", 2, "For patients with frequent exacerbations (low-dose intermittent option)"),
            Recommendation(r25.Id, "Azithromycin", "macrolide", "500 mg", "3 times per week", "Long term antibiotic use >= 3 months", "PO", "Alternative", 3, "Alternative high-dose intermittent option for long-term prophylaxis")
        });
        rules.Add(r25);

        var r26 = Rule("Respiratory Conditions", "Cystic fibrosis (CF) prophylaxis", "NSAP_CYSTIC_FIBROSIS", "Vulnerable people: Patients with Cystic Fibrosis (CF) who have chronic Pseudomonas aeruginosa infection; Note that the CF Foundation recommends against prophylactic oral antistaphylococcal antibiotics to improve lung function or reduce exacerbations.");
        r26.Recommendations.AddRange(new[]
        {
            Recommendation(r26.Id, "Ciprofloxacin", "fluoroquinolone", "Dose not specified in source", "twice daily (bid)", "until the patient returns to his/her previous condition even if this takes two or three weeks", "PO", "FirstLine", 1, "If chronic P. aeruginosa infection"),
            Recommendation(r26.Id, "Oral antistaphylococcal antibiotics", "antibiotic", "Contraindicated / Recommends against", "N/A", "N/A", "PO", "Not Recommended", 2, "The CF Foundation recommends against the prophylactic use of oral antistaphylococcal antibiotics to improve lung function and quality of life or reduce exacerbations.")
        });
        rules.Add(r26);

        var r27 = Rule("Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)", "Endotracheal intubation", "NSAP_ENDOTRACHEAL_INTUBATION", "Vulnerable people: Critically ill patients undergoing endotracheal intubation; Systemic antimicrobial prophylaxis following intubation of patients with altered consciousness is generally not recommended for healthcare-associated pneumonia prevention; One-time prophylaxis (cefuroxime or ampicillin/sulbactam) in comatose patients at intubation may shorten ICU stay but has no mortality benefit.");
        rules.Add(r27);

        var r28 = Rule("Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)", "Intravascular catheter", "NSAP_INTRAVASCULAR_CATHETER", "Vulnerable people: Patients requiring intravascular catheter insertion; Systemic prophylaxis before or during catheter use is not recommended; Antimicrobial lock solutions may be used only in patients with long-term catheters who have a history of multiple catheter-related bloodstream infections (CRBSI) despite aseptic technique.");
        rules.Add(r28);

        var r29 = Rule("Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)", "Acute pancreatitis", "NSAP_ACUTE_PANCREATITIS", "Vulnerable people: Patients with acute pancreatitis; Antibiotic prophylaxis has no proven benefit in preventing infected pancreatic necrosis.");
        rules.Add(r29);

        var r30 = Rule("Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)", "Chest drain insertion", "NSAP_CHEST_DRAIN", "Vulnerable people: ICU patients requiring chest drain insertion; Prolonged post-insertion prophylaxis does not reduce infectious complications compared to pre-insertion dosing only.");
        rules.Add(r30);

        var r31 = Rule("Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)", "Cerebral intraventricular drains", "NSAP_CEREBRAL_INTRAVENTRICULAR_DRAIN", "Vulnerable people: Patients undergoing insertion of an external ventricular drain; One dose of prophylactic antimicrobial should be administered prior to insertion.");
        r31.Recommendations.AddRange(new[]
        {
            Recommendation(r31.Id, "Cefazolin (clinically standard)", "cephalosporin", "Dose not specified in source", "single dose", "one dose administered prior to insertion", "IV", "FirstLine", 1, "Prior to insertion. Specific antimicrobial choice/dose not specified in source; Cefazolin is a standard clinical choice.")
        });
        rules.Add(r31);

        var r32 = Rule("Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)", "Posttraumatic cerebrospinal fistulae, basilar skull fractures, and facial fractures", "NSAP_POSTTRAUMATIC_CSF_FISTULAE", "Vulnerable people: Patients with posttraumatic cerebrospinal fistulae, basilar skull fractures, or facial fractures; Prophylactic antibiotic administration is not clinically recommended.");
        rules.Add(r32);

        var r33 = Rule("Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)", "Urinary catheter", "NSAP_URINARY_CATHETER", "Vulnerable people: Patients requiring urinary catheterization; Prophylactic antibiotics or antibiotic-coated urinary catheters do not offer clear benefit in reducing catheter-associated urinary tract infections.");
        rules.Add(r33);

        var r34 = Rule("Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)", "Prophylaxis against Multidrug Resistant Microorganisms (MDR)", "NSAP_MDR_PROPHYLAXIS", "Vulnerable people: Critically ill patients in the ICU; Universal antimicrobial prophylaxis targeted specifically against multidrug-resistant microorganisms is not supported by clinical evidence.");
        rules.Add(r34);

        return rules;
    }

    private static Disease CreateConditionDisease(string code, string displayName, IReadOnlyList<string> aliases)
    {
        var disease = new Disease
        {
            Code = code,
            DisplayName = displayName,
            Icd10Code = null,
            Specialty = "Non-Surgical Antimicrobial Prophylaxis",
            Aliases = aliases
                .Prepend("non surgical antimicrobial prophylaxis")
                .Prepend("NSAP")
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
            Content = "Section mapped from the EDA National Guidance for Non-Surgical Antimicrobial Prophylaxis 2023 PDF. Treatment rules have been clinically reviewed and approved for active use."
        };

    private static RuleCondition Condition(Guid ruleId, string field, string op, string? value)
        => new() { ClinicalRuleId = ruleId, Field = field, Operator = op, Value = value };

    private static TherapyRecommendation Recommendation(
        Guid ruleId,
        string drug,
        string drugClass,
        string dose,
        string frequency,
        string duration,
        string route,
        string therapyLine,
        int order,
        string rationale)
        => new()
        {
            ClinicalRuleId = ruleId,
            DrugName = drug,
            DrugClass = drugClass,
            Dose = dose,
            Frequency = frequency,
            Duration = duration,
            Route = route,
            TherapyLine = therapyLine,
            TherapyLineOrder = order,
            TherapyLineRationale = rationale
        };
}
