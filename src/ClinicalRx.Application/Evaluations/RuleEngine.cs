using ClinicalRx.Application.Abstractions;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Application.Evaluations;

/// <summary>
/// OCP + DIP: Implements IRuleMatchingEngine so EvaluationService never
/// depends on the concrete class. New operators (e.g. "regex") can be added here
/// without touching the orchestrator.
/// </summary>
public sealed class RuleEngine : IRuleMatchingEngine
{
    public IReadOnlyList<ClinicalRule> Match(
        IEnumerable<ClinicalRule> rules,
        IReadOnlyDictionary<string, string> factors)
    {
        return rules
            .Where(rule => rule.IsActive && rule.Status == RuleStatus.Active)
            .Where(rule => rule.Conditions.Count == 0 || rule.Conditions.All(c => EvaluateCondition(c, factors)))
            .OrderByDescending(rule => rule.IsOverride)
            .ThenBy(rule => rule.Priority)
            .ToArray();
    }

    private static bool EvaluateCondition(RuleCondition condition, IReadOnlyDictionary<string, string> factors)
    {
        factors.TryGetValue(condition.Field, out var actual);
        var expected = condition.Value ?? string.Empty;

        return condition.Operator.ToLowerInvariant() switch
        {
            "eq"          => string.Equals(actual, expected, StringComparison.OrdinalIgnoreCase),
            "neq"         => !string.Equals(actual, expected, StringComparison.OrdinalIgnoreCase),
            "contains"    => (actual ?? string.Empty).Contains(expected, StringComparison.OrdinalIgnoreCase),
            "not_contains"=> !(actual ?? string.Empty).Contains(expected, StringComparison.OrdinalIgnoreCase),
            "is_empty"    => string.IsNullOrWhiteSpace(actual),
            "is_true"     => string.Equals(actual, "true", StringComparison.OrdinalIgnoreCase),
            "is_false"    => string.Equals(actual, "false", StringComparison.OrdinalIgnoreCase),
            "gt"          => CompareNumber(actual, expected, (a, b) => a > b),
            "gte"         => CompareNumber(actual, expected, (a, b) => a >= b),
            "lt"          => CompareNumber(actual, expected, (a, b) => a < b),
            "lte"         => CompareNumber(actual, expected, (a, b) => a <= b),
            "between"     => Between(actual, expected),
            _             => false
        };
    }

    private static bool CompareNumber(string? actual, string expected, Func<double, double, bool> compare)
        => double.TryParse(actual, out var a) &&
           double.TryParse(expected, out var b) &&
           compare(a, b);

    private static bool Between(string? actual, string expected)
    {
        var parts = expected.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        return parts.Length == 2 &&
               double.TryParse(actual, out var v) &&
               double.TryParse(parts[0], out var min) &&
               double.TryParse(parts[1], out var max) &&
               v >= min && v <= max;
    }
}
