using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// DIP abstraction for rule-condition matching.
/// OCP: new operators can be added by swapping the implementation
/// without touching the EvaluationService.
/// </summary>
public interface IRuleMatchingEngine
{
    IReadOnlyList<ClinicalRule> Match(
        IEnumerable<ClinicalRule> rules,
        IReadOnlyDictionary<string, string> factors);
}
