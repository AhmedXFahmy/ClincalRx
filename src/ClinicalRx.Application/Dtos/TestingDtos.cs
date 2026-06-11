namespace ClinicalRx.Application.Dtos;

public sealed record TestSuiteResultDto(
    DateTimeOffset RunAt,
    int Total,
    int Passed,
    IReadOnlyList<TestScenarioResultDto> Results);

public sealed record TestScenarioResultDto(string Name, bool Passed, string Message);
