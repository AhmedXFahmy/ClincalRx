using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Application.Evaluations;

/// <summary>
/// SRP: Applies renal (CrCl) and hepatic (Child-Pugh) dose adjustments.
/// Extracted from EvaluationService so each concern lives in its own class.
/// </summary>
public sealed class DoseAdjustmentService(IDoseAndSafetyRepository repository) : IDoseAdjustmentService
{
    public async Task<RecommendationResultDto> ApplyAsync(
        Guid guidelineId,
        TherapyRecommendation recommendation,
        double? crCl,
        string? childPughClass,
        CancellationToken cancellationToken)
    {
        var result = new RecommendationResultDto(
            recommendation.DrugName,
            recommendation.Dose,
            recommendation.Frequency,
            recommendation.Duration,
            recommendation.Route,
            recommendation.TherapyLine,
            recommendation.TherapyLineOrder,
            recommendation.TherapyLineRationale,
            null,  // OriginalDose
            null,  // DoseAdjustmentReason
            null,  // HepaticAdjustmentReason
            recommendation.DoseProfiles.Select(profile => new TherapyDoseProfileDto(
                profile.AntimicrobialName,
                profile.AdultDose,
                profile.PediatricDose,
                profile.RedosingInterval,
                profile.PreoperativeDoseTime,
                profile.PostoperativeRegimen,
                profile.SourceTable)).ToArray(),
            [],    // CrossReactivityAlerts
            new SourceGuidelineDto(Guid.Empty, string.Empty, string.Empty, null, null));

        var allRules = await repository.GetDoseAdjustmentsAsync(guidelineId, recommendation.DrugName, cancellationToken);

        result = ApplyRenalAdjustment(result, allRules, crCl, recommendation);
        result = ApplyHepaticAdjustment(result, allRules, childPughClass, recommendation);

        return result;
    }

    private static RecommendationResultDto ApplyRenalAdjustment(
        RecommendationResultDto result,
        IReadOnlyList<DoseAdjustmentRule> allRules,
        double? crCl,
        TherapyRecommendation recommendation)
    {
        if (crCl is null) return result;

        var renalRule = allRules.FirstOrDefault(r =>
            r.ChildPughClass is null &&  // renal rules have no Child-Pugh
            (r.CrClMin is null || crCl >= r.CrClMin) &&
            (r.CrClMax is null || crCl <= r.CrClMax));

        if (renalRule is null) return result;

        return result with
        {
            Dose              = renalRule.AdjustedDose,
            Frequency         = renalRule.Frequency,
            OriginalDose      = $"{recommendation.Dose} {recommendation.Frequency}",
            DoseAdjustmentReason = $"Renal dose adjustment: CrCl = {crCl:0.0} mL/min. {renalRule.Notes}"
        };
    }

    private static RecommendationResultDto ApplyHepaticAdjustment(
        RecommendationResultDto result,
        IReadOnlyList<DoseAdjustmentRule> allRules,
        string? childPughClass,
        TherapyRecommendation recommendation)
    {
        if (string.IsNullOrWhiteSpace(childPughClass)) return result;

        var hepaticRule = allRules.FirstOrDefault(r =>
            !string.IsNullOrWhiteSpace(r.ChildPughClass) &&
            string.Equals(r.ChildPughClass, childPughClass, StringComparison.OrdinalIgnoreCase));

        if (hepaticRule is null) return result;

        // "avoid" overrides the dose entirely
        if (string.Equals(hepaticRule.HepaticAction, "avoid", StringComparison.OrdinalIgnoreCase))
        {
            return result with
            {
                HepaticAdjustmentReason = $"AVOID in Child-Pugh {childPughClass}: {hepaticRule.HepaticNotes}"
            };
        }

        return result with
        {
            Dose               = hepaticRule.AdjustedDose,
            Frequency          = hepaticRule.Frequency,
            OriginalDose       = result.OriginalDose ?? $"{recommendation.Dose} {recommendation.Frequency}",
            HepaticAdjustmentReason = $"Hepatic dose adjustment (Child-Pugh {childPughClass}): {hepaticRule.HepaticNotes}"
        };
    }
}
