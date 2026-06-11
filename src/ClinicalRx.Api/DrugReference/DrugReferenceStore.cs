using System.Text.Json;

namespace ClinicalRx.Api.DrugReference;

public sealed class DrugReferenceStore
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly Lazy<IReadOnlyList<DrugIndexItem>> _index;
    private readonly Lazy<DrugMetadata> _metadata;
    private readonly string _dataDirectory;

    public DrugReferenceStore()
    {
        _dataDirectory = ResolveDataDirectory();
        _index = new Lazy<IReadOnlyList<DrugIndexItem>>(LoadIndex);
        _metadata = new Lazy<DrugMetadata>(LoadMetadata);
    }

    public DrugSummary GetSummary()
    {
        var metadata = _metadata.Value;
        return new DrugSummary(
            metadata.Counts.DrugNameRows,
            metadata.Counts.DistinctDrugs,
            metadata.Counts.GenericNames,
            metadata.Counts.Monographs,
            metadata.Counts.Classes,
            metadata.About?.Dataset ?? "DRUG_POINTS",
            metadata.About?.Version ?? "unknown",
            metadata.Source,
            metadata.ExtractedFrom);
    }

    public IReadOnlyList<DrugSearchResult> Search(string? query, int limit)
    {
        var boundedLimit = Math.Clamp(limit, 1, 2500);
        var normalized = Normalize(query ?? string.Empty);
        var items = _index.Value;

        if (string.IsNullOrWhiteSpace(normalized))
        {
            return items
                .OrderBy(item => item.Title)
                .Take(boundedLimit)
                .Select(ToSearchResult)
                .ToArray();
        }

        return items
            .Select(item => new { Item = item, Score = Score(item, normalized) })
            .Where(item => item.Score > 0)
            .OrderByDescending(item => item.Score)
            .ThenBy(item => item.Item.Title)
            .Take(boundedLimit)
            .Select(item => ToSearchResult(item.Item))
            .ToArray();
    }

    public async Task<string?> GetDrugDetailJsonAsync(int drugId, CancellationToken cancellationToken)
    {
        var path = Path.Combine(_dataDirectory, "details", $"{drugId}.json");
        return File.Exists(path)
            ? await File.ReadAllTextAsync(path, cancellationToken)
            : null;
    }

    public Task<string> GetClassesJsonAsync(CancellationToken cancellationToken)
    {
        return File.ReadAllTextAsync(Path.Combine(_dataDirectory, "classes.json"), cancellationToken);
    }

    public Task<string> GetSectionsJsonAsync(CancellationToken cancellationToken)
    {
        return File.ReadAllTextAsync(Path.Combine(_dataDirectory, "sections.json"), cancellationToken);
    }

    private IReadOnlyList<DrugIndexItem> LoadIndex()
    {
        var json = File.ReadAllText(Path.Combine(_dataDirectory, "drug-index.json"));
        return JsonSerializer.Deserialize<List<DrugIndexItem>>(json, JsonOptions) ?? [];
    }

    private DrugMetadata LoadMetadata()
    {
        var json = File.ReadAllText(Path.Combine(_dataDirectory, "metadata.json"));
        return JsonSerializer.Deserialize<DrugMetadata>(json, JsonOptions)
            ?? throw new InvalidOperationException("Drug metadata could not be loaded.");
    }

    private static DrugSearchResult ToSearchResult(DrugIndexItem item)
    {
        return new DrugSearchResult(
            item.DrugId,
            item.Title,
            item.GenericName,
            item.Names,
            item.Classes,
            item.SectionCount,
            item.MonographCount);
    }

    private static int Score(DrugIndexItem item, string query)
    {
        var title = Normalize(item.Title);
        var generic = Normalize(item.GenericName ?? string.Empty);
        var names = item.Names.Select(Normalize).ToArray();
        var classes = item.Classes.Select(Normalize).ToArray();

        if (title == query || generic == query || names.Any(name => name == query))
        {
            return 100;
        }

        if (title.StartsWith(query, StringComparison.Ordinal) ||
            generic.StartsWith(query, StringComparison.Ordinal) ||
            names.Any(name => name.StartsWith(query, StringComparison.Ordinal)))
        {
            return 85;
        }

        if (title.Contains(query, StringComparison.Ordinal) ||
            generic.Contains(query, StringComparison.Ordinal) ||
            names.Any(name => name.Contains(query, StringComparison.Ordinal)))
        {
            return 65;
        }

        if (classes.Any(name => name.Contains(query, StringComparison.Ordinal)))
        {
            return 35;
        }

        return 0;
    }

    private static string Normalize(string value)
    {
        return value.Trim().ToLowerInvariant().Replace("-", " ").Replace("_", " ");
    }

    private static string ResolveDataDirectory()
    {
        var candidates = new[]
        {
            Path.Combine(Directory.GetCurrentDirectory(), "data", "drugs"),
            Path.Combine(Directory.GetCurrentDirectory(), "src", "ClinicalRx.Api", "data", "drugs"),
            Path.Combine(AppContext.BaseDirectory, "data", "drugs")
        };

        var resolved = candidates.FirstOrDefault(path => File.Exists(Path.Combine(path, "drug-index.json")));
        return resolved ?? throw new DirectoryNotFoundException("Drug reference data was not found.");
    }
}

public sealed record DrugSummary(
    int Count,
    int DistinctDrugCount,
    int GenericCount,
    int MonographCount,
    int ClassCount,
    string Dataset,
    string Version,
    string Source,
    string ExtractedFrom);

public sealed record DrugSearchResult(
    int DrugId,
    string Title,
    string? GenericName,
    IReadOnlyList<string> Names,
    IReadOnlyList<string> Classes,
    int SectionCount,
    int MonographCount);

public sealed record DrugIndexItem(
    int DrugId,
    string Title,
    string? GenericName,
    IReadOnlyList<string> Names,
    IReadOnlyList<string> Classes,
    int SectionCount,
    int MonographCount);

public sealed record DrugMetadata(
    string GeneratedAtUtc,
    string Source,
    string ExtractedFrom,
    DrugAbout? About,
    DrugMetadataCounts Counts);

public sealed record DrugAbout(
    string Dataset,
    string Version,
    string BornDate,
    string PadlockDate,
    int ComponentId,
    int ProductId);

public sealed record DrugMetadataCounts(
    int DrugNameRows,
    int DistinctDrugs,
    int GenericNames,
    int Monographs,
    int Classes,
    int ClassLinks,
    int Sections,
    int SubSections,
    int NullSections);
