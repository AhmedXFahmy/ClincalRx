const fs = require('fs');

const rules = [
    // Cardiac
    {
        code: 'NSAP_RHEUMATIC_FEVER', section: 'Cardiac Conditions',
        name: 'Rheumatic fever secondary prophylaxis',
        evidence: 'Secondary prophylaxis is indicated for previous documented rheumatic fever or rheumatic heart disease.',
        vulnerablePeople: '',
        recs: [
            ['Benzathine Penicillin G', 'penicillin', '1.2 million units', 'every 3-4 weeks', '10 years or until age 40', 'IM', 'FirstLine', 1, 'Weight >= 27kg. If no carditis: 5 years.'],
            ['Penicillin V', 'penicillin', '250 mg', 'bid', '10 years or until age 40', 'PO', 'Alternative', 2, 'Alternative regimen'],
            ['Azithromycin', 'macrolide', '250 mg', 'once daily', '10 years or until age 40', 'PO', 'If penicillin allergy', 3, 'Preferred regimen for penicillin allergy (weight >= 27kg)'],
            ['Erythromycin', 'macrolide', '10 mg/kg', 'bid', '10 years or until age 40', 'PO', 'If penicillin allergy', 4, 'Max 250 mg bid']
        ]
    },
    // Cancer
    {
        code: 'NSAP_CHEMO_NEUTROPENIA', section: 'Cancer Related Infections',
        name: 'Chemotherapy Induced Neutropenia Prophylaxis',
        evidence: 'Antibacterial, antifungal and antiviral prophylaxis pathways for selected cancer-related neutropenia risks.',
        recs: [
            ['Levofloxacin', 'fluoroquinolone', '500-750 mg', 'q24h', 'Until recovery of neutropenia', 'PO/IV', 'FirstLine', 1, 'Antibacterial prophylaxis'],
            ['Ciprofloxacin', 'fluoroquinolone', '500-750 mg', 'q12h', 'Until recovery of neutropenia', 'PO', 'Alternative', 2, 'Antibacterial prophylaxis'],
            ['Fluconazole', 'antifungal', '400 mg', 'q24h', 'Until recovery of neutropenia', 'PO/IV', 'FirstLine', 3, 'Antifungal prophylaxis (ALL, auto HCT)'],
            ['Posaconazole', 'antifungal', '200 mg', 'TID', 'Until recovery of neutropenia', 'PO', 'Alternative', 4, 'Antifungal prophylaxis (AML, MDS)'],
            ['Acyclovir', 'antiviral', '400-800 mg', 'bid', 'During active therapy', 'PO', 'FirstLine', 5, 'Antiviral prophylaxis (HSV/VZV)']
        ]
    },
    {
        code: 'NSAP_CMV_HCT', section: 'Cancer Related Infections',
        name: 'Cytomegalovirus (CMV) in HCT',
        evidence: 'CMV surveillance and preemptive antiviral pathway for high-risk HCT patients.',
        recs: [
            ['Ganciclovir', 'antiviral', '5 mg/kg', 'q12h', 'At least 2 weeks', 'IV', 'FirstLine', 1, 'If viremia detected'],
            ['Valganciclovir', 'antiviral', '900 mg', 'bid', 'At least 2 weeks', 'PO', 'Alternative', 2, 'Induction dose']
        ]
    },
    {
        code: 'NSAP_PJP_CANCER', section: 'Cancer Related Infections',
        name: 'PJP in cancer-related immunosuppression',
        evidence: 'PJP prophylaxis for allogeneic HCT, ALL, alemtuzumab, and related risks.',
        recs: [
            ['Sulfamethoxazole/trimethoprim', 'sulfonamide', '1 DS tab', '3 times per week', 'While receiving immunosuppressive therapy', 'PO', 'FirstLine', 1, 'Primary prophylaxis']
        ]
    },
    // SOT
    {
        code: 'NSAP_HSV_VZV_SOT', section: 'Solid Organ Transplant/ Immunosuppressive agents/Immunocompromised patients',
        name: 'HSV/VZV prevention in solid organ transplant',
        evidence: 'HSV/VZV prophylaxis considerations for selected solid organ transplant recipients.',
        recs: [
            ['Acyclovir', 'antiviral', '400-800 mg', 'bid', '1st month post-transplant', 'PO', 'FirstLine', 1, 'If HSV seropositive and not on CMV prophylaxis']
        ]
    },
    {
        code: 'NSAP_ASPERGILLUS_SOT', section: 'Solid Organ Transplant/ Immunosuppressive agents/Immunocompromised patients',
        name: 'Aspergillus prevention in transplant recipients',
        evidence: 'Antifungal prophylaxis considerations during intensified immunosuppression, especially lung transplant.',
        recs: [
            ['Posaconazole', 'antifungal', '200 mg', 'qid', 'During periods of increased risk', 'PO', 'FirstLine', 1, 'Suspension. Then 400mg bid after stabilization'],
            ['Voriconazole', 'antifungal', '200 mg', 'bid', 'During periods of increased risk', 'PO', 'Alternative', 2, 'Lung transplant recipient'],
            ['Caspofungin', 'antifungal', '50 mg', 'daily', 'During periods of increased risk', 'IV', 'Alternative', 3, '70mg loading dose']
        ]
    },
    {
        code: 'NSAP_CANDIDIASIS_SOT', section: 'Solid Organ Transplant/ Immunosuppressive agents/Immunocompromised patients',
        name: 'Candidiasis prevention in SOT',
        evidence: 'Candida prophylaxis for selected liver, pancreas, small-bowel, and multi-visceral transplant risks.',
        recs: [
            ['Fluconazole', 'antifungal', '400 mg', 'q24h', 'Varies by risk factors', 'PO/IV', 'FirstLine', 1, 'Solid organ transplant recipients'],
            ['Anidulafungin', 'antifungal', '100 mg', 'daily', 'Varies by risk factors', 'IV', 'Alternative', 2, '200mg loading dose']
        ]
    },
    {
        code: 'NSAP_PCP_IMMUNOCOMPROMISED', section: 'Solid Organ Transplant/ Immunosuppressive agents/Immunocompromised patients',
        name: 'Pneumocystis pneumonia in immunocompromised patients',
        evidence: 'Primary prophylaxis pathway for HIV/AIDS, prolonged corticosteroids, and solid organ transplant.',
        recs: [
            ['Sulfamethoxazole/trimethoprim', 'sulfonamide', '1 DS tab', 'q24h or 3x/week', 'Until CD4 > 200 for 3 months', 'PO', 'FirstLine', 1, 'HIV/AIDS or prolonged corticosteroids']
        ]
    },
    {
        code: 'NSAP_COCCIDIOIDES', section: 'Solid Organ Transplant/ Immunosuppressive agents/Immunocompromised patients',
        name: 'Coccidioides immitis prophylaxis',
        evidence: 'Prophylaxis considerations for transplant or HIV patients with positive serology.',
        recs: [
            ['Fluconazole', 'antifungal', '400 mg', 'once daily', 'Indefinitely', 'PO', 'FirstLine', 1, 'Positive serology without active infection']
        ]
    },
    {
        code: 'NSAP_CMV_SOT', section: 'Solid Organ Transplant/ Immunosuppressive agents/Immunocompromised patients',
        name: 'CMV in solid organ transplant',
        evidence: 'CMV prophylaxis in high-risk solid organ transplant recipients.',
        recs: [
            ['Valganciclovir', 'antiviral', '900 mg', 'q24h', '3-12 months', 'PO', 'FirstLine', 1, 'Beginning post-engraftment']
        ]
    },
    {
        code: 'NSAP_TOXOPLASMOSIS', section: 'Solid Organ Transplant/ Immunosuppressive agents/Immunocompromised patients',
        name: 'Toxoplasmosis prophylaxis',
        evidence: 'Primary and secondary toxoplasmosis prophylaxis in immunocompromised patients.',
        recs: [
            ['Sulfamethoxazole/trimethoprim', 'sulfonamide', '1 DS tab', 'once daily', 'Until CD4 > 200 for 3 months', 'PO', 'FirstLine', 1, 'Primary prophylaxis'],
            ['Dapsone + Pyrimethamine', 'combination', '50 mg', 'daily', 'Until CD4 > 200 for 3 months', 'PO', 'Alternative', 2, 'Alternative primary prophylaxis'],
            ['Clindamycin + Pyrimethamine', 'combination', '600 mg', 'q8h', 'Until CD4 > 200 for 6 months', 'PO', 'Alternative', 3, 'Secondary prophylaxis']
        ]
    },
    {
        code: 'NSAP_TB_BIOLOGICS', section: 'Solid Organ Transplant/ Immunosuppressive agents/Immunocompromised patients',
        name: 'Tuberculosis before biologics',
        evidence: 'Latent TB screening and treatment before selected biologic therapies.',
        recs: [
            ['Isoniazid', 'antitubercular', 'As per latent TB protocol', 'daily', 'As per latent TB protocol', 'PO', 'FirstLine', 1, 'Treat as latent TB before starting TNF blockers']
        ]
    },
    // Pre Exposure
    {
        code: 'NSAP_PRE_EXPOSURE_INFLUENZA', section: 'Pre Exposure Prophylaxis',
        name: 'Influenza pre-exposure prophylaxis',
        evidence: 'Pre-exposure prophylaxis during widespread outbreaks for very high-risk people.',
        recs: [
            ['Oseltamivir', 'antiviral', '75 mg', 'once daily', 'Duration of influenza activity', 'PO', 'FirstLine', 1, 'For severely immunocompromised patients not protected by vaccination']
        ]
    },
    {
        code: 'NSAP_MALARIA', section: 'Pre Exposure Prophylaxis',
        name: 'Malaria pre-exposure prophylaxis',
        evidence: 'Pre-travel malaria prophylaxis for travel to malarious areas.',
        recs: [
            ['Chloroquine', 'antimalarial', '300 mg base', 'once weekly', 'Until 4 weeks after leaving', 'PO', 'FirstLine', 1, 'Begin 1-2 weeks before travel'],
            ['Doxycycline', 'tetracycline', '100 mg', 'daily', 'Until 4 weeks after leaving', 'PO', 'Alternative', 2, 'Begin 1-2 days before travel. Avoid in pregnancy or children < 8.']
        ]
    },
    // Post Exposure
    {
        code: 'NSAP_POST_EXPOSURE_INFLUENZA', section: 'Post Exposure Prophylaxis',
        name: 'Influenza post-exposure prophylaxis',
        evidence: 'Post-exposure prophylaxis for high-risk people after clear influenza exposure.',
        recs: [
            ['Oseltamivir', 'antiviral', '75 mg', 'once daily', '1-2 weeks', 'PO', 'FirstLine', 1, 'Start within 48 hours of exposure']
        ]
    },
    {
        code: 'NSAP_MENINGITIS', section: 'Post Exposure Prophylaxis',
        name: 'Meningitis exposure prophylaxis',
        evidence: 'Post-exposure prophylaxis for selected close contacts.',
        recs: [
            ['Rifampin', 'rifamycin', '600 mg', 'q24h', '4 days', 'PO', 'FirstLine', 1, 'For Haemophilus influenzae type B exposure'],
            ['Ciprofloxacin', 'fluoroquinolone', '500 mg', 'single dose', 'Once', 'PO', 'Alternative', 2, 'For Neisseria meningitidis exposure'],
            ['Ceftriaxone', 'cephalosporin', '250 mg', 'single dose', 'Once', 'IM', 'Alternative', 3, 'For Neisseria meningitidis exposure']
        ]
    },
    {
        code: 'NSAP_PERTUSSIS', section: 'Post Exposure Prophylaxis',
        name: 'Pertussis exposure prophylaxis',
        evidence: 'Post-exposure prophylaxis for household contacts and high-risk exposure groups.',
        recs: [
            ['Azithromycin', 'macrolide', '500 mg day 1, 250 mg days 2-5', 'daily', '5 days', 'PO', 'FirstLine', 1, 'Preferred macrolide'],
            ['Erythromycin', 'macrolide', '500 mg', 'qid', '14 days', 'PO', 'Alternative', 2, 'Alternative macrolide'],
            ['Sulfamethoxazole/trimethoprim', 'sulfonamide', '1 DS tab', 'bid', '14 days', 'PO', 'Alternative', 3, 'If macrolide intolerant']
        ]
    },
    // Dermatological
    {
        code: 'NSAP_RECURRENT_CELLULITIS', section: 'Dermatological Condition',
        name: 'Recurrent cellulitis prophylaxis',
        evidence: 'Prophylaxis for frequent recurrent erysipelas or cellulitis (2 episodes over 3 years).',
        recs: [
            ['Penicillin V', 'penicillin', '250 mg', 'bid', '6 months', 'PO', 'FirstLine', 1, 'First line prophylaxis'],
            ['Benzathine Penicillin G', 'penicillin', '1.2 million units', 'q4 weeks', '6 months', 'IM', 'Alternative', 2, 'Alternative first line'],
            ['Azithromycin', 'macrolide', '250 mg', 'q24h', '6 months', 'PO', 'If penicillin allergy', 3, 'Penicillin allergy alternative'],
            ['Cephalexin', 'cephalosporin', '250 mg', 'bid', '6 months', 'PO', 'Alternative', 4, 'If penicillin intolerant']
        ]
    },
    {
        code: 'NSAP_NON_INFECTED_BURN', section: 'Dermatological Condition',
        name: 'Non-infected burn prophylaxis',
        evidence: 'Prophylaxis consideration for severely burned patients requiring mechanical ventilation.',
        recs: [
            ['Cefazolin', 'cephalosporin', 'Standard', 'q8h', '1 week', 'IV', 'FirstLine', 1, 'In severely burned patients'],
            ['Ampicillin sulbactam', 'penicillin', 'Standard', 'q6h', '1 week', 'IV', 'Alternative', 2, 'Alternative regimen']
        ]
    },
    // Hepatic
    {
        code: 'NSAP_SCLEROSING_CHOLANGITIS', section: 'Hepatic Conditions',
        name: 'Sclerosing cholangitis prophylaxis',
        evidence: 'Long-term prophylaxis considerations for recurrent bacterial cholangitis.',
        recs: [
            ['Sulfamethoxazole/trimethoprim', 'sulfonamide', '1 DS tab', 'daily', '3 to 4 weeks', 'PO', 'FirstLine', 1, 'For recurrent bacterial cholangitis'],
            ['Ciprofloxacin', 'fluoroquinolone', '500 mg', 'daily', '3 to 4 weeks', 'PO', 'Alternative', 2, 'Alternative regimen']
        ]
    },
    {
        code: 'NSAP_SBP', section: 'Hepatic Conditions',
        name: 'Spontaneous bacterial peritonitis (SBP)',
        evidence: 'Primary or secondary SBP prophylaxis in selected patients with ascites and advanced liver disease.',
        vulnerablePeople: 'A primary prophylaxis of SBP is indicated in patient with: low protein ascites and advanced liver failure (Child-Turcotte-Pugh score >9 points with serum bilirubin level >3 mg/dL) or impaired renal function (serum creatinine level >1.2 mg/dL, blood urea nitrogen level >25 mg/dL, or serum sodium level <130 mEq/L). Secondary prophylaxis in patients with chronic ascites who treated from SBP.',
        recs: [
            ['Norfloxacin', 'fluoroquinolone', '400 mg', 'once daily', 'Until transplant or resolution', 'PO', 'FirstLine', 1, 'Primary prophylaxis'],
            ['Ciprofloxacin', 'fluoroquinolone', '500 mg', 'once daily', 'Until transplant or resolution', 'PO', 'Alternative', 2, 'Alternative prophylaxis'],
            ['Sulfamethoxazole/trimethoprim', 'sulfonamide', '1 DS tab', 'once daily', 'Until transplant or resolution', 'PO', 'Alternative', 3, 'Alternative prophylaxis']
        ]
    },
    {
        code: 'NSAP_VARICEAL_BLEEDING', section: 'Hepatic Conditions',
        name: 'Variceal bleeding prophylaxis',
        evidence: 'Short-course prophylaxis for cirrhotic patients with gastrointestinal hemorrhage.',
        recs: [
            ['Ceftriaxone', 'cephalosporin', '1 g', 'q24h', 'Maximum 7 days', 'IV', 'FirstLine', 1, 'Discontinue when hemorrhage resolved']
        ]
    },
    {
        code: 'NSAP_HEPATIC_ENCEPHALOPATHY', section: 'Hepatic Conditions',
        name: 'Hepatic encephalopathy prophylaxis',
        evidence: 'Secondary prophylaxis adjunct after recurrent overt hepatic encephalopathy.',
        recs: [
            ['Rifaximin', 'rifamycin', '550 mg', 'bid', 'At least 3 months', 'PO', 'FirstLine', 1, 'Adjunct to lactulose'],
            ['Rifaximin', 'rifamycin', '400 mg', 'tid', 'At least 3 months', 'PO', 'Alternative', 2, 'Alternative dosing']
        ]
    },
    // Genitourinary
    {
        code: 'NSAP_RECURRENT_CYSTITIS', section: 'Genitourinary & Dialysis',
        name: 'Recurrent cystitis prophylaxis',
        evidence: 'Recurrent UTI prophylaxis pathways for non-pregnant and pregnant women.',
        recs: [
            ['Nitrofurantoin', 'nitrofuran', '100 mg', 'at bedtime', '6 to 12 months', 'PO', 'FirstLine', 1, 'Non-pregnant women (avoid late in pregnancy)'],
            ['Sulfamethoxazole/trimethoprim', 'sulfonamide', '40/200 mg', 'once daily', '6 to 12 months', 'PO', 'Alternative', 2, 'Non-pregnant women'],
            ['Cefalexin', 'cephalosporin', '250 mg', 'at night', 'Remainder of pregnancy', 'PO', 'FirstLine', 3, 'Pregnant women']
        ]
    },
    {
        code: 'NSAP_PERITONEAL_DIALYSIS', section: 'Genitourinary & Dialysis',
        name: 'Peritoneal dialysis (PD) prophylaxis',
        evidence: 'Systemic, topical, and antifungal prophylaxis considerations around PD catheter care.',
        recs: [
            ['Teicoplanin', 'glycopeptide', '400 mg', 'single dose', '1 hour prior to catheter placement', 'IV', 'FirstLine', 1, 'Systemic prophylaxis'],
            ['Cefuroxime', 'cephalosporin', '750 mg', 'single dose', '1 hour prior to catheter placement', 'IV', 'Alternative', 2, 'If allergic to teicoplanin'],
            ['Mupirocin 2%', 'topical', 'Standard', 'daily', 'Ongoing', 'Topical', 'FirstLine', 3, 'Apply to exit site daily'],
            ['Fluconazole', 'antifungal', '200 mg', 'q48h', 'During antibiotic therapy', 'PO', 'FirstLine', 4, 'Systemic antifungal prophylaxis']
        ]
    },
    // Respiratory
    {
        code: 'NSAP_COPD_BRONCHIECTASIS', section: 'Respiratory Conditions',
        name: 'COPD / bronchiectasis exacerbation prevention',
        evidence: 'Long-term prophylaxis consideration for frequent COPD or bronchiectasis exacerbations.',
        recs: [
            ['Azithromycin', 'macrolide', '250 mg', 'daily or 3x/week', '>= 3 months', 'PO', 'FirstLine', 1, 'For patients with frequent exacerbations']
        ]
    },
    {
        code: 'NSAP_CYSTIC_FIBROSIS', section: 'Respiratory Conditions',
        name: 'Cystic fibrosis (CF) prophylaxis',
        evidence: 'Prophylaxis considerations for selected chronic Pseudomonas aeruginosa infection contexts.',
        recs: [
            ['Ciprofloxacin', 'fluoroquinolone', 'Standard', 'bid', 'Until return to previous condition', 'PO', 'FirstLine', 1, 'If chronic P. aeruginosa infection']
        ]
    },
    // ICU (No recommendations)
    {
        code: 'NSAP_ENDOTRACHEAL_INTUBATION', section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
        name: 'Endotracheal intubation',
        evidence: 'Prophylactic antimicrobial use following endotracheal intubation is not recommended.',
        recs: []
    },
    {
        code: 'NSAP_INTRAVASCULAR_CATHETER', section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
        name: 'Intravascular catheter',
        evidence: 'Systemic antimicrobial prophylaxis is not recommended before insertion.',
        recs: []
    },
    {
        code: 'NSAP_ACUTE_PANCREATITIS', section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
        name: 'Acute pancreatitis',
        evidence: 'Meta-analysis showed no impact of AP on the prevention of infected necrosis.',
        recs: []
    },
    {
        code: 'NSAP_CHEST_DRAIN', section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
        name: 'Chest drain insertion',
        evidence: 'There are no recommendations regarding antibiotic prophylaxis in ICU patients requiring chest drain insertion.',
        recs: []
    },
    {
        code: 'NSAP_CEREBRAL_INTRAVENTRICULAR_DRAIN', section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
        name: 'Cerebral intraventricular drains',
        evidence: 'One dose of antimicrobials should be administered prior to insertion.',
        recs: [
            ['Cefazolin', 'cephalosporin', 'Standard', 'single dose', 'Once', 'IV', 'FirstLine', 1, 'Prior to insertion']
        ]
    }
];

