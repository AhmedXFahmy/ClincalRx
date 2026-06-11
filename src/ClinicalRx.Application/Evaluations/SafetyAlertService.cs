using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;

namespace ClinicalRx.Application.Evaluations;

/// <summary>
/// SRP: Checks safety rules stored in the guideline and allergy cross-reactivity data.
/// Also receives the final recommendations so it can flag drugs that cross-react
/// with a known patient allergy.
/// </summary>
public sealed class SafetyAlertService(IDoseAndSafetyRepository repository) : ISafetyAlertService
{
    public async Task<IReadOnlyList<SafetyAlertDto>> BuildAlertsAsync(
        Guid guidelineId,
        IReadOnlyDictionary<string, string> factors,
        IReadOnlyList<RecommendationResultDto> recommendations,
        CancellationToken cancellationToken)
    {
        var alerts = new List<SafetyAlertDto>();
        var safeFactors = factors ?? new Dictionary<string, string>();

        await AddGuidelineSafetyAlertsAsync(guidelineId, safeFactors, alerts, cancellationToken);
        await AddCrossReactivityAlertsAsync(safeFactors, recommendations, alerts, cancellationToken);

        return alerts;
    }

    private async Task AddGuidelineSafetyAlertsAsync(
        Guid guidelineId,
        IReadOnlyDictionary<string, string> factors,
        List<SafetyAlertDto> alerts,
        CancellationToken cancellationToken)
    {
        var safetyRules = await repository.GetSafetyRulesAsync(guidelineId, cancellationToken);

        foreach (var rule in safetyRules)
        {
            var parts = rule.Trigger.Split('=', 2, StringSplitOptions.TrimEntries);
            if (parts.Length != 2) continue;

            var factorKey   = parts[0];
            var triggerValue = parts[1];

            if (!factors.TryGetValue(factorKey, out var actualValue) || actualValue == null)
                continue;

            // Special handling for pregnancyStatus: the trigger uses the generic
            // value "pregnant", which should match ANY trimester or lactating.
            bool matched = factorKey.Equals("pregnancyStatus", StringComparison.OrdinalIgnoreCase)
                ? IsPregnantOrLactating(actualValue, triggerValue)
                : actualValue.Equals(triggerValue, StringComparison.OrdinalIgnoreCase);

            if (matched)
                alerts.Add(new SafetyAlertDto(rule.Action, EnrichPregnancyMessage(rule.Message, actualValue)));
        }

        // Extra granular trimester/lactating alerts
        AddPregnancySpecificAlerts(factors, alerts);
    }

    /// <summary>
    /// Returns true when the stored pregnancyStatus represents being pregnant or
    /// lactating, regardless of whether the rule trigger says "pregnant" or the
    /// full value like "firstTrimester".
    /// </summary>
    private static bool IsPregnantOrLactating(string actualValue, string triggerValue)
    {
        // Exact match always wins
        if (actualValue.Equals(triggerValue, StringComparison.OrdinalIgnoreCase))
            return true;

        // If the rule says "pregnant", it should fire for any active pregnancy / lactating state
        if (triggerValue.Equals("pregnant", StringComparison.OrdinalIgnoreCase))
        {
            return actualValue.Equals("firstTrimester",  StringComparison.OrdinalIgnoreCase)
                || actualValue.Equals("secondTrimester", StringComparison.OrdinalIgnoreCase)
                || actualValue.Equals("thirdTrimester",  StringComparison.OrdinalIgnoreCase)
                || actualValue.Equals("lactating",       StringComparison.OrdinalIgnoreCase);
        }

        return false;
    }

    /// <summary>Appends the specific trimester to the alert message for clarity.</summary>
    private static string EnrichPregnancyMessage(string baseMessage, string pregnancyStatus)
    {
        var label = pregnancyStatus switch
        {
            var s when s.Equals("firstTrimester",  StringComparison.OrdinalIgnoreCase) => " (1st Trimester)",
            var s when s.Equals("secondTrimester", StringComparison.OrdinalIgnoreCase) => " (2nd Trimester)",
            var s when s.Equals("thirdTrimester",  StringComparison.OrdinalIgnoreCase) => " (3rd Trimester)",
            var s when s.Equals("lactating",       StringComparison.OrdinalIgnoreCase) => " (Lactating)",
            _ => string.Empty
        };

        return label == string.Empty ? baseMessage : baseMessage.TrimEnd('.', ' ') + label + ".";
    }

