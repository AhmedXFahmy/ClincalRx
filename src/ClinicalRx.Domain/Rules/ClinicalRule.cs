using ClinicalRx.Domain.Common;

namespace ClinicalRx.Domain.Rules;

public sealed class ClinicalRule : BaseEntity
{
    public Guid GuidelineId { get; set; }
    public Guid? GuidelineSectionId { get; set; }
    public string RuleName { get; set; } = default!;
    public string DiagnosisCode { get; set; } = default!;
    public RuleType RuleType { get; set; } = RuleType.ClinicalSelection;
    public int Priority { get; set; } = 100;
    public bool IsActive { get; set; }
    public bool StopOnMatch { get; set; }
    public bool IsOverride { get; set; }
    public RuleStatus Status { get; set; } = RuleStatus.Draft;
    public string? SourceSectionTitle { get; set; }
    public string? EvidenceText { get; set; }
    public double? AiConfidence { get; set; }
    public List<RuleCondition> Conditions { get; set; } = [];
    public List<TherapyRecommendation> Recommendations { get; set; } = [];
}
