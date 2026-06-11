namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// Composite repository that satisfies all data contracts.
/// Kept for backward compatibility with existing API controllers and services
/// that were registered against the single interface.
///
/// New services should prefer injecting the specific sub-interfaces
/// (IDiseaseRepository, IGuidelineRepository, IClinicalRuleRepository,
///  IDoseAndSafetyRepository, IRuleImportRepository) for ISP compliance.
/// </summary>
public interface IClinicalRxRepository
    : IDiseaseRepository,
      IGuidelineRepository,
      IClinicalRuleRepository,
      IDoseAndSafetyRepository,
      IRuleImportRepository
{
}
