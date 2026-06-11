using ClinicalRx.Application.Dtos;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// SRP + OCP: Each scoring system (CURB-65, CrCl, PSI, qSOFA …) implements this interface.
/// EvaluationService receives all registered calculators via DI and calls each one
/// that reports AppliesTo(diagnosisCode) == true — without ever needing modification.
/// </summary>
public interface IClinicalScoreCalculator
{
    /// <summary>Human-readable name shown in the UI (e.g. "CURB-65", "CrCl").</summary>
    string ScoreName { get; }

    /// <summary>
    /// Return true if this calculator should run for the given diagnosis.
    /// Return false to skip silently.
    /// </summary>
    bool AppliesTo(string diagnosisCode);

    /// <summary>Compute and return the score result.</summary>
    ClinicalScoreDto Calculate(EvaluationRequest request, double? crCl);
}
