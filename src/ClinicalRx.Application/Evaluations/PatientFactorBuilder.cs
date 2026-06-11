using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;

namespace ClinicalRx.Application.Evaluations;

/// <summary>
/// SRP: Single responsibility — convert EvaluationRequest fields into
/// a flat string dictionary the RuleEngine can evaluate.
/// </summary>
public sealed class PatientFactorBuilder : IPatientFactorBuilder
{
    public Dictionary<string, string> Build(EvaluationRequest request)
    {
        var factors = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["diagnosisCode"]    = request.DiagnosisCode,
            ["pregnancyStatus"]  = request.PregnancyStatus,
            ["allergyStatus"]    = request.AllergyStatus
        };

        AddIfPresent(factors, "age",                request.Age?.ToString());
        AddIfPresent(factors, "gender",             request.Gender);
        AddIfPresent(factors, "careSetting",        request.CareSetting);
        AddIfPresent(factors, "childPughClass",     request.ChildPughClass);
        AddIfPresent(factors, "allergies",          string.Join(',', request.Allergies ?? []));
        AddIfPresent(factors, "comorbidities",      string.Join(',', request.Comorbidities ?? []));
        AddIfPresent(factors, "currentMedications", string.Join(',', request.CurrentMedications ?? []));

        if (request.SeverityFactors is not null)
        {
            foreach (var (key, value) in request.SeverityFactors)
            {
                factors[key] = value;
            }
        }

        return factors;
    }

    private static void AddIfPresent(Dictionary<string, string> factors, string key, string? value)
    {
        if (!string.IsNullOrWhiteSpace(value))
        {
            factors[key] = value;
        }
    }
}
