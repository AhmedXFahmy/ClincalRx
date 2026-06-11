using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Rules;

public sealed class RuleCondition : BaseEntity
{
    public Guid ClinicalRuleId { get; set; }
    public string Field { get; set; } = default!;
    public string Operator { get; set; } = "eq";
    public string? Value { get; set; }
    public string LogicGroup { get; set; } = "default";
}
