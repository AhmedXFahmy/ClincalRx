using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Application.Guidelines;

public sealed class RuleQueryService(IClinicalRxRepository repository)
{
    public async Task<IReadOnlyList<ClinicalRuleDto>> GetForGuidelineAsync(Guid guidelineId, CancellationToken cancellationToken)
    {
        var rules = await repository.GetRulesForGuidelineAsync(guidelineId, cancellationToken);

        return rules
            .Select(rule => new ClinicalRuleDto(
                rule.Id,
                rule.RuleName,
                rule.DiagnosisCode,
                rule.RuleType.ToString(),
                rule.Priority,
                rule.IsActive,
                rule.Status.ToString(),
                rule.SourceSectionTitle,
                rule.AiConfidence,
                rule.Conditions.Select(condition => new RuleConditionDto(
                    condition.Field,
                    condition.Operator,
                    condition.Value,
                    condition.LogicGroup)).ToArray(),
                rule.Recommendations.Select(recommendation => new TherapyRecommendationDto(
                    recommendation.DrugName,
                    recommendation.DrugClass,
                    recommendation.Dose,
                    recommendation.Frequency,
                    recommendation.Duration,
                    recommendation.Route,
                    recommendation.TherapyLine)).ToArray()))
            .ToArray();
    }

    public async Task<AiReviewReportDto?> GetAiReviewReportAsync(Guid guidelineId, CancellationToken cancellationToken)
    {
        var guideline = await repository.GetGuidelineAsync(guidelineId, cancellationToken);
        if (guideline is null)
        {
            return null;
        }

        var rules = await repository.GetRulesForGuidelineAsync(guidelineId, cancellationToken);
        var batches = await repository.GetRuleImportBatchesAsync(guidelineId, cancellationToken);

        var missingSourceCount = rules.Count(rule => string.IsNullOrWhiteSpace(rule.SourceSectionTitle));
        var missingRecommendationCount = rules.Count(rule => rule.Recommendations.Count == 0);
        var notes = new List<string>();

        if (batches.Count == 0)
        {
            notes.Add("No AI or external JSON import batch is recorded for this guideline.");
        }

        if (missingSourceCount > 0)
        {
            notes.Add($"{missingSourceCount} rule(s) need source section linkage before review.");
        }

        if (missingRecommendationCount > 0)
        {
            notes.Add($"{missingRecommendationCount} rule(s) need at least one recommendation.");
        }

        if (rules.Any(rule => rule.Status == RuleStatus.Draft))
        {
            notes.Add("Draft rules must remain inactive until human review and protocol tests pass.");
        }

        if (notes.Count == 0)
        {
            notes.Add("Imported rules have source links and recommendations; proceed with clinical review and test-suite approval.");
        }

        return new AiReviewReportDto(
            guidelineId,
            batches.Count,
            rules.Count(rule => rule.Status == RuleStatus.Draft),
            rules.Count(rule => rule.Status == RuleStatus.Active),
            missingSourceCount,
            missingRecommendationCount,
            notes);
    }
}
