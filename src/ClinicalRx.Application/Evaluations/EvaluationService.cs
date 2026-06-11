using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;

namespace ClinicalRx.Application.Evaluations;

/// <summary>
/// SRP: Pure orchestrator — coordinates all the focused services.
/// No calculation, no safety checking, no dose adjustment logic lives here.
///
/// DIP: Every dependency is an interface (no concrete classes).
/// </summary>
public sealed class EvaluationService(
    IDiseaseRepository diseaseRepository,
    IGuidelineRepository guidelineRepository,
    IClinicalRuleRepository ruleRepository,
    IRuleMatchingEngine ruleEngine,
    IEnumerable<IClinicalScoreCalculator> scoreCalculators,
    IDoseAdjustmentService doseAdjustmentService,
    ISafetyAlertService safetyAlertService,
    IPatientFactorBuilder factorBuilder,
    CrClCalculator crClCalculator)   // kept concrete only for raw double needed in factors
{
    public async Task<EvaluationResultDto> EvaluateAsync(EvaluationRequest request, CancellationToken cancellationToken)
    {
        // ── 1. Resolve disease ────────────────────────────────────────────
        var disease = await diseaseRepository.GetDiseaseByCodeAsync(request.DiagnosisCode, cancellationToken)
            ?? throw new InvalidOperationException($"Diagnosis '{request.DiagnosisCode}' not found.");

        // ── 2. Resolve guideline (specific or default) ───────────────────
        var allGuidelines = await guidelineRepository.GetActiveGuidelinesForDiagnosisAsync(request.DiagnosisCode, cancellationToken);

        if (allGuidelines.Count == 0)
        {
            throw new InvalidOperationException($"No active guideline found for '{request.DiagnosisCode}'.");
        }

        var requestedGuidelineIds = request.GuidelineIds?
            .Where(id => id != Guid.Empty)
            .Distinct()
            .ToHashSet();

        if (requestedGuidelineIds is { Count: > 1 })
        {
            throw new InvalidOperationException("Evaluation must use exactly one selected protocol. Multiple guideline IDs are not allowed.");
        }

        var requestedGuidelineId = request.GuidelineId;
        if (requestedGuidelineIds is { Count: 1 })
        {
            requestedGuidelineId = requestedGuidelineIds.Single();
        }

        if (requestedGuidelineId == Guid.Empty)
        {
            requestedGuidelineId = null;
        }

        IReadOnlyList<Domain.Guidelines.Guideline> targetGuidelines = requestedGuidelineId.HasValue
            ? allGuidelines.Where(g => g.Id == requestedGuidelineId.Value).ToArray()
            : allGuidelines.Take(1).ToArray();

        if (requestedGuidelineId.HasValue && targetGuidelines.Count == 0)
        {
            throw new InvalidOperationException("Selected guideline was not found or inactive for this diagnosis.");
        }

        var guidelineById = targetGuidelines.ToDictionary(g => g.Id);
        var selectedGuideline = targetGuidelines[0];
        var resultGuidelineId = selectedGuideline.Id;
        var resultGuidelineName = selectedGuideline.Title;
        var resultGuidelineVersion = selectedGuideline.LocalVersion;

        var availableGuidelines = allGuidelines
            .Select(g => new AvailableGuidelineDto(
                g.Id, g.Code, g.Title, g.Organization ?? string.Empty, g.LocalVersion,
                IsCurrentlySelected: g.Id == resultGuidelineId))
            .ToArray();

        // ── 3. Build patient factors ──────────────────────────────────────
        var factors = factorBuilder.Build(request);

        // ── 4. Compute CrCl (raw double for factor + score calculator) ───
        var crCl = request.CrCl ?? crClCalculator.Compute(request.Age, request.WeightKg, request.Gender, request.SerumCreatinine);
        if (crCl is not null)
        {
            factors["crCl"] = crCl.Value.ToString("0.0");
        }

        // ── 5. Run all applicable score calculators ───────────────────────
        var clinicalScores = scoreCalculators
            .Where(c => c.AppliesTo(request.DiagnosisCode))
            .Select(c => c.Calculate(request, crCl))
            .ToList();

        // Inject CURB-65 severity into factors so rules can reference it
        var curb65 = clinicalScores.FirstOrDefault(s => s.Name == "CURB-65");
        if (curb65 is not null)
        {
            factors["curb65"]   = curb65.Score.ToString("0");
            factors["severity"] = curb65.RiskLevel;
        }

        // ── 6. Match rules ────────────────────────────────────────────────
        var rules = new List<Domain.Rules.ClinicalRule>();
        foreach (var guideline in targetGuidelines)
        {
            var guidelineRules = await ruleRepository.GetActiveClinicalRulesForGuidelineAsync(
                request.DiagnosisCode, guideline.Id, cancellationToken);

            rules.AddRange(guidelineRules);
        }

        var warnings     = BuildFallbackWarnings(request);
        var matchedRules = ruleEngine.Match(rules, factors);

        if (matchedRules.Count == 0)
        {
            return BuildNoMatchResult(
                request,
                disease,
                resultGuidelineId,
                resultGuidelineName,
                resultGuidelineVersion,
                availableGuidelines,
                clinicalScores,
                rules,
                factors,
                warnings);
        }

        // ── 7. Build recommendations for ALL matched rules (all therapy lines) ──
        var recommendations = new List<RecommendationResultDto>();

        foreach (var matchedRule in matchedRules)
        {
            if (!guidelineById.TryGetValue(matchedRule.GuidelineId, out var sourceGuideline))
            {
                continue;
            }

            foreach (var rec in matchedRule.Recommendations)
            {
                var adjusted = await doseAdjustmentService.ApplyAsync(
                    matchedRule.GuidelineId, rec, crCl, request.ChildPughClass, cancellationToken);

                recommendations.Add(adjusted with
                {
                    DrugClass = rec.DrugClass,
                    SourceGuideline = new SourceGuidelineDto(
                        sourceGuideline.Id, sourceGuideline.Title, sourceGuideline.LocalVersion,
                        matchedRule.GuidelineSectionId, matchedRule.SourceSectionTitle)
                });
            }
        }

        // Sort recommendations: FirstLine → SecondLine → Alternative → rest
        recommendations = recommendations
            .OrderBy(r => r.TherapyLineOrder)
            .ThenBy(r => r.TherapyLine)
            .ToList();

        // ── 8. Safety alerts ──────────────────────────────────────────────
        var safetyAlerts = new List<SafetyAlertDto>();
        foreach (var guideline in targetGuidelines)
        {
            var guidelineRecommendations = recommendations
                .Where(r => r.SourceGuideline.GuidelineId == guideline.Id)
                .ToArray();

            var guidelineAlerts = await safetyAlertService.BuildAlertsAsync(
                guideline.Id, factors, guidelineRecommendations, cancellationToken);

            safetyAlerts.AddRange(guidelineAlerts);
        }

        // ── 9. Compose result ─────────────────────────────────────────────
        safetyAlerts = safetyAlerts
            .GroupBy(alert => $"{alert.Severity}|{alert.Message}")
            .Select(group => group.First())
            .ToList();

        var primaryRule = matchedRules.First();
        guidelineById.TryGetValue(primaryRule.GuidelineId, out var primaryGuideline);
        return new EvaluationResultDto(
            Guid.NewGuid(),
            request.DiagnosisCode,
            disease.DisplayName,
            resultGuidelineId,
            resultGuidelineName,
            resultGuidelineVersion,
            availableGuidelines,
            clinicalScores,
            recommendations,
            safetyAlerts,
            warnings,
            new EvaluationExplanationDto(
                [$"Matched {matchedRules.Count} rule(s) from selected guideline. Primary: {primaryRule.RuleName}",
                 $"Primary guideline: {primaryGuideline?.Title ?? "not specified"}",
                 $"Protocol section: {primaryRule.SourceSectionTitle ?? "not specified"}"],
                rules.Where(r => !matchedRules.Any(m => m.Id == r.Id))
                     .Select(r => $"{r.RuleName}: conditions not met")
                     .ToArray(),
                factors.Keys.Order(StringComparer.OrdinalIgnoreCase).ToArray()),
            primaryRule.EvidenceText);
    }

    // ── Helpers ───────────────────────────────────────────────────────────

    private static EvaluationResultDto BuildNoMatchResult(
        EvaluationRequest request,
        Domain.Diseases.Disease disease,
        Guid guidelineId,
        string guidelineName,
        string guidelineVersion,
        AvailableGuidelineDto[] availableGuidelines,
        IReadOnlyList<ClinicalScoreDto> clinicalScores,
        IReadOnlyList<Domain.Rules.ClinicalRule> rules,
        IReadOnlyDictionary<string, string> factors,
        IReadOnlyList<string> warnings)
    {
        return new EvaluationResultDto(
            Guid.NewGuid(),
            request.DiagnosisCode,
            disease.DisplayName,
            guidelineId,
            guidelineName,
            guidelineVersion,
            availableGuidelines,
            clinicalScores,
            [],
            [new SafetyAlertDto("Warning", "No active rule matched the supplied patient factors.")],
            warnings,
            new EvaluationExplanationDto(
                [],
                rules.Select(r => $"{r.RuleName}: conditions not met").ToArray(),
                factors.Keys.ToArray()),
            null);
    }

    private static List<string> BuildFallbackWarnings(EvaluationRequest request)
    {
        var warnings = new List<string>();

        if (request.CrCl is null && request.SerumCreatinine is null)
            warnings.Add("CrCl and serum creatinine were not supplied; renal dose adjustment may be incomplete.");

        if (string.Equals(request.PregnancyStatus, "unknown", StringComparison.OrdinalIgnoreCase))
            warnings.Add("Pregnancy status is unknown; verify before accepting therapy.");

        if (string.Equals(request.AllergyStatus, "unknown", StringComparison.OrdinalIgnoreCase))
            warnings.Add("Allergy status is unknown; verify before accepting therapy.");

        return warnings;
    }
}
