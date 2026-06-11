using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Rules;

public sealed class SafetyRule : BaseEntity
{
    public Guid GuidelineId { get; set; }
    public string CheckType { get; set; } = default!;
    public string Trigger { get; set; } = default!;
    public string? AffectedDrugClass { get; set; }
    public string Action { get; set; } = "Warn";
    public string Message { get; set; } = default!;
    public string? MessageAr { get; set; }
}