let csharp = `    private static IReadOnlyList<ClinicalRule> CreateRules(Guideline guideline)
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
        var endo = Rule("Cardiac Conditions", "Endocarditis prophylaxis for at-risk cardiac patients undergoing dental procedures", "NSAP_ENDOCARDITIS", "Antibiotic prophylaxis is recommended for vulnerable cardiac patients undergoing dental procedures involving gingival tissue, periapical regions, or oral mucosa perforation.");
        endo.Recommendations.AddRange(new[]
        {
            Recommendation(endo.Id, "Amoxicillin", "penicillin", "2 g", "once", "30-60 minutes before procedure", "PO", "FirstLine", 1, "Vulnerable people: prosthetic cardiac valve or prosthetic material used for cardiac valve repair; previous infective endocarditis; congenital heart disease. Procedure scope: manipulation of gingival tissue, dental periapical regions, or perforation of the oral mucosa."),
            Recommendation(endo.Id, "Cephalexin", "cephalosporin", "2 g", "once", "30-60 minutes before procedure", "PO", "If penicillin allergy", 2, "Penicillin allergy alternative. Avoid cephalosporins in patients with severe immediate penicillin hypersensitivity unless reviewed."),
            Recommendation(endo.Id, "Azithromycin", "macrolide", "500 mg", "once", "30-60 minutes before procedure", "PO", "If penicillin allergy", 3, "Penicillin allergy alternative."),
            Recommendation(endo.Id, "Clarithromycin", "macrolide", "500 mg", "once", "30-60 minutes before procedure", "PO", "If penicillin allergy", 4, "Penicillin allergy alternative."),
            Recommendation(endo.Id, "Cefazolin or Ceftriaxone", "cephalosporin", "1 g", "once", "30-60 minutes before procedure", "IV/IM", "If penicillin allergy", 5, "Parenteral penicillin allergy alternative.")
        });
        rules.Add(endo);
`;

for (let i = 0; i < rules.length; i++) {
    const r = rules[i];
    const varName = "r" + i;
    const finalEvidence = r.vulnerablePeople ? `Vulnerable People: ${r.vulnerablePeople} ${r.evidence}` : r.evidence;
    
    csharp += "\n        var " + varName + " = Rule(\"" + r.section + "\", \"" + r.name + "\", \"" + r.code + "\", \"" + finalEvidence.replace(/"/g, '\\"') + "\");\n";
    if (r.recs && r.recs.length > 0) {
        csharp += "        " + varName + ".Recommendations.AddRange(new[]\n        {\n";
        const recsStr = r.recs.map(rec => {
            return "            Recommendation(" + varName + ".Id, \"" + rec[0] + "\", \"" + rec[1] + "\", \"" + rec[2] + "\", \"" + rec[3] + "\", \"" + rec[4] + "\", \"" + rec[5] + "\", \"" + rec[6] + "\", " + rec[7] + ", \"" + rec[8] + "\")";
        }).join(',\n');
        csharp += recsStr + "\n        });\n";
    }
    csharp += "        rules.Add(" + varName + ");\n";
}

csharp += "\n        return rules;\n    }\n";

fs.writeFileSync('CsharpRules.txt', csharp);
