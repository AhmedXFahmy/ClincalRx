using ClinicalRx.Domain.Guidelines;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// ISP: Handles only guideline operations.
/// Supports multi-guideline selection per diagnosis (for the Guideline Selector UI feature).
/// </summary>
public interface IGuidelineRepository
{
    Task<IReadOnlyList<Guideline>> GetGuidelinesAsync(CancellationToken cancellationToken);
    Task<Guideline> AddGuidelineAsync(Guideline guideline, CancellationToken cancellationToken);
    Task<Guideline?> GetGuidelineAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Returns the single default active guideline for a diagnosis (legacy support).</summary>
    Task<Guideline?> GetActiveGuidelineForDiagnosisAsync(string diagnosisCode, CancellationToken cancellationToken);

    /// <summary>Returns ALL active guidelines for a diagnosis so the UI can offer a selector.</summary>
    Task<IReadOnlyList<Guideline>> GetActiveGuidelinesForDiagnosisAsync(string diagnosisCode, CancellationToken cancellationToken);

    Task<Guideline?> SetGuidelineStatusAsync(Guid id, GuidelineStatus status, string? userName, CancellationToken cancellationToken);
    Task<GuidelineAttachment?> AddGuidelineAttachmentAsync(Guid guidelineId, GuidelineAttachment attachment, CancellationToken cancellationToken);
}
