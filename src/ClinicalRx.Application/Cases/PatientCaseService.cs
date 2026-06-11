using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;
using ClinicalRx.Domain.Cases;

namespace ClinicalRx.Application.Cases;

public sealed class PatientCaseService(IPatientCaseRepository repository)
{
    public async Task<IReadOnlyList<PatientCaseDto>> GetAllAsync(CancellationToken cancellationToken)
    {
        var cases = await repository.GetCasesAsync(cancellationToken);
        return cases.Select(ToDto).ToArray();
    }

    public async Task<PatientCaseDto?> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var patientCase = await repository.GetCaseAsync(id, cancellationToken);
        return patientCase is null ? null : ToDto(patientCase);
    }

    public async Task<PatientCaseDto> CreateAsync(CreatePatientCaseRequest request, CancellationToken cancellationToken)
    {
        var evaluation = request.Evaluation;
        var patientCase = new PatientCase
        {
            CaseNumber = $"CRX-{DateTimeOffset.UtcNow:yyyyMMddHHmmss}",
            PatientLabel = string.IsNullOrWhiteSpace(request.PatientLabel) ? "Clinical case" : request.PatientLabel.Trim(),
            PatientName = string.IsNullOrWhiteSpace(request.PatientName) ? "Unnamed patient" : request.PatientName.Trim(),
            AdmissionDate = request.AdmissionDate,
            DiagnosisCode = evaluation.DiagnosisCode,
            InfectionSite = request.InfectionSite,
            CareSetting = evaluation.CareSetting,
            Age = evaluation.Age,
            WeightKg = evaluation.WeightKg,
            Gender = evaluation.Gender,
            SerumCreatinine = evaluation.SerumCreatinine,
            CrCl = evaluation.CrCl,
            PregnancyStatus = evaluation.PregnancyStatus,
            AllergyStatus = evaluation.AllergyStatus,
            Allergies = evaluation.Allergies?.ToList() ?? [],
            Comorbidities = evaluation.Comorbidities?.ToList() ?? [],
            CurrentMedications = evaluation.CurrentMedications?.ToList() ?? []
        };

        patientCase.AntibioticCourses = (request.AntibioticCourses ?? [])
            .Select(ToDomain)
            .ToList();

        patientCase.Timeline.Add(new CaseTimelineEvent
        {
            EventType = "CaseCreated",
            Title = "Clinical case opened",
            Detail = $"Initial intent: {request.InitialAntibioticIntent ?? "not specified"}",
            CreatedBy = request.CreatedBy
        });

        var saved = await repository.AddCaseAsync(patientCase, cancellationToken);
        return ToDto(saved);
    }

    public async Task<PatientCaseDto?> AddCultureAsync(
        Guid caseId,
        AddCultureResultRequest request,
        CancellationToken cancellationToken)
    {
        var culture = new CultureResult
        {
            Specimen = request.Specimen,
            CollectedAt = request.CollectedAt ?? DateTimeOffset.UtcNow,
            Notes = request.Notes,
            Isolates = request.Isolates.Select(isolate => new CultureIsolate
            {
                Organism = isolate.Organism,
                ResistancePattern = isolate.ResistancePattern,
                Susceptibilities = isolate.Susceptibilities.Select(susceptibility => new SusceptibilityResult
                {
                    DrugName = susceptibility.DrugName,
                    Result = susceptibility.Result,
                    Mic = susceptibility.Mic
                }).ToList()
            }).ToList()
        };

        var updated = await repository.AddCultureResultAsync(caseId, culture, request.CreatedBy, cancellationToken);
        return updated is null ? null : ToDto(updated);
    }

    public async Task<PatientCaseDto?> AddTimelineEventAsync(
        Guid caseId,
        AddCaseTimelineEventRequest request,
        CancellationToken cancellationToken)
    {
        var timelineEvent = new CaseTimelineEvent
        {
            EventType = request.EventType,
            Title = request.Title,
            Detail = request.Detail,
            CreatedBy = request.CreatedBy
        };

        var updated = await repository.AddTimelineEventAsync(caseId, timelineEvent, cancellationToken);
        return updated is null ? null : ToDto(updated);
    }

    private static PatientCaseDto ToDto(PatientCase patientCase)
    {
        return new PatientCaseDto(
            patientCase.Id,
            patientCase.CaseNumber,
            patientCase.PatientLabel,
            patientCase.PatientName,
            patientCase.AdmissionDate,
            patientCase.DiagnosisCode,
            patientCase.InfectionSite,
            patientCase.CareSetting,
            patientCase.Status,
            patientCase.Age,
            patientCase.WeightKg,
            patientCase.Gender,
            patientCase.SerumCreatinine,
            patientCase.CrCl,
            patientCase.PregnancyStatus,
            patientCase.AllergyStatus,
            patientCase.Allergies,
            patientCase.Comorbidities,
            patientCase.CurrentMedications,
            patientCase.AntibioticCourses.Select(ToDto).ToArray(),
            patientCase.CultureResults.Select(ToDto).ToArray(),
            patientCase.Timeline.OrderByDescending(item => item.CreatedAt).Select(ToDto).ToArray(),
            patientCase.CreatedAt,
            patientCase.UpdatedAt);
    }

    private static AntibioticCourse ToDomain(AntibioticCourseDto dto)
    {
        return new AntibioticCourse
        {
            DrugName = dto.DrugName,
            Dose = dto.Dose,
            Frequency = dto.Frequency,
            Route = dto.Route,
            Intent = string.IsNullOrWhiteSpace(dto.Intent) ? "Empirical" : dto.Intent,
            StartedAt = dto.StartedAt ?? DateTimeOffset.UtcNow,
            StoppedAt = dto.StoppedAt,
            Notes = dto.Notes
        };
    }

    private static AntibioticCourseDto ToDto(AntibioticCourse course)
    {
        return new AntibioticCourseDto(
            course.Id,
            course.DrugName,
            course.Dose,
            course.Frequency,
            course.Route,
            course.Intent,
            course.StartedAt,
            course.StoppedAt,
            course.Notes);
    }

    private static CultureResultDto ToDto(CultureResult culture)
    {
        return new CultureResultDto(
            culture.Id,
            culture.Specimen,
            culture.CollectedAt,
            culture.Isolates.Select(isolate => new CultureIsolateDto(
                isolate.Id,
                isolate.Organism,
                isolate.ResistancePattern,
                isolate.Susceptibilities.Select(susceptibility => new SusceptibilityResultDto(
                    susceptibility.Id,
                    susceptibility.DrugName,
                    susceptibility.Result,
                    susceptibility.Mic)).ToArray())).ToArray(),
            culture.Notes);
    }

    private static CaseTimelineEventDto ToDto(CaseTimelineEvent timelineEvent)
    {
        return new CaseTimelineEventDto(
            timelineEvent.Id,
            timelineEvent.EventType,
            timelineEvent.Title,
            timelineEvent.Detail,
            timelineEvent.CreatedBy,
            timelineEvent.CreatedAt);
    }
}
