using System.Text.Json;
using System.Text.Json.Serialization;
using ClinicalRx.Application.Abstractions;
using ClinicalRx.Domain.Cases;

namespace ClinicalRx.Infrastructure.Persistence;

public sealed class FilePatientCaseRepository : IPatientCaseRepository
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly string _databasePath;
    private readonly SemaphoreSlim _gate = new(1, 1);
    private PatientCaseDatabase _database;

    public FilePatientCaseRepository()
    {
        var dataDirectory = Path.Combine(Directory.GetCurrentDirectory(), "data");
        Directory.CreateDirectory(dataDirectory);
        _databasePath = Path.Combine(dataDirectory, "clinicalrx-cases.json");
        _database = LoadOrCreate();
    }

    public async Task<IReadOnlyList<PatientCase>> GetCasesAsync(CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.Cases.OrderByDescending(item => item.CreatedAt).ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<PatientCase?> GetCaseAsync(Guid id, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.Cases.FirstOrDefault(item => item.Id == id);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<PatientCase> AddCaseAsync(PatientCase patientCase, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            _database.Cases.Add(patientCase);
            await SaveAsync(cancellationToken);
            return patientCase;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<PatientCase?> AddCultureResultAsync(
        Guid caseId,
        CultureResult cultureResult,
        string? createdBy,
        CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var patientCase = _database.Cases.FirstOrDefault(item => item.Id == caseId);
            if (patientCase is null)
            {
                return null;
            }

            patientCase.CultureResults.Add(cultureResult);
            patientCase.Timeline.Add(new CaseTimelineEvent
            {
                EventType = "CultureAdded",
                Title = $"Culture added: {cultureResult.Specimen}",
                Detail = string.Join(", ", cultureResult.Isolates.Select(isolate => isolate.Organism)),
                CreatedBy = createdBy
            });
            patientCase.UpdatedAt = DateTimeOffset.UtcNow;

            await SaveAsync(cancellationToken);
            return patientCase;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<PatientCase?> AddTimelineEventAsync(
        Guid caseId,
        CaseTimelineEvent timelineEvent,
        CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var patientCase = _database.Cases.FirstOrDefault(item => item.Id == caseId);
            if (patientCase is null)
            {
                return null;
            }

            patientCase.Timeline.Add(timelineEvent);
            patientCase.UpdatedAt = DateTimeOffset.UtcNow;

            await SaveAsync(cancellationToken);
            return patientCase;
        }
        finally
        {
            _gate.Release();
        }
    }

    private PatientCaseDatabase LoadOrCreate()
    {
        if (!File.Exists(_databasePath))
        {
            return new PatientCaseDatabase();
        }

        var json = File.ReadAllText(_databasePath);
        return JsonSerializer.Deserialize<PatientCaseDatabase>(json, JsonOptions) ?? new PatientCaseDatabase();
    }

    private async Task SaveAsync(CancellationToken cancellationToken)
    {
        var tempPath = $"{_databasePath}.tmp";
        var json = JsonSerializer.Serialize(_database, JsonOptions);
        await File.WriteAllTextAsync(tempPath, json, cancellationToken);
        File.Copy(tempPath, _databasePath, overwrite: true);
        File.Delete(tempPath);
    }
}

public sealed class PatientCaseDatabase
{
    public List<PatientCase> Cases { get; set; } = [];
}
