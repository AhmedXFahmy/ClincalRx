using ClinicalRx.Domain.Diseases;
using ClinicalRx.Domain.Guidelines;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Infrastructure.Persistence;

internal static class SeedData
{
    public static List<Disease> CreateDiseases()
    {
        Disease Make(string code, string name, string icd10, params string[] aliases) =>
            new()
            {
                Code = code, DisplayName = name, Icd10Code = icd10, Specialty = "Respiratory",
                Aliases = aliases.Select((a, i) => new DiseaseAlias
                    { Alias = a, AliasType = i == 0 ? "abbreviation" : "synonym", Weight = 10 - i }).ToList()
            };

        var cap  = Make("CAP",             "Community-Acquired Pneumonia",      "J18.9",  "CAP", "community pneumonia", "pneumonia");
        var hap  = Make("HAP",             "Hospital-Acquired Pneumonia",       "J15.9",  "HAP", "nosocomial pneumonia");
        var vap  = Make("VAP",             "Ventilator-Associated Pneumonia",   "J95.851","VAP");
        var copd = Make("COPD_EXAC",       "COPD Exacerbation",                 "J44.1",  "COPD", "AECOPD");
        var tb   = Make("TB_PULM",         "Pulmonary Tuberculosis",            "A15.0",  "TB", "tuberculosis");
        var bron = Make("BRONCHITIS_ACUTE","Acute Bronchitis",                  "J20.9",  "bronchitis", "acute bronchitis");
        var pfiz = Make("PF",              "Pleural Effusion",                  "J90",    "pleural effusion");
        var abs  = Make("LUNG_ABS",        "Lung Abscess",                      "J85.2",  "lung abscess");
        var emp  = Make("EMPYEMA",         "Pleural Empyema",                   "J86.9",  "empyema");
        var ards = Make("ARDS",            "Acute Respiratory Distress Syndrome","J80",   "ARDS");
        var hf   = new Disease { Code = "HF", DisplayName = "Heart Failure", Icd10Code = "I50", Specialty = "Cardiology",
                      Aliases = [new DiseaseAlias { Alias = "HF", AliasType = "abbreviation", Weight = 10 }] };

        foreach (var d in new[] { cap, hap, vap, copd, tb, bron, pfiz, abs, emp, ards })
            d.Aliases.ForEach(a => a.DiseaseId = d.Id);
        hf.Aliases.ForEach(a => a.DiseaseId = hf.Id);

        return
        [
            cap, hap, vap, copd, tb, bron, pfiz, abs, emp, ards, hf,
            .. NonSurgicalAntimicrobialProphylaxisSeedData.CreateDiseases(),
            .. SurgicalProphylaxisSeedData.CreateDiseases()
        ];
    }


    // ── Allergy cross-reactivity table ────────────────────────────────────
    public static List<AllergyCrossReactivity> CreateCrossReactivities() =>
    [
        new AllergyCrossReactivity
        {
            AllergyDrugClass = "penicillin", CrossReactiveDrugClass = "cephalosporin",
            RiskLevel = "Low", Recommendation = "UseWithCaution",
            MechanismNote = "Estimated true cross-reactivity ~1-2%. R1 side-chain similarity matters.",
            DrugsToAvoid = ["Cefadroxil", "Cephalexin"]
        },
        new AllergyCrossReactivity
        {
            AllergyDrugClass = "penicillin", CrossReactiveDrugClass = "carbapenem",
            RiskLevel = "Negligible", Recommendation = "Safe",
            MechanismNote = "Cross-reactivity extremely rare (<1%). Generally safe to use."
        },
        new AllergyCrossReactivity
        {
            AllergyDrugClass = "sulfonamide", CrossReactiveDrugClass = "sulfonamide-antibiotic",
            RiskLevel = "High", Recommendation = "Avoid",
            MechanismNote = "True allergy within the class — avoid all sulfonamide antibiotics."
        },
        new AllergyCrossReactivity
        {
            AllergyDrugClass = "macrolide", CrossReactiveDrugClass = "macrolide",
            RiskLevel = "High", Recommendation = "Avoid",
            MechanismNote = "Class allergy — avoid all macrolides."
        },
    ];

    // ── Factory helpers ───────────────────────────────────────────────────

    private static GuidelineSection Sec(Guid guidelineId, string title, int order) =>
        new() { GuidelineId = guidelineId, Title = title, SortOrder = order };

    private static ClinicalRule Rule(Guid guidelineId, Guid sectionId, string name, string code, int priority, string evidence) =>
        new()
        {
            GuidelineId = guidelineId, GuidelineSectionId = sectionId, RuleName = name,
            DiagnosisCode = code, Priority = priority, IsActive = true,
            Status = RuleStatus.Active, SourceSectionTitle = name, EvidenceText = evidence
        };

    private static RuleCondition Cond(Guid ruleId, string field, string op, string? value) =>
        new() { ClinicalRuleId = ruleId, Field = field, Operator = op, Value = value };

    private static TherapyRecommendation Rec(
        Guid ruleId, string drug, string drugClass, string dose, string freq,
        string? duration, string route, string line, int order, string? rationale) =>
        new()
        {
            ClinicalRuleId = ruleId, DrugName = drug, DrugClass = drugClass, Dose = dose,
            Frequency = freq, Duration = duration, Route = route,
            TherapyLine = line, TherapyLineOrder = order, TherapyLineRationale = rationale
        };

    private static DoseAdjustmentRule Dose(
        Guid guidelineId, string drug,
        double? crClMin, double? crClMax,
        string? childPugh, string adjustedDose, string freq,
        string? hepaticAction, string? hepaticNotes,
        string? section, string? notes) =>
        new()
        {
            GuidelineId = guidelineId, DrugName = drug,
            CrClMin = crClMin, CrClMax = crClMax, ChildPughClass = childPugh,
            AdjustedDose = adjustedDose, Frequency = freq,
            HepaticAction = hepaticAction, HepaticNotes = hepaticNotes,
            SourceSectionTitle = section, Notes = notes
        };

    private static SafetyRule Safety(Guid guidelineId, string checkType, string trigger,
        string affected, string action, string message) =>
        new()
        {
            GuidelineId = guidelineId, CheckType = checkType, Trigger = trigger,
            AffectedDrugClass = affected, Action = action, Message = message
        };
}

internal sealed record SeededProtocol(
    Guideline Guideline,
    IReadOnlyList<ClinicalRule> Rules,
    IReadOnlyList<DoseAdjustmentRule> DoseAdjustments,
    IReadOnlyList<SafetyRule> SafetyRules);
