using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Guidelines;

public sealed class GuidelineAttachment : BaseEntity
{
    public Guid GuidelineId { get; set; }
    public string FileName { get; set; } = default!;
    public string ContentType { get; set; } = "text/plain";
    public string StoragePath { get; set; } = default!;
}
