using ClinicalRx.Api.DrugReference;
using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Cases;
using ClinicalRx.Application.Diseases;
using ClinicalRx.Application.Dtos;
using ClinicalRx.Application.Evaluations;
using ClinicalRx.Application.Guidelines;
using ClinicalRx.Application.Testing;
using ClinicalRx.Domain.Guidelines;
using ClinicalRx.Infrastructure.Persistence;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
});

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyHeader()
            .AllowAnyMethod()
            .AllowAnyOrigin();
    });
});

// ── Repository (single impl, multiple interface registrations - ISP) ──
builder.Services.AddSingleton<FileClinicalRxRepository>();
builder.Services.AddSingleton<IClinicalRxRepository>(sp => sp.GetRequiredService<FileClinicalRxRepository>());
builder.Services.AddSingleton<IDiseaseRepository>(sp => sp.GetRequiredService<FileClinicalRxRepository>());
builder.Services.AddSingleton<IGuidelineRepository>(sp => sp.GetRequiredService<FileClinicalRxRepository>());
builder.Services.AddSingleton<IClinicalRuleRepository>(sp => sp.GetRequiredService<FileClinicalRxRepository>());
builder.Services.AddSingleton<IDoseAndSafetyRepository>(sp => sp.GetRequiredService<FileClinicalRxRepository>());
builder.Services.AddSingleton<IRuleImportRepository>(sp => sp.GetRequiredService<FileClinicalRxRepository>());

builder.Services.AddSingleton<IPatientCaseRepository, FilePatientCaseRepository>();

// ── Application services ──────────────────────────────────────────────
builder.Services.AddScoped<PatientCaseService>();
builder.Services.AddScoped<DiseaseCatalogService>();
builder.Services.AddScoped<GuidelineService>();
builder.Services.AddScoped<ProtocolIntelligenceService>();
builder.Services.AddScoped<RuleImportService>();
builder.Services.AddScoped<RuleQueryService>();
builder.Services.AddScoped<EvaluationService>();
builder.Services.AddScoped<TestingService>();

// ── SOLID service implementations (DIP: registered as interfaces) ─────
builder.Services.AddScoped<IRuleMatchingEngine, RuleEngine>();
builder.Services.AddScoped<IPatientFactorBuilder, PatientFactorBuilder>();
builder.Services.AddScoped<IDoseAdjustmentService, DoseAdjustmentService>();
builder.Services.AddScoped<ISafetyAlertService, SafetyAlertService>();

// ── Score calculators (OCP Strategy pattern) ─────────────────────────
builder.Services.AddScoped<CrClCalculator>();          // also concrete for raw Compute()
builder.Services.AddScoped<IClinicalScoreCalculator, CrClCalculator>();
builder.Services.AddScoped<IClinicalScoreCalculator, Curb65Calculator>();

builder.Services.AddSingleton<DrugReferenceStore>();

var app = builder.Build();

app.UseCors();

app.MapGet("/", () => Results.Ok(new
{
    name = "ClinicalRx Logic",
    mode = "On-Premise",
    status = "running"
}));

app.MapGet("/health", () => Results.Ok(new { status = "healthy", utc = DateTimeOffset.UtcNow }));

var api = app.MapGroup("/api/v1");

api.MapGet("/diseases/search", async (
    string? q,
    DiseaseCatalogService service,
    CancellationToken cancellationToken) =>
{
    var results = await service.SearchAsync(q, cancellationToken);
    return Results.Ok(results);
});

api.MapGet("/cases", async (
    PatientCaseService service,
    CancellationToken cancellationToken) =>
{
    var results = await service.GetAllAsync(cancellationToken);
    return Results.Ok(results);
});

api.MapGet("/cases/{id:guid}", async (
    Guid id,
    PatientCaseService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.GetAsync(id, cancellationToken);
    return result is null ? Results.NotFound() : Results.Ok(result);
});

api.MapPost("/cases", async (
    CreatePatientCaseRequest request,
    PatientCaseService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.CreateAsync(request, cancellationToken);
    return Results.Created($"/api/v1/cases/{result.Id}", result);
});

api.MapPost("/cases/{id:guid}/cultures", async (
    Guid id,
    AddCultureResultRequest request,
    PatientCaseService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.AddCultureAsync(id, request, cancellationToken);
    return result is null ? Results.NotFound() : Results.Ok(result);
});

