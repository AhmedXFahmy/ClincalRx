using System.Text.Json;
using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Application.Guidelines;

public sealed class RuleImportService(IClinicalRxRepository repository)
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public async Task<RuleImportResultDto> ImportAsync(
        Guid guidelineId,
        ImportRuleEngineRequest request,
        CancellationToken cancellationToken)
    {
        var guideline = await repository.GetGuidelineAsync(guidelineId, cancellationToken)
            ?? throw new InvalidOperationException("Guideline was not found.");

        var document = JsonSerializer.Deserialize<RuleEngineDocument>(request.RuleEngineJson, JsonOptions)
            ?? throw new InvalidOperationException("Rule Engine JSON could not be parsed.");

        var warnings = Validate(document);

        var rules = (document.Rules ?? [])
            .Select(imported => ToClinicalRule(guidelineId, document.DiagnosisCode, imported))
            .ToArray();

        var doseAdjustments = (document.DoseAdjustments ?? [])
            .Select(imported => new DoseAdjustmentRule
            {
                GuidelineId = guidelineId,
                DrugName = imported.Drug,
                CrClMin = imported.RenalFunction?.CrClMin,
                CrClMax = imported.RenalFunction?.CrClMax,
                AdjustedDose = imported.AdjustedDose,
                Frequency = imported.Frequency,
                SourceSectionTitle = imported.SourceSection,
                Notes = imported.Notes
            })
            .ToArray();

        var safetyRules = (document.SafetyRules ?? [])
            .Select(imported => new SafetyRule
            {
                GuidelineId = guidelineId,
                CheckType = imported.CheckType,
                Trigger = imported.Trigger,
                AffectedDrugClass = imported.AffectedDrugClass,
                Action = imported.Action,
                Message = imported.Message,
                MessageAr = imported.MessageAr
            })
            .ToArray();

        await repository.AddClinicalRulesAsync(guideline.Id, rules, cancellationToken);
        await repository.AddDoseAdjustmentsAsync(guideline.Id, doseAdjustments, cancellationToken);
        await repository.AddSafetyRulesAsync(guideline.Id, safetyRules, cancellationToken);

        var batch = await repository.AddRuleImportBatchAsync(new RuleImportBatch
        {
            GuidelineId = guidelineId,
            SourceName = request.SourceName,
            RawJson = request.RuleEngineJson,
            ImportedRulesCount = rules.Length,
            ValidationSummary = string.Join(Environment.NewLine, warnings)
        }, cancellationToken);

        return new RuleImportResultDto(batch.Id, rules.Length, doseAdjustments.Length, safetyRules.Length, warnings);
    }

    private static List<string> Validate(RuleEngineDocument document)
    {
        var warnings = new List<string>();

        if (string.IsNullOrWhiteSpace(document.DiagnosisCode))
        {
            warnings.Add("DiagnosisCode is missing.");
        }

        foreach (var rule in document.Rules ?? [])
        {
            if (rule.Conditions is null || rule.Conditions.Count == 0)
            {
                warnings.Add($"Rule '{rule.RuleName}' has no conditions.");
            }

            if (rule.Recommendation is null)
            {
                warnings.Add($"Rule '{rule.RuleName}' has no recommendation.");
            }

            if (string.IsNullOrWhiteSpace(rule.Source?.SectionTitle))
            {
                warnings.Add($"Rule '{rule.RuleName}' is not linked to a source section.");
            }
        }

        return warnings;
    }

    private static ClinicalRule ToClinicalRule(Guid guidelineId, string diagnosisCode, ImportedClinicalRule imported)
    {
        var rule = new ClinicalRule
        {
            GuidelineId = guidelineId,
            RuleName = imported.RuleName,
            DiagnosisCode = diagnosisCode,
            RuleType = Enum.TryParse<RuleType>(imported.RuleType, true, out var ruleType) ? ruleType : RuleType.ClinicalSelection,
            Status = RuleStatus.Draft,
            IsActive = false,
            SourceSectionTitle = imported.Source?.SectionTitle,
            EvidenceText = imported.Source?.EvidenceText,
            AiConfidence = imported.AiConfidence
        };

        rule.Conditions = (imported.Conditions ?? [])
            .Select(condition => new RuleCondition
            {
                ClinicalRuleId = rule.Id,
                Field = condition.Field,
                Operator = condition.Operator,
                Value = condition.Value,
                LogicGroup = condition.LogicGroup ?? "default"
            })
            .ToList();

        if (imported.Recommendation is not null)
        {
            rule.Recommendations.Add(new TherapyRecommendation
            {
                ClinicalRuleId = rule.Id,
                DrugName = imported.Recommendation.Drug,
                DrugClass = imported.Recommendation.DrugClass,
                Dose = imported.Recommendation.Dose,
                Frequency = imported.Recommendation.Frequency,
                Duration = imported.Recommendation.Duration,
                Route = imported.Recommendation.Route,
                TherapyLine = imported.Recommendation.TherapyLine ?? "FirstLine"
            });
        }

        return rule;
    }
}
