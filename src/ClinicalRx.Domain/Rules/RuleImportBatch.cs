using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Rules;

public sealed class RuleImportBatch : BaseEntity
{
    public Guid GuidelineId { get; set; }
    public string SourceName { get; set; } = "manual";
    public string RawJson { get; set; } = default!;
    public int ImportedRulesCount { get; set; }
    public ImportStatus Status { get; set; } = ImportStatus.PendingReview;
    public string? ValidationSummary { get; set; }
}