api.MapPost("/cases/{id:guid}/timeline", async (
    Guid id,
    AddCaseTimelineEventRequest request,
    PatientCaseService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.AddTimelineEventAsync(id, request, cancellationToken);
    return result is null ? Results.NotFound() : Results.Ok(result);
});

api.MapGet("/drugs/summary", (DrugReferenceStore store) => Results.Ok(store.GetSummary()));

api.MapGet("/drugs/search", (
    string? q,
    int? limit,
    DrugReferenceStore store) =>
{
    var results = store.Search(q, limit ?? 40);
    return Results.Ok(results);
});

api.MapGet("/drugs/classes", async (
    DrugReferenceStore store,
    CancellationToken cancellationToken) =>
{
    var json = await store.GetClassesJsonAsync(cancellationToken);
    return Results.Content(json, "application/json");
});

api.MapGet("/drugs/sections", async (
    DrugReferenceStore store,
    CancellationToken cancellationToken) =>
{
    var json = await store.GetSectionsJsonAsync(cancellationToken);
    return Results.Content(json, "application/json");
});

api.MapGet("/drugs/{drugId:int}", async (
    int drugId,
    DrugReferenceStore store,
    CancellationToken cancellationToken) =>
{
    var json = await store.GetDrugDetailJsonAsync(drugId, cancellationToken);
    return json is null ? Results.NotFound() : Results.Content(json, "application/json");
});

api.MapPost("/guidelines", async (
    CreateGuidelineRequest request,
    GuidelineService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.CreateAsync(request, cancellationToken);
    return Results.Created($"/api/v1/guidelines/{result.Id}", result);
});

api.MapGet("/guidelines", async (
    GuidelineService service,
    CancellationToken cancellationToken) =>
{
    var results = await service.GetAllAsync(cancellationToken);
    return Results.Ok(results);
});

// NEW: returns all guidelines available for a specific diagnosis code (for the UI selector)
api.MapGet("/guidelines/for-diagnosis/{code}", async (
    string code,
    IGuidelineRepository repository,
    CancellationToken cancellationToken) =>
{
    var guidelines = await repository.GetActiveGuidelinesForDiagnosisAsync(code, cancellationToken);
    var result = guidelines.Select(g => new
    {
        g.Id, g.Code, g.Title, g.Organization, Version = g.LocalVersion,
        g.SourceYear, g.SourceUrl, g.ProtocolType, g.HospitalName, g.ClinicalCategory, Status = g.Status.ToString()
    });
    return Results.Ok(result);
});

api.MapGet("/guidelines/{id:guid}", async (
    Guid id,
    GuidelineService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.GetAsync(id, cancellationToken);
    return result is null ? Results.NotFound() : Results.Ok(result);
});

api.MapGet("/guidelines/{id:guid}/sections/{sectionId:guid}", async (
    Guid id,
    Guid sectionId,
    GuidelineService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.GetSectionAsync(id, sectionId, cancellationToken);
    return result is null ? Results.NotFound() : Results.Ok(result);
});

