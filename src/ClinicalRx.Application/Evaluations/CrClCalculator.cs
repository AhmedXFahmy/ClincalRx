using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;

namespace ClinicalRx.Application.Evaluations;

/// <summary>
/// Calculates Creatinine Clearance via Cockcroft-Gault.
/// Implements IClinicalScoreCalculator so it participates in the
/// open/closed strategy pattern — applies to ALL diagnoses.
/// </summary>
public sealed class CrClCalculator : IClinicalScoreCalculator
{
    public string ScoreName => "CrCl";

    /// <summary>CrCl is relevant for every diagnosis.</summary>
    public bool AppliesTo(string diagnosisCode) => true;

    public ClinicalScoreDto Calculate(EvaluationRequest request, double? crCl)
    {
        var computed = crCl ?? Compute(request.Age, request.WeightKg, request.Gender, request.SerumCreatinine);

        if (computed is null)
        {
            return new ClinicalScoreDto(
                "CrCl", 0, "Unknown",
                "CrCl could not be calculated — age, weight, or serum creatinine missing.",
                [], ["Age", "Weight", "Serum creatinine"]);
        }

        var riskLevel = computed.Value switch
        {
            >= 60 => "Preserved",
            >= 30 => "Moderate impairment",
            >= 15 => "Severe impairment",
            _     => "Kidney failure range"
        };

        return new ClinicalScoreDto(
            "CrCl", computed.Value, riskLevel,
            "Estimated creatinine clearance (Cockcroft-Gault) for renal dose adjustment.",
            [$"CrCl = {computed:0.0} mL/min"], []);
    }

    /// <summary>Raw calculation — also callable directly for factor injection.</summary>
    public double? Compute(int? age, double? weightKg, string? gender, double? serumCreatinine)
    {
        if (age is null || weightKg is null || serumCreatinine is null || serumCreatinine <= 0)
            return null;

        var crCl = ((140 - age.Value) * weightKg.Value) / (72 * serumCreatinine.Value);

        if (string.Equals(gender, "female", StringComparison.OrdinalIgnoreCase))
            crCl *= 0.85;

        return Math.Round(crCl, 1);
    }
}
