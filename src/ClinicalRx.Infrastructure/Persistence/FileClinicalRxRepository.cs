using System.Text.Json;
using System.Text.Json.Serialization;
using ClinicalRx.Application.Abstractions;
using ClinicalRx.Domain.Diseases;
using ClinicalRx.Domain.Guidelines;
using ClinicalRx.Domain.Rules;

namespace ClinicalRx.Infrastructure.Persistence;

/// <summary>
/// Single concrete repository that implements the composite IClinicalRxRepository
/// (which extends all five focused sub-interfaces: ISP-compliant).
/// </summary>
public sealed class FileClinicalRxRepository : IClinicalRxRepository
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly string _databasePath;
    private readonly SemaphoreSlim _gate = new(1, 1);
    private ClinicalRxDatabase _database;

    public FileClinicalRxRepository()
    {
        var dataDirectory = Path.Combine(Directory.GetCurrentDirectory(), "data");
        Directory.CreateDirectory(dataDirectory);
        _databasePath = Path.Combine(dataDirectory, "clinicalrx-db.json");
        _database = LoadOrCreate();
    }

    public async Task<IReadOnlyList<Disease>> SearchDiseasesAsync(string? query, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            if (string.IsNullOrWhiteSpace(query))
            {
                return _database.Diseases.Where(d => d.IsActive).ToArray();
            }

            var normalized = Normalize(query);
            return _database.Diseases
                .Where(d => d.IsActive)
                .Select(d => new { Disease = d, Score = ScoreDisease(d, normalized) })
                .Where(item => item.Score > 0)
                .OrderByDescending(item => item.Score)
                .Select(item => item.Disease)
                .ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<Disease?> GetDiseaseByCodeAsync(string code, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return FindDiseaseByCode(code);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<Disease>> GetDiseasesAsync(CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.Diseases.ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<Guideline>> GetGuidelinesAsync(CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.Guidelines.OrderByDescending(g => g.CreatedAt).ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<Guideline> AddGuidelineAsync(Guideline guideline, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            _database.Guidelines.Add(guideline);
            await SaveAsync(cancellationToken);
            return guideline;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<Guideline?> GetGuidelineAsync(Guid id, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.Guidelines.FirstOrDefault(g => g.Id == id);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<Guideline?> GetActiveGuidelineForDiagnosisAsync(string diagnosisCode, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var disease = FindDiseaseByCode(diagnosisCode);
            if (disease is null) return null;

            var ruleGuidelineIds = _database.ClinicalRules
                .Where(r => string.Equals(r.DiagnosisCode, disease.Code, StringComparison.OrdinalIgnoreCase))
                .Where(r => r.IsActive && r.Status == RuleStatus.Active)
                .Select(r => r.GuidelineId)
                .ToHashSet();

            var diseaseIdsToMatch = new HashSet<Guid> { disease.Id };
            if (disease.Code.StartsWith("NSAP_", StringComparison.OrdinalIgnoreCase))
            {
                var umbrella = _database.Diseases.FirstOrDefault(d => d.Code == "NSAP");
                if (umbrella is not null) diseaseIdsToMatch.Add(umbrella.Id);
            }

            return _database.Guidelines
                .Where(g => g.Status == GuidelineStatus.Active)
                .Where(g => diseaseIdsToMatch.Contains(g.DiseaseId ?? Guid.Empty) || ruleGuidelineIds.Contains(g.Id))
                .OrderByDescending(g => g.CreatedAt)
                .FirstOrDefault();
        }
        finally
        {
            _gate.Release();
        }
    }

    /// <summary>Returns ALL active guidelines for a diagnosis (for the multi-guideline selector UI).</summary>
    public async Task<IReadOnlyList<Guideline>> GetActiveGuidelinesForDiagnosisAsync(string diagnosisCode, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var disease = FindDiseaseByCode(diagnosisCode);
            if (disease is null) return [];

            var ruleGuidelineIds = _database.ClinicalRules
                .Where(r => string.Equals(r.DiagnosisCode, disease.Code, StringComparison.OrdinalIgnoreCase))
                .Where(r => r.IsActive && r.Status == RuleStatus.Active)
                .Select(r => r.GuidelineId)
                .ToHashSet();

            var diseaseIdsToMatch = new HashSet<Guid> { disease.Id };
            if (disease.Code.StartsWith("NSAP_", StringComparison.OrdinalIgnoreCase))
            {
                var umbrella = _database.Diseases.FirstOrDefault(d => d.Code == "NSAP");
                if (umbrella is not null) diseaseIdsToMatch.Add(umbrella.Id);
            }

            return _database.Guidelines
                .Where(g => g.Status == GuidelineStatus.Active)
                .Where(g => diseaseIdsToMatch.Contains(g.DiseaseId ?? Guid.Empty) || ruleGuidelineIds.Contains(g.Id))
                .OrderByDescending(g => g.CreatedAt)
                .ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<Guideline?> SetGuidelineStatusAsync(
        Guid id,
        GuidelineStatus status,
        string? userName,
        CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var guideline = _database.Guidelines.FirstOrDefault(g => g.Id == id);
            if (guideline is null)
            {
                return null;
            }

            guideline.Status = status;
            guideline.UpdatedAt = DateTimeOffset.UtcNow;

            if (status is GuidelineStatus.Approved or GuidelineStatus.Active)
            {
                guideline.ApprovedAt ??= DateTimeOffset.UtcNow;
                guideline.ApprovedBy ??= userName;
            }

            await SaveAsync(cancellationToken);
            return guideline;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<GuidelineAttachment?> AddGuidelineAttachmentAsync(
        Guid guidelineId,
        GuidelineAttachment attachment,
        CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var guideline = _database.Guidelines.FirstOrDefault(g => g.Id == guidelineId);
            if (guideline is null)
            {
                return null;
            }

            attachment.GuidelineId = guidelineId;
            guideline.Attachments.Add(attachment);
            guideline.UpdatedAt = DateTimeOffset.UtcNow;

            await SaveAsync(cancellationToken);
            return attachment;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task AddClinicalRulesAsync(Guid guidelineId, IReadOnlyList<ClinicalRule> rules, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            foreach (var rule in rules)
            {
                rule.GuidelineId = guidelineId;
            }

            _database.ClinicalRules.AddRange(rules);
            await SaveAsync(cancellationToken);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task AddDoseAdjustmentsAsync(Guid guidelineId, IReadOnlyList<DoseAdjustmentRule> rules, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            foreach (var rule in rules)
            {
                rule.GuidelineId = guidelineId;
            }

            _database.DoseAdjustments.AddRange(rules);
            await SaveAsync(cancellationToken);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task AddSafetyRulesAsync(Guid guidelineId, IReadOnlyList<SafetyRule> rules, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            foreach (var rule in rules)
            {
                rule.GuidelineId = guidelineId;
            }

            _database.SafetyRules.AddRange(rules);
            await SaveAsync(cancellationToken);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<ClinicalRule>> GetActiveClinicalRulesAsync(string diagnosisCode, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.ClinicalRules
                .Where(r => string.Equals(r.DiagnosisCode, diagnosisCode, StringComparison.OrdinalIgnoreCase))
                .Where(r => r.IsActive && r.Status == RuleStatus.Active)
                .OrderBy(r => r.Priority)
                .ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    /// <summary>Returns active rules scoped to a specific guideline (for multi-guideline selector).</summary>
    public async Task<IReadOnlyList<ClinicalRule>> GetActiveClinicalRulesForGuidelineAsync(string diagnosisCode, Guid guidelineId, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.ClinicalRules
                .Where(r => string.Equals(r.DiagnosisCode, diagnosisCode, StringComparison.OrdinalIgnoreCase))
                .Where(r => r.GuidelineId == guidelineId)
                .Where(r => r.IsActive && r.Status == RuleStatus.Active)
                .OrderBy(r => r.Priority)
                .ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<ClinicalRule>> GetRulesForGuidelineAsync(Guid guidelineId, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.ClinicalRules
                .Where(r => r.GuidelineId == guidelineId)
                .OrderBy(r => r.Priority)
                .ThenBy(r => r.RuleName)
                .ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<int> ActivateRulesForGuidelineAsync(Guid guidelineId, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var rules = _database.ClinicalRules.Where(r => r.GuidelineId == guidelineId).ToArray();
            foreach (var rule in rules)
            {
                rule.Status = RuleStatus.Active;
                rule.IsActive = true;
                rule.UpdatedAt = DateTimeOffset.UtcNow;
            }

            await SaveAsync(cancellationToken);
            return rules.Length;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<DoseAdjustmentRule>> GetDoseAdjustmentsAsync(Guid guidelineId, string drugName, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.DoseAdjustments
                .Where(r => r.GuidelineId == guidelineId)
                .Where(r => string.Equals(r.DrugName, drugName, StringComparison.OrdinalIgnoreCase))
                .ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<DoseAdjustmentRule>> GetDoseAdjustmentsForGuidelineAsync(Guid guidelineId, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.DoseAdjustments
                .Where(r => r.GuidelineId == guidelineId)
                .OrderBy(r => r.DrugName)
                .ThenBy(r => r.CrClMin)
                .ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<SafetyRule>> GetSafetyRulesAsync(Guid guidelineId, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.SafetyRules.Where(r => r.GuidelineId == guidelineId).ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<AllergyCrossReactivity>> GetAllergyCrossReactivitiesAsync(string allergyDrugClass, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.CrossReactivities
                .Where(cr => string.Equals(cr.AllergyDrugClass, allergyDrugClass, StringComparison.OrdinalIgnoreCase))
                .ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<AllergyCrossReactivity>> GetAllCrossReactivitiesAsync(CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.CrossReactivities.ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<IReadOnlyList<RuleImportBatch>> GetRuleImportBatchesAsync(Guid guidelineId, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _database.ImportBatches
                .Where(batch => batch.GuidelineId == guidelineId)
                .OrderByDescending(batch => batch.CreatedAt)
                .ToArray();
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<RuleImportBatch> AddRuleImportBatchAsync(RuleImportBatch batch, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            _database.ImportBatches.Add(batch);
            await SaveAsync(cancellationToken);
            return batch;
        }
        finally
        {
            _gate.Release();
        }
    }

    private ClinicalRxDatabase LoadOrCreate()
    {
        if (File.Exists(_databasePath))
        {
            var json = File.ReadAllText(_databasePath);
            var loaded = JsonSerializer.Deserialize<ClinicalRxDatabase>(json, JsonOptions);
            if (loaded is not null)
            {
                var changed = false;
                changed |= RemoveLegacySurgicalProphylaxisData(loaded);
                changed |= EnsureNationalSapSingaporeSeed(loaded);
                changed |= EnsureEgyptianSapSeed(loaded);
                changed |= EnsureNonSurgicalAntimicrobialProphylaxisSeed(loaded);

                if (changed)
                {
                    File.WriteAllText(_databasePath, JsonSerializer.Serialize(loaded, JsonOptions));
                }

                return loaded;
            }
        }

        var database = new ClinicalRxDatabase
        {
            Diseases = SeedData.CreateDiseases()
        };

        database.CrossReactivities.AddRange(SeedData.CreateCrossReactivities());
        EnsureNationalSapSingaporeSeed(database);
        EnsureEgyptianSapSeed(database);
        EnsureNonSurgicalAntimicrobialProphylaxisSeed(database);

        File.WriteAllText(_databasePath, JsonSerializer.Serialize(database, JsonOptions));
        return database;
    }

    private static bool EnsureNonSurgicalAntimicrobialProphylaxisSeed(ClinicalRxDatabase database)
    {
        var changed = false;
        foreach (var seedDisease in NonSurgicalAntimicrobialProphylaxisSeedData.CreateDiseases())
        {
            var existingDisease = database.Diseases.FirstOrDefault(d =>
                string.Equals(d.Code, seedDisease.Code, StringComparison.OrdinalIgnoreCase));

            if (existingDisease is null)
            {
                database.Diseases.Add(seedDisease);
                changed = true;
                continue;
            }

            existingDisease.DisplayName = seedDisease.DisplayName;
            existingDisease.Specialty = seedDisease.Specialty;
            existingDisease.IsActive = true;

            existingDisease.Aliases = seedDisease.Aliases.Select(alias => new DiseaseAlias
            {
                DiseaseId = existingDisease.Id,
                Alias = alias.Alias,
                AliasType = alias.AliasType,
                Weight = alias.Weight
            }).ToList();
            changed = true;
        }

        var existingGuidelines = database.Guidelines
            .Where(NonSurgicalAntimicrobialProphylaxisSeedData.IsNonSurgicalAntimicrobialProphylaxisGuideline)
            .ToArray();
        var preservedState = CaptureSeedGuidelineState(existingGuidelines, GuidelineStatus.Active);
        var existingGuidelineIds = existingGuidelines
            .Select(g => g.Id)
            .ToHashSet();

        if (existingGuidelineIds.Count > 0)
        {
            changed |= database.Guidelines.RemoveAll(g => existingGuidelineIds.Contains(g.Id)) > 0;
            changed |= database.ClinicalRules.RemoveAll(r => existingGuidelineIds.Contains(r.GuidelineId)) > 0;
            changed |= database.DoseAdjustments.RemoveAll(r => existingGuidelineIds.Contains(r.GuidelineId)) > 0;
            changed |= database.SafetyRules.RemoveAll(r => existingGuidelineIds.Contains(r.GuidelineId)) > 0;
            changed |= database.ImportBatches.RemoveAll(batch => existingGuidelineIds.Contains(batch.GuidelineId)) > 0;
        }

        var disease = database.Diseases.First(d =>
            string.Equals(d.Code, "NSAP", StringComparison.OrdinalIgnoreCase));
        var seeded = NonSurgicalAntimicrobialProphylaxisSeedData.CreateProtocol(disease.Id);
        ApplySeedGuidelineState(seeded, preservedState, "clinical-review");
        database.Guidelines.Add(seeded.Guideline);
        database.ClinicalRules.AddRange(seeded.Rules);
        database.DoseAdjustments.AddRange(seeded.DoseAdjustments);
        database.SafetyRules.AddRange(seeded.SafetyRules);

        return true;
    }

    private static bool EnsureNationalSapSingaporeSeed(ClinicalRxDatabase database)
    {
        var changed = false;
        var surgicalDiseases = SurgicalProphylaxisSeedData.CreateDiseases();

        foreach (var seedDisease in surgicalDiseases)
        {
            var existing = database.Diseases.FirstOrDefault(d =>
                string.Equals(d.Code, seedDisease.Code, StringComparison.OrdinalIgnoreCase));

            if (existing is null)
            {
                database.Diseases.Add(seedDisease);
                changed = true;
                continue;
            }

            existing.DisplayName = seedDisease.DisplayName;
            existing.Specialty = seedDisease.Specialty;
            existing.IsActive = true;
            existing.Aliases = seedDisease.Aliases.Select(alias => new DiseaseAlias
            {
                DiseaseId = existing.Id,
                Alias = alias.Alias,
                AliasType = alias.AliasType,
                Weight = alias.Weight
            }).ToList();
            changed = true;
        }

        var existingGuidelines = database.Guidelines
            .Where(SurgicalProphylaxisSeedData.IsSingaporeSapGuideline)
            .ToArray();
        var preservedState = CaptureSeedGuidelineState(existingGuidelines, GuidelineStatus.Active);
        var existingGuidelineIds = existingGuidelines
            .Select(g => g.Id)
            .ToHashSet();

        if (existingGuidelineIds.Count > 0)
        {
            changed |= database.Guidelines.RemoveAll(g => existingGuidelineIds.Contains(g.Id)) > 0;
            changed |= database.ClinicalRules.RemoveAll(r => existingGuidelineIds.Contains(r.GuidelineId)) > 0;
            changed |= database.DoseAdjustments.RemoveAll(r => existingGuidelineIds.Contains(r.GuidelineId)) > 0;
            changed |= database.SafetyRules.RemoveAll(r => existingGuidelineIds.Contains(r.GuidelineId)) > 0;
            changed |= database.ImportBatches.RemoveAll(batch => existingGuidelineIds.Contains(batch.GuidelineId)) > 0;
        }

        var diseaseIds = database.Diseases
            .Where(d => d.Code.StartsWith("SURG_", StringComparison.OrdinalIgnoreCase))
            .ToDictionary(d => d.Code, d => d.Id, StringComparer.OrdinalIgnoreCase);

        var seeded = SurgicalProphylaxisSeedData.CreateProtocol(diseaseIds);
        ApplySeedGuidelineState(seeded, preservedState, "seed");
        database.Guidelines.Add(seeded.Guideline);
        database.ClinicalRules.AddRange(seeded.Rules);
        database.DoseAdjustments.AddRange(seeded.DoseAdjustments);
        database.SafetyRules.AddRange(seeded.SafetyRules);
        return true;
    }

    private static bool EnsureEgyptianSapSeed(ClinicalRxDatabase database)
    {
        var changed = false;
        var surgicalDiseases = EgyptianSurgicalProphylaxisSeedData.CreateDiseases();
        var surgicalDiseaseCodes = surgicalDiseases
            .Select(d => d.Code)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        foreach (var legacyDisease in database.Diseases.Where(d =>
            d.Code.StartsWith("SURG_EG_", StringComparison.OrdinalIgnoreCase) &&
            !surgicalDiseaseCodes.Contains(d.Code)))
        {
            legacyDisease.IsActive = false;
            changed = true;
        }

        foreach (var seedDisease in surgicalDiseases)
        {
            var existing = database.Diseases.FirstOrDefault(d =>
                string.Equals(d.Code, seedDisease.Code, StringComparison.OrdinalIgnoreCase));

            if (existing is null)
            {
                database.Diseases.Add(seedDisease);
                changed = true;
                continue;
            }

            existing.Specialty = seedDisease.Specialty;
            existing.IsActive = true;

            if (string.IsNullOrWhiteSpace(existing.DisplayName) ||
                seedDisease.Code.StartsWith("SURG_EG_", StringComparison.OrdinalIgnoreCase))
            {
                existing.DisplayName = seedDisease.DisplayName;
            }

            existing.Aliases = seedDisease.Aliases.Select(alias => new DiseaseAlias
            {
                DiseaseId = existing.Id,
                Alias = alias.Alias,
                AliasType = alias.AliasType,
                Weight = alias.Weight
            }).ToList();
            changed = true;
        }

        var existingGuidelines = database.Guidelines
            .Where(EgyptianSurgicalProphylaxisSeedData.IsEgyptianSapGuideline)
            .ToArray();
        var preservedState = CaptureSeedGuidelineState(existingGuidelines, GuidelineStatus.Draft);
        var existingGuidelineIds = existingGuidelines
            .Select(g => g.Id)
            .ToHashSet();

        if (existingGuidelineIds.Count > 0)
        {
            changed |= database.Guidelines.RemoveAll(g => existingGuidelineIds.Contains(g.Id)) > 0;
            changed |= database.ClinicalRules.RemoveAll(r => existingGuidelineIds.Contains(r.GuidelineId)) > 0;
            changed |= database.DoseAdjustments.RemoveAll(r => existingGuidelineIds.Contains(r.GuidelineId)) > 0;
            changed |= database.SafetyRules.RemoveAll(r => existingGuidelineIds.Contains(r.GuidelineId)) > 0;
            changed |= database.ImportBatches.RemoveAll(batch => existingGuidelineIds.Contains(batch.GuidelineId)) > 0;
        }

        var diseaseIds = database.Diseases
            .Where(d => d.Code.StartsWith("SURG_", StringComparison.OrdinalIgnoreCase))
            .ToDictionary(d => d.Code, d => d.Id, StringComparer.OrdinalIgnoreCase);

        var seeded = EgyptianSurgicalProphylaxisSeedData.CreateProtocol(diseaseIds);
        ApplySeedGuidelineState(seeded, preservedState, "seed");
        database.Guidelines.Add(seeded.Guideline);
        database.ClinicalRules.AddRange(seeded.Rules);
        database.DoseAdjustments.AddRange(seeded.DoseAdjustments);
        database.SafetyRules.AddRange(seeded.SafetyRules);
        return true;
    }

    private static bool RemoveLegacySurgicalProphylaxisData(ClinicalRxDatabase database)
    {
        var guidelineIds = database.Guidelines
            .Where(g =>
                string.Equals(g.Code, "SURG-PROPH-EDA-EGYPT-2022", StringComparison.OrdinalIgnoreCase) ||
                (g.Title.Contains("Antimicrobial Prophylaxis in Surgery", StringComparison.OrdinalIgnoreCase) &&
                 !SurgicalProphylaxisSeedData.IsSingaporeSapGuideline(g) &&
                 !EgyptianSurgicalProphylaxisSeedData.IsEgyptianSapGuideline(g)))
            .Select(g => g.Id)
            .ToHashSet();

        var changed = false;
        changed |= database.Guidelines.RemoveAll(g => guidelineIds.Contains(g.Id)) > 0;
        changed |= database.ClinicalRules.RemoveAll(r => guidelineIds.Contains(r.GuidelineId)) > 0;
        changed |= database.DoseAdjustments.RemoveAll(r => guidelineIds.Contains(r.GuidelineId)) > 0;
        changed |= database.SafetyRules.RemoveAll(r => guidelineIds.Contains(r.GuidelineId)) > 0;
        changed |= database.ImportBatches.RemoveAll(batch => guidelineIds.Contains(batch.GuidelineId)) > 0;

        return changed;
    }

    private static SeedGuidelineState CaptureSeedGuidelineState(
        IReadOnlyList<Guideline> existingGuidelines,
        GuidelineStatus defaultStatus)
    {
        var existing = existingGuidelines
            .OrderByDescending(g => g.UpdatedAt ?? g.CreatedAt)
            .FirstOrDefault();

        return existing is null
            ? new SeedGuidelineState(null, defaultStatus, null, null, null)
            : new SeedGuidelineState(existing.Id, existing.Status, existing.CreatedAt, existing.ApprovedAt, existing.ApprovedBy);
    }

    private static void ApplySeedGuidelineState(
        SeededProtocol seeded,
        SeedGuidelineState state,
        string defaultApprovedBy)
    {
        if (state.Id.HasValue)
        {
            seeded.Guideline.Id = state.Id.Value;
            foreach (var section in seeded.Guideline.Sections)
            {
                section.GuidelineId = seeded.Guideline.Id;
            }

            foreach (var rule in seeded.Rules)
            {
                rule.GuidelineId = seeded.Guideline.Id;
            }

            foreach (var rule in seeded.DoseAdjustments)
            {
                rule.GuidelineId = seeded.Guideline.Id;
            }

            foreach (var rule in seeded.SafetyRules)
            {
                rule.GuidelineId = seeded.Guideline.Id;
            }
        }

        if (state.CreatedAt.HasValue)
        {
            seeded.Guideline.CreatedAt = state.CreatedAt.Value;
        }

        seeded.Guideline.Status = state.Status;
        if (state.Status is GuidelineStatus.Active or GuidelineStatus.Approved)
        {
            seeded.Guideline.ApprovedAt = state.ApprovedAt ?? DateTimeOffset.UtcNow;
            seeded.Guideline.ApprovedBy = state.ApprovedBy ?? defaultApprovedBy;
        }
        else
        {
            seeded.Guideline.ApprovedAt = state.ApprovedAt;
            seeded.Guideline.ApprovedBy = state.ApprovedBy;
        }
    }

    private sealed record SeedGuidelineState(
        Guid? Id,
        GuidelineStatus Status,
        DateTimeOffset? CreatedAt,
        DateTimeOffset? ApprovedAt,
        string? ApprovedBy);

    private async Task SaveAsync(CancellationToken cancellationToken)
    {
        var tempPath = $"{_databasePath}.tmp";
        var json = JsonSerializer.Serialize(_database, JsonOptions);
        await File.WriteAllTextAsync(tempPath, json, cancellationToken);
        File.Copy(tempPath, _databasePath, overwrite: true);
        File.Delete(tempPath);
    }

    private Disease? FindDiseaseByCode(string code)
    {
        return _database.Diseases.FirstOrDefault(d =>
            string.Equals(d.Code, code, StringComparison.OrdinalIgnoreCase) ||
            d.Aliases.Any(a => string.Equals(a.Alias, code, StringComparison.OrdinalIgnoreCase)));
    }

    private static int ScoreDisease(Disease disease, string query)
    {
        var searchable = new[]
            {
                disease.Code,
                disease.DisplayName,
                disease.Icd10Code ?? string.Empty,
                disease.Specialty
            }
            .Concat(disease.Aliases.Select(a => a.Alias))
            .Select(Normalize)
            .ToArray();

        if (searchable.Any(value => value == query))
        {
            return 100;
        }

        if (searchable.Any(value => value.Contains(query)))
        {
            return 80;
        }

        if (searchable.Any(value => IsClose(value, query)))
        {
            return 50;
        }

        return 0;
    }

    private static string Normalize(string value)
    {
        return value.Trim().ToLowerInvariant().Replace("-", " ").Replace("_", " ");
    }

    private static bool IsClose(string candidate, string query)
    {
        if (query.Length < 4)
        {
            return false;
        }

        return candidate.Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Any(part => LevenshteinDistance(part, query) <= 2);
    }

    private static int LevenshteinDistance(string left, string right)
    {
        var matrix = new int[left.Length + 1, right.Length + 1];

        for (var i = 0; i <= left.Length; i++)
        {
            matrix[i, 0] = i;
        }

        for (var j = 0; j <= right.Length; j++)
        {
            matrix[0, j] = j;
        }

        for (var i = 1; i <= left.Length; i++)
        {
            for (var j = 1; j <= right.Length; j++)
            {
                var cost = left[i - 1] == right[j - 1] ? 0 : 1;
                matrix[i, j] = Math.Min(
                    Math.Min(matrix[i - 1, j] + 1, matrix[i, j - 1] + 1),
                    matrix[i - 1, j - 1] + cost);
            }
        }

        return matrix[left.Length, right.Length];
    }
}

public sealed class ClinicalRxDatabase
{
    public List<Disease> Diseases { get; set; } = [];
    public List<Guideline> Guidelines { get; set; } = [];
    public List<ClinicalRule> ClinicalRules { get; set; } = [];
    public List<DoseAdjustmentRule> DoseAdjustments { get; set; } = [];
    public List<SafetyRule> SafetyRules { get; set; } = [];
    public List<RuleImportBatch> ImportBatches { get; set; } = [];
    public List<AllergyCrossReactivity> CrossReactivities { get; set; } = [];
}
