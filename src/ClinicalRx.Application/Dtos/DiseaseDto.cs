namespace ClinicalRx.Application.Dtos;

public sealed record DiseaseDto(
    Guid Id,
    string Code,
    string DisplayName,
    string? Icd10Code,
    string Specialty,
    bool IsActive,
    IReadOnlyList<string> Aliases);
