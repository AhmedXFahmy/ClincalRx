using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Rules;

public sealed class TherapyRecommendation : BaseEntity
{
    public Guid ClinicalRuleId { get; set; }
    public string DrugName { get; set; } = default!;
    public string? DrugClass { get; set; }
    public string Dose { get; set; } = default!;
    public string Frequency { get; set; } = default!;
    public string? Duration { get; set; }
    public string? Route { get; set; }
    public string TherapyLine { get; set; } = "FirstLine";
    public int TherapyLineOrder { get; set; } = 1;
    public string? TherapyLineRationale { get; set; }
    public List<TherapyDoseProfile> DoseProfiles { get; set; } = [];
}
