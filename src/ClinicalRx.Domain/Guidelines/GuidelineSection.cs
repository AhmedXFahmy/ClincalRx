using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Guidelines;

public sealed class GuidelineSection : BaseEntity
{
    public Guid GuidelineId { get; set; }
    public string Title { get; set; } = default!;
    public string? Content { get; set; }
    public int SortOrder { get; set; }
}
