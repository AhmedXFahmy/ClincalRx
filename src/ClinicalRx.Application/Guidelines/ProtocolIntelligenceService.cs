using System.Text.Json;
using System.Text.RegularExpressions;
using ClinicalRx.Application.Abstractions;
using ClinicalRx.Application.Dtos;
using UglyToad.PdfPig;

namespace ClinicalRx.Application.Guidelines;

public sealed class ProtocolIntelligenceService(IClinicalRxRepository repository)
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true
    };

    private static readonly string[] SectionKeywords =
    [
        "introduction",
        "scope",
        "recommendation",
        "recommendations",
        "treatment",
        "therapy",
        "dosing",
        "dose",
        "duration",
        "diagnosis",
        "criteria",
        "algorithm",
        "prophylaxis",
        "conditions",
        "instructions",
        "monitoring",
        "safety",
        "contraindications",
        "references",
        "contributors"
    ];

    private static readonly string[] ClinicalTerms =
    [
        "recommend",
        "recommended",
        "not recommended",
        "should",
        "must",
        "avoid",
        "contraindicated",
        "dose",
        "duration",
        "prophylaxis",
        "therapy",
        "treatment",
        "mg",
        "g ",
        "iv",
        "po",
        "oral",
        "daily",
        "q24",
        "renal",
        "hepatic",
        "pregnancy",
        "allergy"
    ];

    private static readonly string[] AuditCriticalTerms =
    [
        "vulnerable people",
        "high risk",
        "contraindicated",
        "pregnancy",
        "pregnant",
        "under-immunized",
        "unimmunized",
        "cd4",
        "gvhd",
        "duration",
        "not recommended",
        "avoid",
        "renal",
        "hepatic",
        "allergy",
        "immunosuppressed",
        "transplant",
        "neutropenia",
        "prophylaxis"
    ];

    private static readonly HashSet<string> StopWords = new(StringComparer.OrdinalIgnoreCase)
    {
        "the", "and", "or", "of", "to", "in", "for", "with", "by", "a", "an", "is", "are", "be", "as", "at",
        "on", "from", "this", "that", "patients", "patient", "people", "person", "use", "used", "using"
    };

    public Task<ProtocolAnalysisResultDto> AnalyzeAsync(
        ProtocolAnalysisRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.FileName))
        {
            throw new InvalidOperationException("File name is required.");
        }

        if (string.IsNullOrWhiteSpace(request.ContentBase64))
        {
            throw new InvalidOperationException("PDF content is required.");
        }

        var warnings = new List<string>();
        var bytes = DecodeBase64(request.ContentBase64);
        if (!LooksLikePdf(bytes))
        {
            warnings.Add("The uploaded file does not start with a PDF header. Extraction will still be attempted.");
        }

        var pages = ExtractPages(bytes, cancellationToken);
        var rawText = string.Join(Environment.NewLine, pages.Select(page => page.Text));
        var logicalLines = pages.SelectMany(page => ToLogicalLines(page.Text)).ToArray();
        var title = ExtractTitle(logicalLines, request.FileName);
        var protocolCode = ExtractProtocolCode(rawText);
        var sourceYear = ExtractSourceYear(rawText);
        var maxSections = Math.Clamp(request.MaxSections ?? 80, 5, 160);
        var sections = BuildSections(pages, maxSections, cancellationToken);
        if (sections.Count == 0)
        {
            warnings.Add("No clear section headings were detected, so the document was returned as one overview section.");
            sections = [BuildFallbackSection(rawText)];
        }

        var keyPoints = ExtractKeyPoints(rawText, 16);
        var candidateRules = BuildCandidateRules(sections);
        var answerSheet = BuildAnswerSheet(title, protocolCode, sourceYear, sections, keyPoints, candidateRules, rawText);
        var requestedOutput = string.IsNullOrWhiteSpace(request.RequestedOutput)
            ? "all"
            : request.RequestedOutput.Trim();

        if (candidateRules.Count == 0)
        {
            warnings.Add("No candidate rule-like statements were detected. Use the extracted hierarchy and key points for manual review.");
        }

        var result = new ProtocolAnalysisResultDto(
            request.FileName,
            request.SourceUrl,
            title,
            protocolCode,
            sourceYear,
            pages.Count,
            CountWords(rawText),
            requestedOutput,
            sections,
            keyPoints,
            answerSheet,
            BuildProtocolSummary(title, protocolCode, sourceYear, pages.Count, sections, keyPoints),
            BuildDraftRuleEngineJson(protocolCode, candidateRules),
            warnings);

        return Task.FromResult(result);
    }

    public async Task<ProtocolAuditResultDto> AuditAsync(
        ProtocolAuditRequest request,
        CancellationToken cancellationToken)
    {
        var guideline = await repository.GetGuidelineAsync(request.GuidelineId, cancellationToken)
            ?? throw new InvalidOperationException("Guideline was not found.");

        if (string.IsNullOrWhiteSpace(request.FileName))
        {
            throw new InvalidOperationException("File name is required.");
        }

        if (string.IsNullOrWhiteSpace(request.ContentBase64))
        {
            throw new InvalidOperationException("PDF content is required.");
        }

        var warnings = new List<string>();
        var bytes = DecodeBase64(request.ContentBase64);
        if (!LooksLikePdf(bytes))
        {
            warnings.Add("The uploaded file does not start with a PDF header. Extraction will still be attempted.");
        }

        var pages = ExtractPages(bytes, cancellationToken);
        var rawText = string.Join(Environment.NewLine, pages.Select(page => page.Text));
        var rules = await repository.GetRulesForGuidelineAsync(guideline.Id, cancellationToken);
        var storedCorpus = BuildStoredCorpus(guideline.Sections.Select(section => section.Content), rules);
        var sourceStatements = ExtractAuditStatements(pages);
        var auditedStatements = sourceStatements
            .Select(statement => new
            {
                Statement = statement,
                Coverage = TextCoverage(statement.Text, storedCorpus)
            })
            .ToArray();

        var coveredCount = auditedStatements.Count(item => item.Coverage >= 0.62);
        var missingStatements = auditedStatements
            .Where(item => item.Coverage < 0.62)
            .OrderBy(item => item.Coverage)
            .Take(18)
            .ToArray();

        var ruleAudits = rules
            .OrderBy(rule => rule.DiagnosisCode)
            .ThenBy(rule => rule.RuleName)
            .Select(rule =>
            {
                var evidence = rule.EvidenceText ?? string.Empty;
                var sourceMatch = string.IsNullOrWhiteSpace(evidence)
                    ? 0
                    : TextCoverage(evidence, rawText);
                var missingTerms = AuditCriticalTerms
                    .Where(term => rawText.Contains(term, StringComparison.OrdinalIgnoreCase) &&
                                   !evidence.Contains(term, StringComparison.OrdinalIgnoreCase) &&
                                   (rule.RuleName.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                                    rule.SourceSectionTitle?.Contains(term, StringComparison.OrdinalIgnoreCase) == true ||
                                    rule.DiagnosisCode.Contains(term, StringComparison.OrdinalIgnoreCase)))
                    .Take(5)
                    .ToArray();

                return new ProtocolRuleAuditDto(
                    rule.Id,
                    rule.RuleName,
                    rule.DiagnosisCode,
                    rule.SourceSectionTitle,
                    Math.Round(sourceMatch * 100, 1),
                    RuleAuditStatus(sourceMatch, evidence),
                    missingTerms,
                    Preview(evidence, 220));
            })
            .ToArray();

        var findings = missingStatements
            .Select(item => new ProtocolAuditFindingDto(
                SeverityForCoverage(item.Coverage, item.Statement.Text),
                "Possible missing source content",
                $"This source statement has {Math.Round(item.Coverage * 100, 1)}% overlap with the stored protocol data.",
                item.Statement.PageNumber,
                Preview(item.Statement.Text, 360),
                BestStoredSnippet(item.Statement.Text, storedCorpus)))
            .ToList();

        var criticalMissing = missingStatements
            .SelectMany(item => AuditCriticalTerms
                .Where(term => item.Statement.Text.Contains(term, StringComparison.OrdinalIgnoreCase))
                .Select(term => $"{term}: {Preview(item.Statement.Text, 220)}"))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(12)
            .ToArray();

        if (rules.Count == 0)
        {
            warnings.Add("No stored clinical rules were found for the selected guideline.");
        }

        if (sourceStatements.Count == 0)
        {
            warnings.Add("No audit-ready source statements were extracted from the PDF.");
        }

        var coveragePercent = sourceStatements.Count == 0
            ? 0
            : Math.Round(coveredCount * 100d / sourceStatements.Count, 1);

        return new ProtocolAuditResultDto(
            guideline.Id,
            guideline.Title,
            request.FileName,
            request.SourceUrl,
            pages.Count,
            CountWords(rawText),
            rules.Count,
            sourceStatements.Count,
            coveredCount,
            Math.Max(sourceStatements.Count - coveredCount, 0),
            coveragePercent,
            ReviewStatus(coveragePercent, findings),
            findings,
            ruleAudits,
            criticalMissing,
            warnings);
    }

    private static byte[] DecodeBase64(string contentBase64)
    {
        var value = contentBase64.Trim();
        var commaIndex = value.IndexOf(',');
        if (value.StartsWith("data:", StringComparison.OrdinalIgnoreCase) && commaIndex >= 0)
        {
            value = value[(commaIndex + 1)..];
        }

        try
        {
            return Convert.FromBase64String(value);
        }
        catch (FormatException ex)
        {
            throw new InvalidOperationException("PDF content must be valid base64.", ex);
        }
    }

    private static bool LooksLikePdf(byte[] bytes)
        => bytes.Length >= 4 &&
           bytes[0] == '%' &&
           bytes[1] == 'P' &&
           bytes[2] == 'D' &&
           bytes[3] == 'F';

    private static List<PageText> ExtractPages(byte[] bytes, CancellationToken cancellationToken)
    {
        using var stream = new MemoryStream(bytes);
        using var document = PdfDocument.Open(stream);
        var pages = new List<PageText>();

        foreach (var page in document.GetPages())
        {
            cancellationToken.ThrowIfCancellationRequested();
            pages.Add(new PageText(page.Number, CleanText(page.Text)));
        }

        if (pages.Count == 0)
        {
            throw new InvalidOperationException("The PDF did not contain readable pages.");
        }

        return pages;
    }

    private static IReadOnlyList<ProtocolExtractedSectionDto> BuildSections(
        IReadOnlyList<PageText> pages,
        int maxSections,
        CancellationToken cancellationToken)
    {
        var tocHeadings = ExtractTocHeadings(pages, maxSections);
        if (tocHeadings.Count >= 4)
        {
            return BuildSectionsFromKnownHeadings(pages, tocHeadings, cancellationToken);
        }

        var sections = new List<MutableSection>();
        MutableSection? current = null;

        foreach (var page in pages)
        {
            cancellationToken.ThrowIfCancellationRequested();
            foreach (var line in ToLogicalLines(page.Text))
            {
                if (IsDocumentChrome(line))
                {
                    continue;
                }

                if (IsHeadingCandidate(line))
                {
                    var title = NormalizeHeading(line);
                    if (title.Length == 0)
                    {
                        continue;
                    }

                    if (sections.Count >= maxSections)
                    {
                        current ??= new MutableSection("Additional Extracted Text", 1, page.Number);
                        current.AddLine(line, page.Number);
                        continue;
                    }

                    current = new MutableSection(title, HeadingLevel(line), page.Number);
                    sections.Add(current);
                    continue;
                }

                current ??= new MutableSection("Document Overview", 1, page.Number);
                current.AddLine(line, page.Number);
                if (!sections.Contains(current))
                {
                    sections.Add(current);
                }
            }
        }

        return BuildHierarchy(
            sections
                .Where(section => section.Lines.Count > 0 || section.Title.Contains("References", StringComparison.OrdinalIgnoreCase))
                .Select(section => section.ToDto())
                .ToArray());
    }

    private static ProtocolExtractedSectionDto BuildFallbackSection(string rawText)
        => new(
            "Document Overview",
            1,
            1,
            1,
            Preview(rawText, 900),
            ExtractKeyPoints(rawText, 10),
            []);

    private static IReadOnlyList<string> ExtractTocHeadings(IReadOnlyList<PageText> pages, int maxSections)
    {
        var candidates = new List<string>();
        foreach (var page in pages.Take(5))
        {
            foreach (Match match in Regex.Matches(
                         page.Text,
                         @"(?<title>[A-Z][A-Z0-9/&(),\-\s]{4,}?)\s*\.{5,}\s*\d{1,3}",
                         RegexOptions.IgnoreCase))
            {
                var title = NormalizeHeading(match.Groups["title"].Value);
                if (title.Length < 4 ||
                    title.Contains("National Guidance For", StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                candidates.Add(title);
            }
        }

        return candidates
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(maxSections)
            .ToArray();
    }

    private static IReadOnlyList<ProtocolExtractedSectionDto> BuildSectionsFromKnownHeadings(
        IReadOnlyList<PageText> pages,
        IReadOnlyList<string> headings,
        CancellationToken cancellationToken)
    {
        var sections = new List<MutableSection>();
        MutableSection? current = null;

        foreach (var page in pages)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var pageText = RemoveTableOfContentsEntries(
                RemoveRepeatingHeader(page.Text),
                headings);
            var matches = headings
                .Select(heading => new
                {
                    Heading = heading,
                    Match = Regex.Match(pageText, Regex.Escape(heading), RegexOptions.IgnoreCase)
                })
                .Where(item => item.Match.Success)
                .OrderBy(item => item.Match.Index)
                .ToArray();

            if (matches.Length == 0)
            {
                current?.AddLine(pageText, page.Number);
                continue;
            }

            var cursor = 0;
            foreach (var item in matches)
            {
                var before = pageText[cursor..item.Match.Index];
                if (!string.IsNullOrWhiteSpace(before))
                {
                    current?.AddLine(before, page.Number);
                }

                var title = NormalizeHeading(item.Heading);
                if (current is not null &&
                    current.Title.Equals(title, StringComparison.OrdinalIgnoreCase))
                {
                    cursor = item.Match.Index + item.Match.Length;
                    continue;
                }

                current = new MutableSection(title, 1, page.Number);
                sections.Add(current);
                cursor = item.Match.Index + item.Match.Length;
            }

            if (cursor < pageText.Length)
            {
                current?.AddLine(pageText[cursor..], page.Number);
            }
        }

        return sections
            .Where(section => section.Lines.Count > 0 || section.Title.Contains("References", StringComparison.OrdinalIgnoreCase))
            .Select(section => section.ToDto())
            .ToArray();
    }

    private static IReadOnlyList<ProtocolExtractedSectionDto> BuildHierarchy(
        IReadOnlyList<ProtocolExtractedSectionDto> flatSections)
    {
        var root = new List<SectionNode>();
        var stack = new Stack<SectionNode>();

        foreach (var section in flatSections)
        {
            var node = new SectionNode(section);
            while (stack.Count > 0 && stack.Peek().Section.Level >= section.Level)
            {
                stack.Pop();
            }

            if (stack.Count == 0)
            {
                root.Add(node);
            }
            else
            {
                stack.Peek().Children.Add(node);
            }

            stack.Push(node);
        }

        return root.Select(node => node.ToDto()).ToArray();
    }

    private static string ExtractTitle(IReadOnlyList<string> lines, string fileName)
    {
        var joined = string.Join(" ", lines.Take(20));
        var guidanceTitle = Regex.Match(
            joined,
            @"Guidance\s+title:\s*(?<title>.+?)\s+Code:",
            RegexOptions.IgnoreCase);
        if (guidanceTitle.Success)
        {
            return NormalizeTitle(guidanceTitle.Groups["title"].Value);
        }

        foreach (var line in lines.Take(30))
        {
            if (IsDocumentChrome(line) || line.Length < 8)
            {
                continue;
            }

            if (line.Contains("guideline", StringComparison.OrdinalIgnoreCase) ||
                line.Contains("guidance", StringComparison.OrdinalIgnoreCase) ||
                line.Contains("protocol", StringComparison.OrdinalIgnoreCase))
            {
                return NormalizeTitle(line);
            }
        }

        return Path.GetFileNameWithoutExtension(fileName)
            .Replace('-', ' ')
            .Replace('_', ' ')
            .Trim();
    }

    private static string? ExtractProtocolCode(string rawText)
    {
        var code = Regex.Match(rawText, @"Code:\s*(?<code>[A-Za-z0-9.:/\-\s]+?)(?:\s+Version|\s+Issue|\s+Guidance|\s{3,}|$)");
        if (!code.Success)
        {
            return null;
        }

        return Regex.Replace(code.Groups["code"].Value, @"\s+", " ").Trim();
    }

    private static int? ExtractSourceYear(string rawText)
    {
        var years = Regex.Matches(rawText, @"\b(20[0-4][0-9])\b")
            .Select(match => int.Parse(match.Value))
            .Where(year => year >= 2000 && year <= DateTimeOffset.UtcNow.Year + 1)
            .GroupBy(year => year)
            .OrderByDescending(group => group.Count())
            .ThenByDescending(group => group.Key)
            .Select(group => group.Key)
            .ToArray();

        return years.FirstOrDefault() == 0 ? null : years.First();
    }

    private static IReadOnlyList<string> ExtractKeyPoints(string text, int limit)
    {
        var statements = SplitSentences(text)
            .Select(CleanLine)
            .Where(sentence => sentence.Length is > 25 and < 360)
            .Where(ContainsClinicalSignal)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(limit)
            .ToArray();

        return statements;
    }

    private static IReadOnlyList<ProtocolCandidateRuleDto> BuildCandidateRules(
        IReadOnlyList<ProtocolExtractedSectionDto> sections)
    {
        var rules = new List<ProtocolCandidateRuleDto>();
        foreach (var section in Flatten(sections))
        {
            var evidence = section.KeyPoints.FirstOrDefault()
                ?? section.ContentPreview;
            if (string.IsNullOrWhiteSpace(evidence) || evidence.Length < 25)
            {
                continue;
            }

            var recommendations = section.KeyPoints
                .Where(point =>
                    point.Contains("recommend", StringComparison.OrdinalIgnoreCase) ||
                    point.Contains("dose", StringComparison.OrdinalIgnoreCase) ||
                    point.Contains("mg", StringComparison.OrdinalIgnoreCase) ||
                    point.Contains("not recommended", StringComparison.OrdinalIgnoreCase))
                .Take(5)
                .ToArray();

            if (recommendations.Length == 0)
            {
                continue;
            }

            rules.Add(new ProtocolCandidateRuleDto(
                section.Title,
                $"{section.Title} pathway",
                "TO_BE_MAPPED",
                [
                    "Map diagnosisCode to a local Disease.Code before import.",
                    $"Use source section: {section.Title}",
                    "Add patient-specific criteria from the reviewed protocol text."
                ],
                recommendations,
                Preview(evidence, 500),
                0.62));
        }

        return rules.Take(40).ToArray();
    }

    private static ProtocolAnswerSheetDto BuildAnswerSheet(
        string title,
        string? protocolCode,
        int? sourceYear,
        IReadOnlyList<ProtocolExtractedSectionDto> sections,
        IReadOnlyList<string> keyPoints,
        IReadOnlyList<ProtocolCandidateRuleDto> candidateRules,
        string rawText)
    {
        var keySections = Flatten(sections)
            .Select(section => section.Title)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(18)
            .ToArray();

        var questions = keySections
            .Where(title => !title.Equals("References", StringComparison.OrdinalIgnoreCase))
            .Take(10)
            .Select(sectionTitle => $"What criteria and recommendations apply under '{sectionTitle}'?")
            .ToArray();

        var safetySignals = SplitSentences(rawText)
            .Where(sentence =>
                sentence.Contains("allerg", StringComparison.OrdinalIgnoreCase) ||
                sentence.Contains("pregnan", StringComparison.OrdinalIgnoreCase) ||
                sentence.Contains("renal", StringComparison.OrdinalIgnoreCase) ||
                sentence.Contains("hepatic", StringComparison.OrdinalIgnoreCase) ||
                sentence.Contains("contraindicat", StringComparison.OrdinalIgnoreCase) ||
                sentence.Contains("avoid", StringComparison.OrdinalIgnoreCase) ||
                sentence.Contains("not recommended", StringComparison.OrdinalIgnoreCase))
            .Select(CleanLine)
            .Where(sentence => sentence.Length is > 20 and < 300)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(12)
            .ToArray();

        return new ProtocolAnswerSheetDto(
            title,
            protocolCode,
            sourceYear,
            keyPoints.FirstOrDefault() ?? "Review the extracted hierarchy and convert approved sections into local protocol rules.",
            $"Extracted from {sections.Count} top-level section(s). Use local clinical review before activation.",
            keySections,
            questions,
            candidateRules,
            safetySignals,
            [
                "Confirm source authority, version, publication year, and local applicability.",
                "Map each extracted condition to an existing Disease.Code or create a reviewed disease entry.",
                "Convert approved candidate rules into Rule Engine JSON as Draft.",
                "Add test cases for common, high-risk, renal/hepatic, allergy, pregnancy, and no-match scenarios.",
                "Activate only after pharmacist / ID reviewer approval."
            ]);
    }

    private static string BuildProtocolSummary(
        string title,
        string? protocolCode,
        int? sourceYear,
        int pageCount,
        IReadOnlyList<ProtocolExtractedSectionDto> sections,
        IReadOnlyList<string> keyPoints)
    {
        var summaryLines = new List<string>
        {
            $"Protocol: {title}",
            protocolCode is null ? "Code: not detected" : $"Code: {protocolCode}",
            sourceYear is null ? "Source year: not detected" : $"Source year: {sourceYear}",
            $"Pages analyzed: {pageCount}",
            $"Top-level sections: {sections.Count}"
        };

        if (keyPoints.Count > 0)
        {
            summaryLines.Add("Key extracted points:");
            summaryLines.AddRange(keyPoints.Take(6).Select(point => $"- {point}"));
        }

        return string.Join(Environment.NewLine, summaryLines);
    }

    private static string BuildDraftRuleEngineJson(
        string? protocolCode,
        IReadOnlyList<ProtocolCandidateRuleDto> candidateRules)
    {
        var draft = new
        {
            protocolCode = protocolCode ?? "TO_BE_ASSIGNED",
            protocolVersion = "draft-from-pdf",
            diagnosisCode = "TO_BE_MAPPED",
            rules = candidateRules.Take(20).Select(rule => new
            {
                ruleName = rule.RuleName,
                ruleType = "ClinicalSelection",
                conditions = rule.SuggestedConditions.Select(condition => new
                {
                    field = "reviewNote",
                    @operator = "contains",
                    value = condition,
                    logicGroup = "manual-review"
                }),
                recommendation = new
                {
                    drug = "TO_BE_EXTRACTED_OR_REVIEWED",
                    dose = "TO_BE_REVIEWED",
                    frequency = "TO_BE_REVIEWED",
                    duration = "TO_BE_REVIEWED",
                    route = "TO_BE_REVIEWED",
                    drugClass = "TO_BE_REVIEWED",
                    therapyLine = "Draft"
                },
                source = new
                {
                    sectionTitle = rule.SectionTitle,
                    evidenceText = rule.EvidenceText
                },
                aiConfidence = rule.Confidence,
                status = "Draft"
            })
        };

        return JsonSerializer.Serialize(draft, JsonOptions);
    }

    private static string BuildStoredCorpus(IEnumerable<string?> sectionContents, IEnumerable<ClinicalRx.Domain.Rules.ClinicalRule> rules)
    {
        var values = new List<string>();
        values.AddRange(sectionContents.Where(value => !string.IsNullOrWhiteSpace(value))!);

        foreach (var rule in rules)
        {
            values.Add(rule.RuleName);
            values.Add(rule.DiagnosisCode);
            values.Add(rule.SourceSectionTitle ?? string.Empty);
            values.Add(rule.EvidenceText ?? string.Empty);
            values.AddRange(rule.Conditions.Select(condition => $"{condition.Field} {condition.Operator} {condition.Value}"));
            values.AddRange(rule.Recommendations.Select(recommendation =>
                $"{recommendation.DrugName} {recommendation.DrugClass} {recommendation.Dose} {recommendation.Frequency} {recommendation.Duration} {recommendation.Route} {recommendation.TherapyLine}"));
        }

        return CleanLine(string.Join(" ", values));
    }

    private static IReadOnlyList<AuditStatement> ExtractAuditStatements(IReadOnlyList<PageText> pages)
    {
        var statements = new List<AuditStatement>();

        foreach (var page in pages)
        {
            var text = RemoveRepeatingHeader(page.Text);
            foreach (var sentence in SplitSentences(text))
            {
                var cleaned = CleanLine(sentence);
                if (cleaned.Length is < 55 or > 520 ||
                    IsDocumentChrome(cleaned) ||
                    cleaned.Contains("references", StringComparison.OrdinalIgnoreCase) ||
                    cleaned.Contains("contributors", StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                if (ContainsClinicalSignal(cleaned) || AuditCriticalTerms.Any(term => cleaned.Contains(term, StringComparison.OrdinalIgnoreCase)))
                {
                    statements.Add(new AuditStatement(page.Number, cleaned));
                }
            }
        }

        return statements
            .DistinctBy(statement => NormalizeForCompare(statement.Text))
            .Take(180)
            .ToArray();
    }

    private static double TextCoverage(string source, string storedCorpus)
    {
        var normalizedSource = NormalizeForCompare(source);
        var normalizedStored = NormalizeForCompare(storedCorpus);
        if (normalizedSource.Length == 0 || normalizedStored.Length == 0)
        {
            return 0;
        }

        if (normalizedStored.Contains(normalizedSource, StringComparison.Ordinal))
        {
            return 1;
        }

        var sourceTokens = TokenizeForAudit(normalizedSource).ToArray();
        if (sourceTokens.Length == 0)
        {
            return 0;
        }

        var storedTokens = TokenizeForAudit(normalizedStored).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var matched = sourceTokens.Count(storedTokens.Contains);
        return matched / (double)sourceTokens.Length;
    }

    private static IEnumerable<string> TokenizeForAudit(string text)
        => Regex.Matches(text, @"[a-z0-9][a-z0-9\-/%]*")
            .Select(match => match.Value)
            .Where(token => token.Length > 2 && !StopWords.Contains(token))
            .Distinct(StringComparer.OrdinalIgnoreCase);

    private static string NormalizeForCompare(string text)
    {
        var lower = text.ToLowerInvariant()
            .Replace("µ", "u")
            .Replace("μ", "u")
            .Replace("â‰¥", ">=")
            .Replace("â‰¤", "<=")
            .Replace("ïƒ˜", " ")
            .Replace("ï‚·", " ");
        return Regex.Replace(lower, @"[^a-z0-9<>=/%\-\s]+", " ");
    }

    private static string BestStoredSnippet(string sourceStatement, string storedCorpus)
    {
        var sourceTokens = TokenizeForAudit(NormalizeForCompare(sourceStatement)).Take(12).ToArray();
        var storedSentences = SplitSentences(storedCorpus)
            .Where(sentence => sentence.Length > 30)
            .Select(sentence => new
            {
                Sentence = sentence,
                Score = sourceTokens.Count(token => sentence.Contains(token, StringComparison.OrdinalIgnoreCase))
            })
            .OrderByDescending(item => item.Score)
            .FirstOrDefault();

        return storedSentences is null || storedSentences.Score == 0
            ? "No close stored text found."
            : Preview(storedSentences.Sentence, 260);
    }

    private static string SeverityForCoverage(double coverage, string statement)
    {
        if (AuditCriticalTerms.Any(term => statement.Contains(term, StringComparison.OrdinalIgnoreCase)) && coverage < 0.45)
        {
            return "High";
        }

        return coverage < 0.35 ? "High" : "Medium";
    }

    private static string RuleAuditStatus(double sourceMatch, string evidence)
    {
        if (string.IsNullOrWhiteSpace(evidence))
        {
            return "Missing evidence";
        }

        return sourceMatch switch
        {
            >= 0.72 => "Source aligned",
            >= 0.45 => "Needs review",
            _ => "Weak source match"
        };
    }

    private static string ReviewStatus(double coveragePercent, IReadOnlyList<ProtocolAuditFindingDto> findings)
    {
        if (findings.Any(finding => finding.Severity == "High"))
        {
            return "Needs clinical review";
        }

        return coveragePercent switch
        {
            >= 85 => "Ready for approval",
            >= 65 => "Needs targeted review",
            _ => "Needs full audit"
        };
    }

    private static IEnumerable<ProtocolExtractedSectionDto> Flatten(IEnumerable<ProtocolExtractedSectionDto> sections)
    {
        foreach (var section in sections)
        {
            yield return section;
            foreach (var child in Flatten(section.Children))
            {
                yield return child;
            }
        }
    }

    private static IReadOnlyList<string> ToLogicalLines(string text)
    {
        var normalized = text
            .Replace("\r", "\n")
            .Replace("", "\n- ")
            .Replace("•", "\n- ");

        normalized = Regex.Replace(normalized, @"\s{3,}", "\n");
        normalized = Regex.Replace(normalized, @"(?<=[a-z0-9\)])\s+(?=[A-Z][A-Z\s/&,-]{8,})", "\n");

        return normalized
            .Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(CleanLine)
            .Where(line => line.Length > 0)
            .ToArray();
    }

    private static IEnumerable<string> SplitSentences(string text)
    {
        var normalized = Regex.Replace(text, @"\s+", " ");
        return Regex.Split(normalized, @"(?<=[.!?])\s+|(?<=;)\s+|(?<=:)\s+(?=[A-Z])")
            .Select(CleanLine)
            .Where(sentence => sentence.Length > 0);
    }

    private static bool IsHeadingCandidate(string line)
    {
        var cleaned = NormalizeHeading(line);
        if (cleaned.Length is < 3 or > 120)
        {
            return false;
        }

        if (IsDocumentChrome(cleaned) || Regex.IsMatch(cleaned, @"^\d+$"))
        {
            return false;
        }

        if (Regex.IsMatch(cleaned, @"^\d+(\.\d+){0,4}\.?\s+[\p{L}A-Z]"))
        {
            return true;
        }

        var lower = cleaned.ToLowerInvariant();
        var hasSectionKeyword = SectionKeywords.Any(keyword => lower.Contains(keyword));
        var words = Regex.Matches(cleaned, @"[\p{L}A-Za-z]+").Select(match => match.Value).ToArray();
        if (words.Length is < 1 or > 14)
        {
            return false;
        }

        var letters = new string(cleaned.Where(char.IsLetter).ToArray());
        var uppercaseRatio = letters.Length == 0
            ? 0
            : letters.Count(char.IsUpper) / (double)letters.Length;

        if (uppercaseRatio > 0.75 && words.Length >= 2)
        {
            return true;
        }

        return hasSectionKeyword && words.Length <= 10 && !cleaned.EndsWith(".", StringComparison.Ordinal);
    }

    private static int HeadingLevel(string line)
    {
        var match = Regex.Match(line, @"^(?<num>\d+(\.\d+){0,4})");
        if (!match.Success)
        {
            return 1;
        }

        return match.Groups["num"].Value.Count(ch => ch == '.') + 1;
    }

    private static bool IsDocumentChrome(string line)
    {
        var lower = line.ToLowerInvariant();
        return lower.StartsWith("guidance title:", StringComparison.Ordinal) ||
               lower.StartsWith("code:", StringComparison.Ordinal) ||
               lower.StartsWith("version", StringComparison.Ordinal) ||
               lower == "guidance" ||
               lower == "contents" ||
               lower.Contains("page intentionally blank");
    }

    private static bool ContainsClinicalSignal(string value)
    {
        var lower = value.ToLowerInvariant();
        return ClinicalTerms.Any(term => lower.Contains(term));
    }

    private static int CountWords(string text)
        => Regex.Matches(text, @"[\p{L}\p{N}][\p{L}\p{N}/\-]*").Count;

    private static string CleanText(string text)
        => Regex.Replace(text, @"[ \t]+", " ").Trim();

    private static string RemoveRepeatingHeader(string text)
        => Regex.Replace(
            text,
            @"\b\d*\s*Guidance title:.*?Version\s*/year:.*?Guidance\s*",
            " ",
            RegexOptions.IgnoreCase);

    private static string RemoveTableOfContentsEntries(string text, IReadOnlyList<string> headings)
    {
        var cleaned = text;
        foreach (var heading in headings.OrderByDescending(heading => heading.Length))
        {
            cleaned = Regex.Replace(
                cleaned,
                $@"\b{Regex.Escape(heading)}\s*\.{{5,}}\s*\d{{1,3}}\b",
                " ",
                RegexOptions.IgnoreCase);
        }

        return cleaned;
    }

    private static string CleanLine(string line)
        => Regex.Replace(line, @"\s+", " ").Trim();

    private static string NormalizeHeading(string line)
    {
        var withoutLeaders = Regex.Replace(line, @"\.{3,}\s*\d*\s*$", string.Empty);
        var withoutPageNumber = Regex.Replace(withoutLeaders, @"\s+\d{1,3}$", string.Empty);
        return CleanLine(withoutPageNumber).Trim(':', '-', ' ');
    }

    private static string NormalizeTitle(string title)
        => Preview(CleanLine(title), 180).Trim('.', '-', ' ');

    private static string Preview(string text, int maxLength)
    {
        var cleaned = CleanLine(text);
        return cleaned.Length <= maxLength
            ? cleaned
            : cleaned[..maxLength].TrimEnd() + "...";
    }

    private sealed record PageText(int Number, string Text);

    private sealed record AuditStatement(int PageNumber, string Text);

    private sealed class MutableSection(string title, int level, int pageStart)
    {
        public string Title { get; } = title;
        public int Level { get; } = level;
        public int PageStart { get; } = pageStart;
        public int PageEnd { get; private set; } = pageStart;
        public List<string> Lines { get; } = [];

        public void AddLine(string line, int pageNumber)
        {
            Lines.Add(line);
            PageEnd = Math.Max(PageEnd, pageNumber);
        }

        public ProtocolExtractedSectionDto ToDto()
        {
            var content = string.Join(" ", Lines);
            return new ProtocolExtractedSectionDto(
                Title,
                Level,
                PageStart,
                PageEnd,
                Preview(content, 900),
                ExtractKeyPoints(content, 8),
                []);
        }
    }

    private sealed class SectionNode(ProtocolExtractedSectionDto section)
    {
        public ProtocolExtractedSectionDto Section { get; } = section;
        public List<SectionNode> Children { get; } = [];

        public ProtocolExtractedSectionDto ToDto()
            => Section with { Children = Children.Select(child => child.ToDto()).ToArray() };
    }
}