api.MapPost("/guidelines/{id:guid}/attachments", async (
    Guid id,
    CreateGuidelineAttachmentRequest request,
    GuidelineService service,
    CancellationToken cancellationToken) =>
{
    try
    {
        var result = await service.AddAttachmentAsync(id, request, cancellationToken);
        return result is null ? Results.NotFound() : Results.Created($"/api/v1/guidelines/{id}/attachments/{result.Id}", result);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

api.MapPut("/guidelines/{id:guid}/status", async (
    Guid id,
    SetGuidelineStatusRequest request,
    GuidelineService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.SetStatusAsync(id, request, cancellationToken);
    return result is null ? Results.NotFound() : Results.Ok(result);
});

api.MapGet("/guidelines/{id:guid}/rules", async (
    Guid id,
    RuleQueryService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.GetForGuidelineAsync(id, cancellationToken);
    return Results.Ok(result);
});

api.MapGet("/guidelines/{id:guid}/ai-review-report", async (
    Guid id,
    RuleQueryService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.GetAiReviewReportAsync(id, cancellationToken);
    return result is null ? Results.NotFound() : Results.Ok(result);
});

api.MapPost("/guidelines/{id:guid}/rules/import", async (
    Guid id,
    ImportRuleEngineRequest request,
    RuleImportService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.ImportAsync(id, request, cancellationToken);
    return Results.Ok(result);
});

api.MapPost("/protocol-intelligence/analyze", async (
    ProtocolAnalysisRequest request,
    ProtocolIntelligenceService service,
    CancellationToken cancellationToken) =>
{
    try
    {
        var result = await service.AnalyzeAsync(request, cancellationToken);
        return Results.Ok(result);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

api.MapPost("/protocol-intelligence/audit", async (
    ProtocolAuditRequest request,
    ProtocolIntelligenceService service,
    CancellationToken cancellationToken) =>
{
    try
    {
        var result = await service.AuditAsync(request, cancellationToken);
        return Results.Ok(result);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

api.MapPost("/testing/run-suite", async (
    TestingService service,
    CancellationToken cancellationToken) =>
{
    var result = await service.RunSmokeSuiteAsync(cancellationToken);
    return Results.Ok(result);
});

api.MapPost("/evaluations", async (
    EvaluationRequest request,
    EvaluationService service,
    CancellationToken cancellationToken) =>
{
    try
    {
        var result = await service.EvaluateAsync(request, cancellationToken);
        return Results.Ok(result);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

api.MapGet("/offline/snapshot", async (
    IClinicalRxRepository repository,
    CancellationToken cancellationToken) =>
{
    var diseases = await repository.GetDiseasesAsync(cancellationToken);
    var activeGuidelines = (await repository.GetGuidelinesAsync(cancellationToken))
        .Where(guideline => guideline.Status == GuidelineStatus.Active)
        .ToArray();

    var guidelineSnapshots = new List<object>();
    foreach (var guideline in activeGuidelines)
    {
        var rules = await repository.GetRulesForGuidelineAsync(guideline.Id, cancellationToken);
        var doseAdjustments = await repository.GetDoseAdjustmentsForGuidelineAsync(guideline.Id, cancellationToken);
        var safetyRules = await repository.GetSafetyRulesAsync(guideline.Id, cancellationToken);

        guidelineSnapshots.Add(new
        {
            guideline.Id,
            guideline.Code,
            guideline.Title,
            guideline.Organization,
            guideline.LocalVersion,
            guideline.SourceYear,
            guideline.SourceUrl,
            guideline.DiseaseId,
            sections = guideline.Sections
                .OrderBy(section => section.SortOrder)
                .Select(section => new
                {
                    section.Id,
                    section.Title,
                    section.Content,
                    section.SortOrder
                }),
            rules = rules
                .Where(rule => rule.IsActive)
                .Select(rule => new
                {
                    rule.Id,
                    rule.RuleName,
                    rule.DiagnosisCode,
                    RuleType = rule.RuleType.ToString(),
                    rule.Priority,
                    rule.SourceSectionTitle,
                    conditions = rule.Conditions.Select(condition => new
                    {
                        condition.Field,
                        condition.Operator,
                        condition.Value,
                        condition.LogicGroup
                    }),
                    recommendations = rule.Recommendations.Select(recommendation => new
                    {
                        recommendation.DrugName,
                        recommendation.DrugClass,
                        recommendation.Dose,
                        recommendation.Frequency,
                        recommendation.Duration,
                        recommendation.Route,
                        recommendation.TherapyLine
                    })
                }),
            doseAdjustments = doseAdjustments.Select(rule => new
            {
                rule.DrugName,
                rule.CrClMin,
                rule.CrClMax,
                rule.ChildPughClass,
                rule.AdjustedDose,
                rule.Frequency,
                rule.SourceSectionTitle,
                rule.Notes
            }),
            safetyRules = safetyRules.Select(rule => new
            {
                rule.CheckType,
                rule.Trigger,
                rule.AffectedDrugClass,
                rule.Action,
                rule.Message,
                rule.MessageAr
            })
        });
    }

    return Results.Ok(new
    {
        generatedAt = DateTimeOffset.UtcNow,
        mode = "read-only active clinical content",
        diseases = diseases.Select(d => new
        {
            d.Code,
            d.DisplayName,
            d.Icd10Code,
            d.Specialty,
            aliases = d.Aliases.Select(a => a.Alias)
        }),
        guidelines = guidelineSnapshots
    });
});

app.Run();
