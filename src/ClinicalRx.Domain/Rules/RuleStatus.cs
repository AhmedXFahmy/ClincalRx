namespace ClinicalRx.Domain.Rules;

public enum RuleStatus
{
    Draft = 0,
    NeedsReview = 1,
    Approved = 2,
    Active = 3,
    Archived = 4
}

public enum RuleType
{
    ClinicalSelection = 0,
    RenalDoseAdjustment = 1,
    HepaticDoseAdjustment = 2,
    Safety = 3,
    Alternative = 4
}

public enum ImportStatus
{
    PendingReview = 0,
    Accepted = 1,
    Rejected = 2
}
