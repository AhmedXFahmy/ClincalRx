using ClinicalRx.Domain.Cases;

namespace ClinicalRx.Application.Abstractions;

public interface IPatientCaseRepository
{
    Task<IReadOnlyList<PatientCase>> GetCasesAsync(CancellationToken cancellationToken);
    Task<PatientCase?> GetCaseAsync(Guid id, CancellationToken cancellationToken);
    Task<PatientCase> AddCaseAsync(PatientCase patientCase, CancellationToken cancellationToken);
    Task<PatientCase?> AddCultureResultAsync(Guid caseId, CultureResult cultureResult, string? createdBy, CancellationToken cancellationToken);
    Task<PatientCase?> AddTimelineEventAsync(Guid caseId, CaseTimelineEvent timelineEvent, CancellationToken cancellationToken);
}
