using ClinicalRx.Domain.Diseases;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// ISP: Handles only disease look-up operations.
/// </summary>
public interface IDiseaseRepository
{
    Task<IReadOnlyList<Disease>> SearchDiseasesAsync(string? query, CancellationToken cancellationToken);
    Task<Disease?> GetDiseaseByCodeAsync(string code, CancellationToken cancellationToken);
    Task<IReadOnlyList<Disease>> GetDiseasesAsync(CancellationToken cancellationToken);
}
