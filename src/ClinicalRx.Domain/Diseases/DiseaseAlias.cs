using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Diseases;

public sealed class DiseaseAlias : BaseEntity
{
    public Guid DiseaseId { get; set; }
    public string Alias { get; set; } = default!;
    public string AliasType { get; set; } = "synonym";
    public int Weight { get; set; } = 1;
}
