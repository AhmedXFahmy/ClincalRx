using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Cases;

public sealed class PatientCase : BaseEntity
{
    public string CaseNumber { get; set; } = default!;
    public string PatientLabel { get; set; } = default!;
    public string PatientName { get; set; } = default!;
    public DateTimeOffset? AdmissionDate { get; set; }
    public string DiagnosisCode { get; set; } = default!;
    public string? InfectionSite { get; set; }
    public string? CareSetting { get; set; }
    public string Status { get; set; } = "Open";
    public int? Age { get; set; }
    public double? WeightKg { get; set; }
    public string? Gender { get; set; }
    public double? SerumCreatinine { get; set; }
    public double? CrCl { get; set; }
    public string? PregnancyStatus { get; set; }
    public string? AllergyStatus { get; set; }
    public List<string> Allergies { get; set; } = [];
    public List<string> Comorbidities { get; set; } = [];
    public List<string> CurrentMedications { get; set; } = [];
    public List<AntibioticCourse> AntibioticCourses { get; set; } = [];
    public List<CultureResult> CultureResults { get; set; } = [];
    public List<CaseTimelineEvent> Timeline { get; set; } = [];
}

public sealed class AntibioticCourse : BaseEntity
{
    public string DrugName { get; set; } = default!;
    public string? Dose { get; set; }
    public string? Frequency { get; set; }
    public string? Route { get; set; }
    public string Intent { get; set; } = "Empirical";
    public DateTimeOffset StartedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? StoppedAt { get; set; }
    public string? Notes { get; set; }
}

public sealed class CultureResult : BaseEntity
{
    public string Specimen { get; set; } = default!;
    public DateTimeOffset CollectedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<CultureIsolate> Isolates { get; set; } = [];
    public string? Notes { get; set; }
}

public sealed class CultureIsolate : BaseEntity
{
    public string Organism { get; set; } = default!;
    public string? ResistancePattern { get; set; }
    public List<SusceptibilityResult> Susceptibilities { get; set; } = [];
}

public sealed class SusceptibilityResult : BaseEntity
{
    public string DrugName { get; set; } = default!;
    public string Result { get; set; } = default!;
    public string? Mic { get; set; }
}

public sealed class CaseTimelineEvent : BaseEntity
{
    public string EventType { get; set; } = default!;
    public string Title { get; set; } = default!;
    public string? Detail { get; set; }
    public string? CreatedBy { get; set; }
}
