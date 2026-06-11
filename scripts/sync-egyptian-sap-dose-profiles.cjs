const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'src', 'ClinicalRx.Api', 'data', 'clinicalrx-db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const guideline = db.Guidelines.find((item) => item.Code === 'SAP-EG-2022');

if (!guideline) {
  throw new Error('SAP-EG-2022 guideline not found.');
}

const doseProfiles = [
  profile('Ampicillin-sulbactam', ['ampicillin sulbactam', 'ampicillin/sulbactam', 'ampicillin-sulbactam'], '3 g (ampicillin 2 g/sulbactam 1 g)', '50 mg/kg of the ampicillin component', '2 hours', '60 minutes before incision', '3 grams every 6 h up to 3 doses.'),
  profile('Cefuroxime', ['cefuroxime'], '1.5 g', '50 mg/kg', '4 hours', '60 minutes before incision', '1.5 grams /8h up to 2 doses'),
  profile('Cefoxitin', ['cefoxitin'], '2 g', '40 mg/kg', '2 hours', '60 minutes before incision', '2 grams /6h up to 3 doses'),
  profile('Cefotaxime', ['cefotaxime'], '1 gram, 2 g for patients weighing >=120 kg', '50 mg/kg', '3 hours', '60 minutes before incision', ''),
  profile('Fluconazole', ['fluconazole'], '400 mg', '6 mg/kg', '', '60 minutes before incision', ''),
  profile('Gentamicin', ['gentamicin', 'aminoglycoside', 'aminoglycosides'], '5 mg/kg based on dosing weight (single dose). If on dialysis or creatinine clearance >20 ml/min, use 2 mg/kg.', '2.5 mg/kg based on dosing weight', 'Not applicable, but for unusually long procedures, re-dosing may be needed. Surgical prophylaxis should be limited to a single preoperative dose.', '', ''),
  profile('Ciprofloxacin', ['ciprofloxacin', 'cipro'], '400 mg', '10 mg/kg', 'Not applicable', '120 minutes before incision', '400 mg q12h up to 1 dose. EUS-FNA drainage of cystic lesions needs ciprofloxacin up to 3 days after the procedure.'),
  profile('Metronidazole', ['metronidazole'], '500 mg', '15 mg/kg. Neonates weighing <1200 g should receive a single 7.5 mg/kg dose.', '6-8 hours', '60 minutes before incision', '500 mg q8h up to 2 doses. Type III fracture with contamination: use antibiotics for 48 hours after wound closure.'),
  profile('Cefazolin', ['cefazolin'], '2 g, 3 g for patients weighing >=120 kg', '30 mg/kg', '4 hours', '60 minutes before incision', 'Adults: 2 grams /8h up to 2 doses. Neonates and pediatrics: 30 mg/kg/dose; age <=7 days old every 12 hours; age >7 days old every 8 hours. Cardiac surgery closed sternum: discontinue 48 hours after surgery end time. Open sternum: discontinue 24 hours after sternal closure.'),
  profile('Ceftriaxone', ['ceftriaxone'], '2 grams', '', '', '', '2 grams every 24 hours. Type III fractures without gross contamination: use antibiotics for 48 hours or 24 hours after wound closure, whichever is shorter. If contaminated: use antibiotics for 48 hours after wound closure.'),
  profile('Clindamycin', ['clindamycin'], '900 mg', '10 mg/kg', '6 hours', '60 minutes before incision', '900 mg q8h up to 2 doses. Type III fractures without gross contamination: use antibiotics for 48 hours or 24 hours after wound closure, whichever is shorter. If contaminated: use antibiotics for 48 hours after wound closure.'),
  profile('Levofloxacin', ['levofloxacin'], '500 mg', '', '', '120 minutes before incision', '500 mg every 24 hours. Type III fractures without gross contamination: use antibiotics for 48 hours or 24 hours after wound closure, whichever is shorter. If contaminated: use antibiotics for 48 hours after wound closure.'),
  profile('Piperacillin-tazobactam', ['piperacillin tazobactam', 'piperacillin/tazobactam', 'piperacillin-tazobactam'], '3.375 g', 'Infants 2-9 months: 80 mg/kg of the piperacillin component; children >9 months and <=40 kg: 100 mg/kg of the piperacillin component', '2 hours', '60 minutes before incision', '3.375 g q8h extended infusion up to 2 doses. Type III fracture with standing water contamination: use antibiotics for 48 hours after wound closure.'),
  profile('Vancomycin', ['vancomycin'], '15 mg/kg', '15 mg/kg', 'Not applicable, but for unusually long procedures, re-dosing may be needed.', '120 minutes before incision', 'Neonates: 15 mg/kg/dose; age <=7 days old every 12 hours; age >7 days old every 8 hours. Cardiac surgery closed sternum: discontinue 48 hours after surgery end time. Open sternum: discontinue 24 hours after sternal closure.'),
];

