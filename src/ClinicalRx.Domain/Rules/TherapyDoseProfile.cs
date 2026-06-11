namespace ClinicalRx.Domain.Rules;

public sealed class TherapyDoseProfile
{
    public string AntimicrobialName { get; set; } = default!;
    public string AdultDose { get; set; } = string.Empty;
    public string PediatricDose { get; set; } = string.Empty;
    public string RedosingInterval { get; set; } = string.Empty;
    public string PreoperativeDoseTime { get; set; } = string.Empty;
    public string PostoperativeRegimen { get; set; } = string.Empty;
    public string? SourceTable { get; set; }
}
