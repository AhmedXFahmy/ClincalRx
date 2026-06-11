using ClinicalRx.Domain.Guidelines;

namespace ClinicalRx.Application.Dtos;

public sealed record SetGuidelineStatusRequest(GuidelineStatus Status, string? UserName);

public sealed record GuidelineWorkflowResultDto(
    Guid Id,
    string Code,
    string Title,
    string LocalVersion,
    GuidelineStatus Status,
    int ActivatedRulesCount);

public sealed record ClinicalRuleDto(
    Guid Id,
    string RuleName,
    string DiagnosisCode,
    string RuleType,
    int Priority,
    bool IsActive,
    string Status,
    string? SourceSectionTitle,
    double? AiConfidence,
    IReadOnlyList<RuleConditionDto> Conditions,
    IReadOnlyList<TherapyRecommendationDto> Recommendations);

public sealed record RuleConditionDto(string Field, string Operator, string? Value, string LogicGroup);

public sealed record TherapyRecommendationDto(
    string DrugName,
    string? DrugClass,
    string Dose,
    string Frequency,
    string? Duration,
    string? Route,
    string TherapyLine);
