using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;
using ClinicalRx.Domain.Guidelines;

namespace ClinicalRx.Application.Guidelines;

public sealed class GuidelineService(IClinicalRxRepository repository)
{
    public async Task<GuidelineDto> CreateAsync(CreateGuidelineRequest request, CancellationToken cancellationToken)
    {
        var disease = request.DiseaseCode is null
            ? null
            : await repository.GetDiseaseByCodeAsync(request.DiseaseCode, cancellationToken);

        var guideline = new Guideline
        {
            Code = request.Code,
            Title = request.Title,
            Organization = request.Organization,
            LocalVersion = string.IsNullOrWhiteSpace(request.LocalVersion) ? "1.0" : request.LocalVersion,
            SourceYear = request.SourceYear,
            SourceUrl = request.SourceUrl,
            ProtocolType = string.Equals(request.ProtocolType, "CustomProtocol", StringComparison.OrdinalIgnoreCase)
                ? "CustomProtocol"
                : "Guideline",
            HospitalName = string.IsNullOrWhiteSpace(request.HospitalName) ? null : request.HospitalName.Trim(),
            ClinicalCategory = string.IsNullOrWhiteSpace(request.ClinicalCategory) ? null : request.ClinicalCategory.Trim(),
            DiseaseId = disease?.Id,
            Sections = request.Sections?
                .Select(section => new GuidelineSection
                {
                    Title = section.Title,
                    Content = section.Content,
                    SortOrder = section.SortOrder
                })
                .ToList() ?? []
        };

        foreach (var section in guideline.Sections)
        {
            section.GuidelineId = guideline.Id;
        }

        var saved = await repository.AddGuidelineAsync(guideline, cancellationToken);
        return ToDto(saved);
    }

    public async Task<GuidelineDto?> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var guideline = await repository.GetGuidelineAsync(id, cancellationToken);
        return guideline is null ? null : ToDto(guideline);
    }

    public async Task<GuidelineSectionDto?> GetSectionAsync(
        Guid guidelineId,
        Guid sectionId,
        CancellationToken cancellationToken)
    {
        var guideline = await repository.GetGuidelineAsync(guidelineId, cancellationToken);
        var section = guideline?.Sections.FirstOrDefault(item => item.Id == sectionId);
        return section is null
            ? null
            : new GuidelineSectionDto(section.Id, section.Title, section.Content, section.SortOrder);
    }

    public async Task<IReadOnlyList<GuidelineDto>> GetAllAsync(CancellationToken cancellationToken)
    {
        var guidelines = await repository.GetGuidelinesAsync(cancellationToken);
        return guidelines.Select(ToDto).ToArray();
    }

    public async Task<GuidelineWorkflowResultDto?> SetStatusAsync(
        Guid id,
        SetGuidelineStatusRequest request,
        CancellationToken cancellationToken)
    {
        var guideline = await repository.SetGuidelineStatusAsync(id, request.Status, request.UserName, cancellationToken);
        if (guideline is null)
        {
            return null;
        }

        var activatedRules = 0;
        if (request.Status == GuidelineStatus.Active)
        {
            activatedRules = await repository.ActivateRulesForGuidelineAsync(id, cancellationToken);
        }

        return new GuidelineWorkflowResultDto(
            guideline.Id,
            guideline.Code,
            guideline.Title,
            guideline.LocalVersion,
            guideline.Status,
            activatedRules);
    }

    public async Task<GuidelineAttachmentDto?> AddAttachmentAsync(
        Guid guidelineId,
        CreateGuidelineAttachmentRequest request,
        CancellationToken cancellationToken)
    {
        var guideline = await repository.GetGuidelineAsync(guidelineId, cancellationToken);
        if (guideline is null)
        {
            return null;
        }

        var fileName = Path.GetFileName(request.FileName);
        if (string.IsNullOrWhiteSpace(fileName))
        {
            throw new InvalidOperationException("Attachment file name is required.");
        }

        byte[] bytes;
        try
        {
            bytes = Convert.FromBase64String(request.ContentBase64);
        }
        catch (FormatException ex)
        {
            throw new InvalidOperationException("Attachment content must be valid base64.", ex);
        }

        var storageDirectory = Path.Combine(Directory.GetCurrentDirectory(), "data", "guideline-attachments", guidelineId.ToString("N"));
        Directory.CreateDirectory(storageDirectory);

        var storageFileName = $"{Guid.NewGuid():N}-{fileName}";
        var storagePath = Path.Combine(storageDirectory, storageFileName);
        await File.WriteAllBytesAsync(storagePath, bytes, cancellationToken);

        var attachment = new GuidelineAttachment
        {
            GuidelineId = guidelineId,
            FileName = fileName,
            ContentType = string.IsNullOrWhiteSpace(request.ContentType) ? "application/octet-stream" : request.ContentType,
            StoragePath = storagePath
        };

        var saved = await repository.AddGuidelineAttachmentAsync(guidelineId, attachment, cancellationToken);
        return saved is null ? null : new GuidelineAttachmentDto(saved.Id, saved.FileName, saved.ContentType, saved.StoragePath);
    }

    private static GuidelineDto ToDto(Guideline guideline)
    {
        return new GuidelineDto(
            guideline.Id,
            guideline.Code,
            guideline.Title,
            guideline.Organization,
            guideline.LocalVersion,
            guideline.SourceYear,
            guideline.SourceUrl,
            string.IsNullOrWhiteSpace(guideline.ProtocolType) ? "Guideline" : guideline.ProtocolType,
            guideline.HospitalName,
            guideline.ClinicalCategory,
            guideline.Status,
            guideline.Sections
                .OrderBy(section => section.SortOrder)
                .Select(section => new GuidelineSectionDto(section.Id, section.Title, section.Content, section.SortOrder))
                .ToArray(),
            guideline.Attachments
                .OrderBy(attachment => attachment.FileName)
                .Select(attachment => new GuidelineAttachmentDto(
                    attachment.Id,
                    attachment.FileName,
                    attachment.ContentType,
                    attachment.StoragePath))
                .ToArray());
    }
}
