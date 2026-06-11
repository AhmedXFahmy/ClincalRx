using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Application.Abstractions;

/// <summary>
/// ISP: Handles only rule-import-batch operations.
/// </summary>
public interface IRuleImportRepository
{
    Task<IReadOnlyList<RuleImportBatch>> GetRuleImportBatchesAsync(Guid guidelineId, CancellationToken cancellationToken);
    Task<RuleImportBatch> AddRuleImportBatchAsync(RuleImportBatch batch, CancellationToken cancellationToken);
}
