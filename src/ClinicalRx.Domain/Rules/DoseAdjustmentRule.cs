using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Rules;

public sealed class DoseAdjustmentRule : BaseEntity
{
    public Guid GuidelineId { get; set; }
    public string DrugName { get; set; } = default!;
    public double? CrClMin { get; set; }
    public double? CrClMax { get; set; }
    public string? ChildPughClass { get; set; }
    public string? HepaticAction { get; set; }   // "noChange" | "reduce" | "monitor" | "avoid"
    public string? HepaticNotes { get; set; }
    public string AdjustedDose { get; set; } = default!;
    public string Frequency { get; set; } = default!;
    public string? SourceSectionTitle { get; set; }
    public string? Notes { get; set; }
}
