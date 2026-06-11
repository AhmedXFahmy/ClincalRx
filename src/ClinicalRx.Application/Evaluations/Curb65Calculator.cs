using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;

namespace ClinicalRx.Application.Evaluations;

/// <summary>
/// OCP: Implements IClinicalScoreCalculator.
/// AppliesTo returns true only for CAP — no more if-code-equals-CAP in EvaluationService.
/// Adding a new scoring system (PSI, qSOFA) is a new class, not a modification here.
/// </summary>
public sealed class Curb65Calculator : IClinicalScoreCalculator
{
    public string ScoreName => "CURB-65";

    public bool AppliesTo(string diagnosisCode)
        => string.Equals(diagnosisCode, "CAP", StringComparison.OrdinalIgnoreCase);

    public ClinicalScoreDto Calculate(EvaluationRequest request, double? crCl)
    {
        var score = 0;
        var components = new List<string>();
        var missing = new List<string>();

        AddBooleanCriterion("Confusion",          request.Confusion,               "new confusion present");
        AddThresholdCriterion("BUN",              request.BloodUreaNitrogenMgDl,  v => v > 19,  "BUN > 19 mg/dL");
        AddThresholdCriterion("Respiratory rate", request.RespiratoryRate,         v => v >= 30, "RR >= 30/min");

        if (request.SystolicBloodPressure is null && request.DiastolicBloodPressure is null)
        {
            missing.Add("Blood pressure");
        }
        else if ((request.SystolicBloodPressure is not null && request.SystolicBloodPressure < 90) ||
                 (request.DiastolicBloodPressure is not null && request.DiastolicBloodPressure <= 60))
        {
            score++;
            components.Add("Low blood pressure");
        }

        AddThresholdCriterion("Age", request.Age, v => v >= 65, "Age >= 65");

        var riskLevel = score switch
        {
            <= 1 => "Low",
            2    => "Moderate",
            _    => "High"
        };

        var interpretation = score switch
        {
            <= 1 => "Low severity — outpatient care may be appropriate if clinical judgment agrees.",
            2    => "Moderate severity — consider inpatient assessment or close supervision.",
            _    => "High severity — urgent inpatient assessment and possible ICU-level care should be considered."
        };

        return new ClinicalScoreDto("CURB-65", score, riskLevel, interpretation, components, missing);

        void AddBooleanCriterion(string label, bool? value, string component)
        {
            if (value is null) { missing.Add(label); return; }
            if (value.Value) { score++; components.Add(component); }
        }

        void AddThresholdCriterion<T>(string label, T? value, Func<T, bool> isPositive, string component)
            where T : struct
        {
            if (value is null) { missing.Add(label); return; }
            if (isPositive(value.Value)) { score++; components.Add(component); }
        }
    }
}
