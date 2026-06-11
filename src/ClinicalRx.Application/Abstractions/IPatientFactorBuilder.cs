using ClinicalRx.Application.Dtos;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// SRP: Responsible only for building the patient factor dictionary from an evaluation request.
/// This allows the factor-building logic to be tested and changed independently
/// of the evaluation orchestration.
/// </summary>
public interface IPatientFactorBuilder
{
    Dictionary<string, string> Build(EvaluationRequest request);
}
