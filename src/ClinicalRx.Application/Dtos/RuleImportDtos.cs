namespace ClinicalRx.Application.Dtos;

public sealed record ImportRuleEngineRequest(string SourceName, string RuleEngineJson);

public sealed record RuleImportResultDto(
    Guid ImportBatchId,
    int ImportedRulesCount,
    int ImportedDoseAdjustmentsCount,
    int ImportedSafetyRulesCount,
    IReadOnlyList<string> Warnings);

public sealed record AiReviewReportDto(
    Guid GuidelineId,
    int ImportedBatchesCount,
    int DraftRulesCount,
    int ActiveRulesCount,
    int RulesMissingSourceCount,
    int RulesMissingRecommendationCount,
    IReadOnlyList<string> ReviewNotes);

public sealed record RuleEngineDocument(
    string? ProtocolCode,
    string? ProtocolVersion,
    string DiagnosisCode,
    IReadOnlyList<ImportedClinicalRule>? Rules,
    IReadOnlyList<ImportedDoseAdjustment>? DoseAdjustments,
    IReadOnlyList<ImportedSafetyRule>? SafetyRules);

public sealed record ImportedClinicalRule(
    string RuleName,
    string? RuleType,
    IReadOnlyList<ImportedRuleCondition>? Conditions,
    ImportedRecommendation? Recommendation,
    ImportedSource? Source,
    double? AiConfidence,
    string? Status);

public sealed record ImportedRuleCondition(string Field, string Operator, string? Value, string? LogicGroup);

public sealed record ImportedRecommendation(
    string Drug,
    string Dose,
    string Frequency,
    string? Duration,
    string? Route,
    string? DrugClass,
    string? TherapyLine);

public sealed record ImportedSource(string? SectionTitle, string? EvidenceText);

public sealed record ImportedDoseAdjustment(
    string Drug,
    ImportedRenalFunction? RenalFunction,
    string AdjustedDose,
    string Frequency,
    string? SourceSection,
    string? Notes);

public sealed record ImportedRenalFunction(double? CrClMin, double? CrClMax);

public sealed record ImportedSafetyRule(
    string CheckType,
    string Trigger,
    string? AffectedDrugClass,
    string Action,
    string Message,
    string? MessageAr);
