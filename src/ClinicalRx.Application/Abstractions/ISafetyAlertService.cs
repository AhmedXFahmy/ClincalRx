using ClinicalRx.Application.Dtos;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// SRP: Responsible only for checking safety rules and allergy cross-reactivity.
/// </summary>
public interface ISafetyAlertService
{
    Task<IReadOnlyList<SafetyAlertDto>> BuildAlertsAsync(
        Guid guidelineId,
        IReadOnlyDictionary<string, string> factors,
        IReadOnlyList<RecommendationResultDto> recommendations,
        CancellationToken cancellationToken);
}
