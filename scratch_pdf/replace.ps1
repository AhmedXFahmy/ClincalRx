$oldFile = "d:\Ahmed project\Clincal by codex\المشروع\src\ClinicalRx.Infrastructure\Persistence\NonSurgicalAntimicrobialProphylaxisSeedData.cs"
$newFile = "d:\Ahmed project\Clincal by codex\المشروع\scratch_pdf\CsharpRules.txt"
$oldContent = Get-Content $oldFile -Raw
$newContent = Get-Content $newFile -Raw

$startIdx = $oldContent.IndexOf("    private static IReadOnlyList<ClinicalRule> CreateRules(Guideline guideline)")
$endIdx = $oldContent.IndexOf("    private static Disease CreateConditionDisease(")

if ($startIdx -ge 0 -and $endIdx -gt $startIdx) {
    $before = $oldContent.Substring(0, $startIdx)
    $after = $oldContent.Substring($endIdx)
    Set-Content $oldFile -Value ($before + $newContent + "`n" + $after)
    Write-Host "Replacement successful."
} else {
    Write-Host "Could not find start or end index."
}
