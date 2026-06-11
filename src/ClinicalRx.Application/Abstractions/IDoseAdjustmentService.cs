using ClinicalRx.Application.Dtos;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// SRP: Responsible only for applying dose adjustments (renal + hepatic)
/// to a raw therapy recommendation.
/// </summary>
public interface IDoseAdjustmentService
{
    Task<RecommendationResultDto> ApplyAsync(
        Guid guidelineId,
        TherapyRecommendation recommendation,
        double? crCl,
        string? childPughClass,
        CancellationToken cancellationToken);
}
