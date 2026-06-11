const fs = require('fs');
const oldFile = "d:/Ahmed project/Clincal by codex/المشروع/src/ClinicalRx.Infrastructure/Persistence/NonSurgicalAntimicrobialProphylaxisSeedData.cs";
const newFile = "d:/Ahmed project/Clincal by codex/المشروع/scratch_pdf/CsharpRules.txt";

const oldContent = fs.readFileSync(oldFile, 'utf8');
const newContent = fs.readFileSync(newFile, 'utf8');

const startIdx = oldContent.indexOf("    private static IReadOnlyList<ClinicalRule> CreateRules(Guideline guideline)");
const endIdx = oldContent.indexOf("    private static Disease CreateConditionDisease(");

if (startIdx >= 0 && endIdx > startIdx) {
    const before = oldContent.substring(0, startIdx);
    const after = oldContent.substring(endIdx);
    fs.writeFileSync(oldFile, before + newContent + "\n" + after);
    console.log("Replacement successful.");
} else {
    console.log("Could not find start or end index.");
}
