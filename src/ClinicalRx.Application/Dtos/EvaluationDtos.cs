namespace ClinicalRx.Application.Dtos;

public sealed record EvaluationRequest(
    string DiagnosisCode,
    Guid? GuidelineId,          // optional: if set, use this specific guideline
    IReadOnlyList<Guid>? GuidelineIds,
    int? Age,
    double? WeightKg,
    string? Gender,
    double? SerumCreatinine,
    double? CrCl,
    bool? Confusion,
    double? BloodUreaNitrogenMgDl,
    int? RespiratoryRate,
    int? SystolicBloodPressure,
    int? DiastolicBloodPressure,
    string? ChildPughClass,
    string PregnancyStatus,
    string AllergyStatus,
    IReadOnlyList<string>? Allergies,
    IReadOnlyList<string>? Comorbidities,
    IReadOnlyList<string>? CurrentMedications,
    string? CareSetting,
    Dictionary<string, string>? SeverityFactors);

public sealed record EvaluationResultDto(
    Guid EvaluationId,
    string DiagnosisCode,
    string DiseaseName,
    Guid GuidelineId,
    string GuidelineName,
    string GuidelineVersion,
    IReadOnlyList<AvailableGuidelineDto> AvailableGuidelines,
    IReadOnlyList<ClinicalScoreDto> ClinicalScores,
    IReadOnlyList<RecommendationResultDto> Recommendations,
    IReadOnlyList<SafetyAlertDto> SafetyAlerts,
    IReadOnlyList<string> FallbackWarnings,
    EvaluationExplanationDto Explanation,
    string? EvidenceText = null);

public sealed record AvailableGuidelineDto(
    Guid Id,
    string Code,
    string Title,
    string Organization,
    string Version,
    bool IsCurrentlySelected);

public sealed record RecommendationResultDto(
    string DrugName,
    string Dose,
    string Frequency,
    string? Duration,
    string? Route,
    string TherapyLine,
    int TherapyLineOrder,
    string? TherapyLineRationale,
    string? OriginalDose,
    string? DoseAdjustmentReason,
    string? HepaticAdjustmentReason,
    IReadOnlyList<TherapyDoseProfileDto> DoseProfiles,
    IReadOnlyList<string> CrossReactivityAlerts,
    SourceGuidelineDto SourceGuideline)
{
    /// <summary>Drug class — populated from TherapyRecommendation.DrugClass.</summary>
    public string? DrugClass { get; init; }
}

public sealed record TherapyDoseProfileDto(
    string AntimicrobialName,
    string AdultDose,
    string PediatricDose,
    string RedosingInterval,
    string PreoperativeDoseTime,
    string PostoperativeRegimen,
    string? SourceTable);

public sealed record SafetyAlertDto(string Severity, string Message);

public sealed record ClinicalScoreDto(
    string Name,
    double Score,
    string RiskLevel,
    string Interpretation,
    IReadOnlyList<string> Components,
    IReadOnlyList<string> MissingInputs);

public sealed record EvaluationExplanationDto(
    IReadOnlyList<string> WhySelected,
    IReadOnlyList<string> RejectedRules,
    IReadOnlyList<string> InfluencingFactors);

public sealed record SourceGuidelineDto(
    Guid GuidelineId,
    string Title,
    string Version,
    Guid? SectionId,
    string? SectionTitle);
