using ClinicalRx.Application.Dtos;
using ClinicalRx.Application.Evaluations;

namespace ClinicalRx.Application.Testing;

public sealed class TestingService(EvaluationService evaluationService)
{
    public async Task<TestSuiteResultDto> RunSmokeSuiteAsync(CancellationToken cancellationToken)
    {
        var scenarios = new[]
        {
            new TestScenarioDto("CAP outpatient with penicillin allergy should recommend levofloxacin", new EvaluationRequest(
                "CAP",
                null,   // GuidelineId — null = use default active guideline
                null,   // GuidelineIds
                70,
                82,
                "female",
                1.4,
                25,
                false,
                18,
                22,
                120,
                70,
                "none",
                "notPregnant",
                "hasAllergies",
                ["penicillin"],
                ["copd"],
                ["warfarin"],
                "outpatient",
                []), "Levofloxacin"),
            new TestScenarioDto("CAP outpatient without allergy should recommend amoxicillin", new EvaluationRequest(
                "CAP",
                null,   // GuidelineId
                null,   // GuidelineIds
                45,
                78,
                "male",
                0.9,
                90,
                false,
                12,
                18,
                125,
                75,
                "none",
                "notPregnant",
                "knownNone",
                [],
                [],
                [],
                "outpatient",
                []), "Amoxicillin")
        };

        var results = new List<TestScenarioResultDto>();

        foreach (var scenario in scenarios)
        {
            try
            {
                var result = await evaluationService.EvaluateAsync(scenario.Request, cancellationToken);
                var matched = result.Recommendations.Any(r =>
                    string.Equals(r.DrugName, scenario.ExpectedDrugName, StringComparison.OrdinalIgnoreCase));

                results.Add(new TestScenarioResultDto(
                    scenario.Name,
                    matched,
                    matched ? "Passed" : $"Expected {scenario.ExpectedDrugName}, got {string.Join(", ", result.Recommendations.Select(r => r.DrugName))}"));
            }
            catch (Exception ex)
            {
                results.Add(new TestScenarioResultDto(scenario.Name, false, ex.Message));
            }
        }

        return new TestSuiteResultDto(
            DateTimeOffset.UtcNow,
            results.Count,
            results.Count(r => r.Passed),
            results);
    }

    private sealed record TestScenarioDto(string Name, EvaluationRequest Request, string ExpectedDrugName);
}
