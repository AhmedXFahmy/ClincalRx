using ClinicalRx.Domain.Guidelines;

namespace ClinicalRx.Application.Dtos;

public sealed record CreateGuidelineRequest(
    string Code,
    string Title,
    string? Organization,
    string LocalVersion,
    int? SourceYear,
    string? SourceUrl,
    string? DiseaseCode,
    string? ProtocolType,
    string? HospitalName,
    string? ClinicalCategory,
    IReadOnlyList<CreateGuidelineSectionRequest>? Sections);

public sealed record CreateGuidelineSectionRequest(string Title, string? Content, int SortOrder);

public sealed record CreateGuidelineAttachmentRequest(
    string FileName,
    string? ContentType,
    string ContentBase64);

public sealed record GuidelineDto(
    Guid Id,
    string Code,
    string Title,
    string? Organization,
    string LocalVersion,
    int? SourceYear,
    string? SourceUrl,
    string ProtocolType,
    string? HospitalName,
    string? ClinicalCategory,
    GuidelineStatus Status,
    IReadOnlyList<GuidelineSectionDto> Sections,
    IReadOnlyList<GuidelineAttachmentDto> Attachments);

public sealed record GuidelineSectionDto(Guid Id, string Title, string? Content, int SortOrder);

public sealed record GuidelineAttachmentDto(Guid Id, string FileName, string ContentType, string StoragePath);