const ruleOverrides = {
  SURG_EG_NEONATE_HEAD_NECK: {
    drugName: 'One dose of cefazolin',
    duration: 'Single dose',
    rationale: 'Neonatal Head and Neck Surgeries row: recommended regimen is one dose of cefazolin.',
  },
};

function profile(displayName, aliases, adultDose, pediatricDose, redosingInterval, preoperativeDoseTime, postoperativeRegimen) {
  return { displayName, aliases, adultDose, pediatricDose, redosingInterval, preoperativeDoseTime, postoperativeRegimen };
}

function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/[\u2013\u2014/+\-]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function findDoseProfiles(regimen) {
  const normalizedRegimen = normalize(regimen);
  return doseProfiles
    .map((profile) => {
      const index = Math.min(
        ...profile.aliases
          .map((alias) => normalizedRegimen.indexOf(normalize(alias)))
          .filter((value) => value >= 0),
      );
      return { profile, index };
    })
    .filter((match) => Number.isFinite(match.index))
    .sort((left, right) => left.index - right.index)
    .map((match) => match.profile);
}

function displayValue(value) {
  return value && String(value).trim() ? value : 'Not listed in the extracted EDA dose table';
}

function buildDoseSummary(profiles) {
  return profiles
    .map((item) => `${item.displayName}: adult ${displayValue(item.adultDose)}; pediatric ${displayValue(item.pediatricDose)}`)
    .join(' | ');
}

function buildTimingSummary(profiles) {
  return profiles
    .map((item) => `${item.displayName}: pre-op ${displayValue(item.preoperativeDoseTime)}; re-dose ${displayValue(item.redosingInterval)}`)
    .join(' | ');
}

function buildRationale(profiles) {
  const lines = [
    'Dose profile from EDA table: Recommended Doses and Re-Dosing Intervals for Commonly Used Antimicrobials for Surgical Prophylaxis.',
  ];

  for (const item of profiles) {
    lines.push(
      `${item.displayName}:`,
      `- Adult Dose: ${displayValue(item.adultDose)}`,
      `- Pediatric Dose: ${displayValue(item.pediatricDose)}`,
      `- Re-dosing Interval (from initiation of preoperative dose): ${displayValue(item.redosingInterval)}`,
      `- Preoperative dose time: ${displayValue(item.preoperativeDoseTime)}`,
      `- Dosage regimen if continued after surgery: ${displayValue(item.postoperativeRegimen)}`,
    );
  }

  return lines.join('\n');
}

const rules = db.ClinicalRules.filter((rule) => rule.GuidelineId === guideline.Id);
let updatedRecommendations = 0;

for (const section of guideline.Sections || []) {
  const isNeonate = /neonatal/i.test(section.Title);
  const tableName = isNeonate
    ? 'Surgical prophylaxis antibiotics summary in the most common surgeries in neonates'
    : 'Summary of Antibiotic Use for Surgical Prophylaxis in Adults and Pediatrics';
  const pages = isNeonate ? 'PDF pages 23-24' : 'PDF pages 10-22';
  const procedureCount = rules.filter((rule) => rule.SourceSectionTitle === section.Title).length || 'Mapped';
  section.Content = `${procedureCount} Egyptian EDA surgical prophylaxis procedure group(s) mapped from ${tableName} (${pages}). Dose details are merged from the recommended doses and re-dosing intervals table.`;
}

for (const rule of rules) {
  for (const recommendation of rule.Recommendations || []) {
    const override = ruleOverrides[rule.DiagnosisCode];
    if (override && recommendation.TherapyLineOrder === 1) {
      recommendation.DrugName = override.drugName;
      recommendation.Duration = override.duration;
      recommendation.TherapyLineRationale = override.rationale;
    }

    const profiles = findDoseProfiles(recommendation.DrugName);
    if (profiles.length === 0) continue;

    recommendation.Dose = buildDoseSummary(profiles);
    recommendation.Frequency = buildTimingSummary(profiles);

    const existingRationale = recommendation.TherapyLineRationale || '';
    const baseRationale = existingRationale.split('Dose profile from EDA table:')[0].trim();
    const doseRationale = buildRationale(profiles);
    recommendation.TherapyLineRationale = baseRationale ? `${baseRationale}\n\n${doseRationale}` : doseRationale;
    updatedRecommendations += 1;
  }
}

fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
console.log(`Updated ${updatedRecommendations} SAP-EG-2022 recommendation(s).`);
