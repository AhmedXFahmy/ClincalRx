namespace ClinicalRx.Application.Dtos;

public sealed record CreatePatientCaseRequest(
    string PatientLabel,
    string PatientName,
    DateTimeOffset? AdmissionDate,
    EvaluationRequest Evaluation,
    string? InfectionSite,
    string? InitialAntibioticIntent,
    IReadOnlyList<AntibioticCourseDto>? AntibioticCourses,
    string? CreatedBy);

public sealed record PatientCaseDto(
    Guid Id,
    string CaseNumber,
    string PatientLabel,
    string PatientName,
    DateTimeOffset? AdmissionDate,
    string DiagnosisCode,
    string? InfectionSite,
    string? CareSetting,
    string Status,
    int? Age,
    double? WeightKg,
    string? Gender,
    double? SerumCreatinine,
    double? CrCl,
    string? PregnancyStatus,
    string? AllergyStatus,
    IReadOnlyList<string> Allergies,
    IReadOnlyList<string> Comorbidities,
    IReadOnlyList<string> CurrentMedications,
    IReadOnlyList<AntibioticCourseDto> AntibioticCourses,
    IReadOnlyList<CultureResultDto> CultureResults,
    IReadOnlyList<CaseTimelineEventDto> Timeline,
    DateTimeOffset CreatedAt,
    DateTimeOffset? UpdatedAt);

public sealed record AntibioticCourseDto(
    Guid? Id,
    string DrugName,
    string? Dose,
    string? Frequency,
    string? Route,
    string Intent,
    DateTimeOffset? StartedAt,
    DateTimeOffset? StoppedAt,
    string? Notes);

public sealed record AddCultureResultRequest(
    string Specimen,
    DateTimeOffset? CollectedAt,
    IReadOnlyList<CultureIsolateDto> Isolates,
    string? Notes,
    string? CreatedBy);

public sealed record CultureResultDto(
    Guid? Id,
    string Specimen,
    DateTimeOffset? CollectedAt,
    IReadOnlyList<CultureIsolateDto> Isolates,
    string? Notes);

public sealed record CultureIsolateDto(
    Guid? Id,
    string Organism,
    string? ResistancePattern,
    IReadOnlyList<SusceptibilityResultDto> Susceptibilities);

public sealed record SusceptibilityResultDto(
    Guid? Id,
    string DrugName,
    string Result,
    string? Mic);

public sealed record AddCaseTimelineEventRequest(
    string EventType,
    string Title,
    string? Detail,
    string? CreatedBy);

public sealed record CaseTimelineEventDto(
    Guid? Id,
    string EventType,
    string Title,
    string? Detail,
    string? CreatedBy,
    DateTimeOffset CreatedAt);
