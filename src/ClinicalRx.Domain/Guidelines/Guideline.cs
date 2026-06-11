using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Guidelines;

public sealed class Guideline : BaseEntity
{
    public string Code { get; set; } = default!;
    public string Title { get; set; } = default!;
    public string? Organization { get; set; }
    public string LocalVersion { get; set; } = "1.0";
    public int? SourceYear { get; set; }
    public string? SourceUrl { get; set; }
    public string ProtocolType { get; set; } = "Guideline";
    public string? HospitalName { get; set; }
    public string? ClinicalCategory { get; set; }
    public GuidelineStatus Status { get; set; } = GuidelineStatus.Draft;
    public Guid? DiseaseId { get; set; }
    public DateTimeOffset? ApprovedAt { get; set; }
    public string? ApprovedBy { get; set; }
    public List<GuidelineSection> Sections { get; set; } = [];
    public List<GuidelineAttachment> Attachments { get; set; } = [];
}
