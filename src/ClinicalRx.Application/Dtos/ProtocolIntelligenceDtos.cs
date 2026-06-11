namespace ClinicalRx.Application.Dtos;

public sealed record ProtocolAnalysisRequest(
    string FileName,
    string? ContentType,
    string ContentBase64,
    string? RequestedOutput,
    string? SourceUrl,
    int? MaxSections);

public sealed record ProtocolAnalysisResultDto(
    string FileName,
    string? SourceUrl,
    string Title,
    string? ProtocolCode,
    int? SourceYear,
    int PageCount,
    int WordCount,
    string RequestedOutput,
    IReadOnlyList<ProtocolExtractedSectionDto> Sections,
    IReadOnlyList<string> KeyPoints,
    ProtocolAnswerSheetDto AnswerSheet,
    string ProtocolSummary,
    string DraftRuleEngineJson,
    IReadOnlyList<string> Warnings);

public sealed record ProtocolAuditRequest(
    Guid GuidelineId,
    string FileName,
    string? ContentType,
    string ContentBase64,
    string? SourceUrl);

public sealed record ProtocolAuditResultDto(
    Guid GuidelineId,
    string GuidelineTitle,
    string FileName,
    string? SourceUrl,
    int PageCount,
    int OriginalWordCount,
    int StoredRuleCount,
    int SourceStatementCount,
    int CoveredStatementCount,
    int MissingStatementCount,
    double CoveragePercent,
    string ReviewStatus,
    IReadOnlyList<ProtocolAuditFindingDto> Findings,
    IReadOnlyList<ProtocolRuleAuditDto> RuleAudits,
    IReadOnlyList<string> CriticalMissingPhrases,
    IReadOnlyList<string> Warnings);

public sealed record ProtocolAuditFindingDto(
    string Severity,
    string Title,
    string Detail,
    int? PageNumber,
    string SourceSnippet,
    string StoredSnippet);

public sealed record ProtocolRuleAuditDto(
    Guid RuleId,
    string RuleName,
    string DiagnosisCode,
    string? SourceSectionTitle,
    double SourceMatchPercent,
    string ReviewStatus,
    IReadOnlyList<string> MissingTerms,
    string EvidencePreview);

public sealed record ProtocolExtractedSectionDto(
    string Title,
    int Level,
    int PageStart,
    int PageEnd,
    string ContentPreview,
    IReadOnlyList<string> KeyPoints,
    IReadOnlyList<ProtocolExtractedSectionDto> Children);

public sealed record ProtocolAnswerSheetDto(
    string Title,
    string? ProtocolCode,
    int? SourceYear,
    string Objective,
    string Scope,
    IReadOnlyList<string> KeySections,
    IReadOnlyList<string> ClinicalQuestions,
    IReadOnlyList<ProtocolCandidateRuleDto> CandidateRules,
    IReadOnlyList<string> SafetySignals,
    IReadOnlyList<string> ActionItems);

public sealed record ProtocolCandidateRuleDto(
    string SectionTitle,
    string RuleName,
    string SuggestedDiagnosisCode,
    IReadOnlyList<string> SuggestedConditions,
    IReadOnlyList<string> SuggestedRecommendations,
    string EvidenceText,
    double Confidence);
