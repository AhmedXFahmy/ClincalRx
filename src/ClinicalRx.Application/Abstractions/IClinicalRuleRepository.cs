using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// ISP: Handles only clinical rule operations.
/// </summary>
public interface IClinicalRuleRepository
{
    Task AddClinicalRulesAsync(Guid guidelineId, IReadOnlyList<ClinicalRule> rules, CancellationToken cancellationToken);
    Task<IReadOnlyList<ClinicalRule>> GetActiveClinicalRulesAsync(string diagnosisCode, CancellationToken cancellationToken);
    Task<IReadOnlyList<ClinicalRule>> GetActiveClinicalRulesForGuidelineAsync(string diagnosisCode, Guid guidelineId, CancellationToken cancellationToken);
    Task<IReadOnlyList<ClinicalRule>> GetRulesForGuidelineAsync(Guid guidelineId, CancellationToken cancellationToken);
    Task<int> ActivateRulesForGuidelineAsync(Guid guidelineId, CancellationToken cancellationToken);
}
