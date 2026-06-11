using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// ISP: Handles only dose-adjustment and safety-rule storage.
/// </summary>
public interface IDoseAndSafetyRepository
{
    Task AddDoseAdjustmentsAsync(Guid guidelineId, IReadOnlyList<DoseAdjustmentRule> rules, CancellationToken cancellationToken);
    Task<IReadOnlyList<DoseAdjustmentRule>> GetDoseAdjustmentsAsync(Guid guidelineId, string drugName, CancellationToken cancellationToken);
    Task<IReadOnlyList<DoseAdjustmentRule>> GetDoseAdjustmentsForGuidelineAsync(Guid guidelineId, CancellationToken cancellationToken);

    Task AddSafetyRulesAsync(Guid guidelineId, IReadOnlyList<SafetyRule> rules, CancellationToken cancellationToken);
    Task<IReadOnlyList<SafetyRule>> GetSafetyRulesAsync(Guid guidelineId, CancellationToken cancellationToken);

    Task<IReadOnlyList<AllergyCrossReactivity>> GetAllergyCrossReactivitiesAsync(string allergyDrugClass, CancellationToken cancellationToken);
    Task<IReadOnlyList<AllergyCrossReactivity>> GetAllCrossReactivitiesAsync(CancellationToken cancellationToken);
}
