const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'src', 'ClinicalRx.Api', 'data', 'clinicalrx-db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const guideline = db.Guidelines.find((item) => item.Code === 'SAP-EG-2022');

if (!guideline) {
  throw new Error('SAP-EG-2022 guideline not found.');
}

const expected = [
  ['SURG_EG_NEONATE_BILIARY_CHOLODOCHAL', /one dose of cefazolin/i, /single dose/i],
  ['SURG_EG_NEONATE_NO_PROPHYLAXIS', /not recommended/i, /NA/i],
  ['SURG_EG_NEONATE_CONGENITAL_DIAPHRAGMATIC_HERNIA', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_DUODENAL_ATRESIA', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_GASTROSTOMY_TUBE', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_NISSEN_FUNDOPLICATION', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_LIVER_BIOPSY', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_HEAD_NECK', /one dose of cefazolin/i, /single dose/i],
  ['SURG_EG_NEONATE_JEJUNAL_ILEAL_ATRESIA', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_EA_TEF', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_HIRSCHPRUNG', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_OSTOMY_CLOSURE', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_PSARP', /cefazolin\/metronidazole.*piperacillin\/tazobactam.*cefoxitin/i, /24-48 hours/i],
  ['SURG_EG_NEONATE_CARDIAC', /^cefazolin$/i, /neonatal cardiac/i],
];

const rules = db.ClinicalRules.filter((rule) => rule.GuidelineId === guideline.Id);
const failures = [];

for (const [code, drugPattern, durationPattern] of expected) {
  const rule = rules.find((item) => item.DiagnosisCode === code);
  const recommendation = rule?.Recommendations?.[0];

  if (!recommendation) {
    failures.push(`${code}: missing recommendation`);
    continue;
  }

  if (!drugPattern.test(recommendation.DrugName || '')) {
    failures.push(`${code}: unexpected regimen "${recommendation.DrugName}"`);
  }

  if (!durationPattern.test(recommendation.Duration || '')) {
    failures.push(`${code}: unexpected duration "${recommendation.Duration}"`);
  }
}

if (failures.length > 0) {
  console.error('Egyptian SAP neonate audit failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Egyptian SAP neonate audit passed (${expected.length} checks).`);
