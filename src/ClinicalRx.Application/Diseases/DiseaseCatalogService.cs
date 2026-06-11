using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;

namespace ClinicalRx.Application.Diseases;

public sealed class DiseaseCatalogService(IClinicalRxRepository repository)
{
    public async Task<IReadOnlyList<DiseaseDto>> SearchAsync(string? query, CancellationToken cancellationToken)
    {
        var diseases = await repository.SearchDiseasesAsync(query, cancellationToken);

        return diseases
            .Select(d => new DiseaseDto(
                d.Id,
                d.Code,
                d.DisplayName,
                d.Icd10Code,
                d.Specialty,
                d.IsActive,
                d.Aliases.Select(a => a.Alias).ToArray()))
            .ToArray();
    }
}
