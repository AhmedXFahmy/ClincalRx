using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Rules;

/// <summary>
/// Represents a known cross-reactivity relationship between two drug classes.
/// Used to warn the pharmacist when a recommended drug may trigger an allergy
/// the patient already has.
/// </summary>
public sealed class AllergyCrossReactivity : BaseEntity
{
    /// <summary>The drug class the patient is allergic to (e.g. "penicillin").</summary>
    public string AllergyDrugClass { get; set; } = default!;

    /// <summary>The drug class that may cross-react (e.g. "cephalosporin").</summary>
    public string CrossReactiveDrugClass { get; set; } = default!;

    /// <summary>"High" | "Low" | "Negligible"</summary>
    public string RiskLevel { get; set; } = default!;

    /// <summary>"Avoid" | "UseWithCaution" | "Safe"</summary>
    public string Recommendation { get; set; } = default!;

    /// <summary>Optional note about shared R1 side-chains or other mechanism.</summary>
    public string? MechanismNote { get; set; }

    /// <summary>Specific drugs to avoid within the cross-reactive class.</summary>
    public List<string> DrugsToAvoid { get; set; } = [];
}
