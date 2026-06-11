using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Diseases;

public sealed class Disease : BaseEntity
{
    public string Code { get; set; } = default!;
    public string DisplayName { get; set; } = default!;
    public string? Icd10Code { get; set; }
    public string Specialty { get; set; } = default!;
    public bool IsActive { get; set; } = true;
    public List<DiseaseAlias> Aliases { get; set; } = [];
}