    /// <summary>
    /// Adds safety alerts that are specific to the pregnancy trimester.
    /// These are not stored as seeded rules — they are always applied.
    /// </summary>
    private static void AddPregnancySpecificAlerts(
        IReadOnlyDictionary<string, string> factors,
        List<SafetyAlertDto> alerts)
    {
        if (!factors.TryGetValue("pregnancyStatus", out var ps) || ps == null) return;

        if (ps.Equals("firstTrimester", StringComparison.OrdinalIgnoreCase))
        {
            alerts.Add(new SafetyAlertDto("Warning",
                "⚠️ 1st Trimester: Organogenesis phase — highest teratogenic risk. " +
                "Avoid fluoroquinolones, tetracyclines, trimethoprim. Prefer beta-lactams."));
        }
        else if (ps.Equals("secondTrimester", StringComparison.OrdinalIgnoreCase))
        {
            alerts.Add(new SafetyAlertDto("Info",
                "ℹ️ 2nd Trimester: Relatively safer for most antibiotics. " +
                "Tetracyclines still contraindicated. Beta-lactams and macrolides preferred."));
        }
        else if (ps.Equals("thirdTrimester", StringComparison.OrdinalIgnoreCase))
        {
            alerts.Add(new SafetyAlertDto("Warning",
                "⚠️ 3rd Trimester: Avoid nitrofurantoin at term (hemolytic anemia risk). " +
                "Avoid sulfonamides near delivery. Beta-lactams preferred."));
        }
        else if (ps.Equals("lactating", StringComparison.OrdinalIgnoreCase))
        {
            alerts.Add(new SafetyAlertDto("Info",
                "ℹ️ Lactating: Most penicillins and cephalosporins are compatible with breastfeeding. " +
                "Avoid tetracyclines and chloramphenicol. Check LactMed for specific drugs."));
        }
    }

    private async Task AddCrossReactivityAlertsAsync(
        IReadOnlyDictionary<string, string> factors,
        IReadOnlyList<RecommendationResultDto> recommendations,
        List<SafetyAlertDto> alerts,
        CancellationToken cancellationToken)
    {
        if (!factors.TryGetValue("allergies", out var allergiesValue) ||
            string.IsNullOrWhiteSpace(allergiesValue))
        {
            return;
        }

        var patientAllergies = allergiesValue
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        foreach (var allergy in patientAllergies)
        {
            var crossReactivities = await repository.GetAllergyCrossReactivitiesAsync(allergy, cancellationToken);

            foreach (var cr in crossReactivities)
            {
                // Check if any recommendation's drug class cross-reacts
                foreach (var rec in recommendations)
                {
                    var recClass = rec.DrugClass ?? string.Empty;
                    if (!string.Equals(recClass, cr.CrossReactiveDrugClass, StringComparison.OrdinalIgnoreCase))
                        continue;

                    var severity = cr.RiskLevel switch
                    {
                        "High"       => "Danger",
                        "Low"        => "Warning",
                        _            => "Info"
                    };

                    var message = cr.Recommendation switch
                    {
                        "Avoid" =>
                            $"⚠️ Cross-reactivity ALERT: Patient is allergic to {allergy}. " +
                            $"{rec.DrugName} ({recClass}) has HIGH cross-reactivity risk. AVOID.",
                        "UseWithCaution" =>
                            $"Cross-reactivity notice: Patient is allergic to {allergy}. " +
                            $"{rec.DrugName} ({recClass}) — use with caution. {cr.MechanismNote}",
                        _ =>
                            $"Cross-reactivity info: {rec.DrugName} is considered safe despite {allergy} allergy."
                    };

                    alerts.Add(new SafetyAlertDto(severity, message));
                }
            }
        }
    }
}
