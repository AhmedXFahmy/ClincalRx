const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'src', 'ClinicalRx.Api', 'data', 'drugs');
const meta = JSON.parse(fs.readFileSync(path.join(root, 'metadata.json'), 'utf8'));
const index = JSON.parse(fs.readFileSync(path.join(root, 'drug-index.json'), 'utf8'));
const diseases = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    code: 'CAP',
    displayName: 'Community-Acquired Pneumonia',
    icd10Code: 'J18.9',
    specialty: 'Respiratory',
    isActive: true,
    aliases: ['CAP', 'community pneumonia', 'pneumonia'],
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    code: 'COPD_EXACERBATION',
    displayName: 'COPD Exacerbation',
    icd10Code: 'J44.1',
    specialty: 'Respiratory',
    isActive: true,
    aliases: ['COPD', 'AECOPD', 'exacerbation'],
  },
];

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function norm(value) {
  return String(value || '').trim().toLowerCase().replace(/[-_]/g, ' ');
}

function score(item, query) {
  const title = norm(item.title);
  const generic = norm(item.genericName || '');
  const names = (item.names || []).map(norm);
  const classes = (item.classes || []).map(norm);

  if (title === query || generic === query || names.some((name) => name === query)) return 100;
  if (title.startsWith(query) || generic.startsWith(query) || names.some((name) => name.startsWith(query))) return 85;
  if (title.includes(query) || generic.includes(query) || names.some((name) => name.includes(query))) return 65;
  if (classes.some((name) => name.includes(query))) return 35;
  return 0;
}

function searchDiseases(query) {
  const q = norm(query);
  if (!q) return diseases;

  return diseases.filter((disease) => {
    const fields = [disease.code, disease.displayName, disease.specialty, ...disease.aliases].map(norm);
    return fields.some((field) => field.includes(q));
  });
}

function buildRecommendations(input) {
  const allergies = Array.isArray(input.allergies) ? input.allergies.map(norm) : [];
  const hasPenicillinAllergy = allergies.some((item) => item.includes('penicillin'));
  const intent = input.severityFactors?.treatmentIntent || 'empiricalTreatment';
  const setting = input.careSetting || 'outpatient';
  const sectionTitle = setting === 'icu'
    ? 'ICU Treatment'
    : setting === 'inpatient'
      ? 'Inpatient Treatment'
      : 'Outpatient Treatment';

  if (intent === 'surgicalProphylaxis') {
    return [{
      drugName: hasPenicillinAllergy ? 'Vancomycin' : 'Cefazolin',
      dose: 'Protocol dose',
      frequency: 'Per surgical protocol',
      duration: 'Single pre-op dose or local protocol',
      route: 'IV',
      therapyLine: 'Surgical prophylaxis',
      originalDose: null,
      doseAdjustmentReason: input.crCl && Number(input.crCl) < 30 ? 'Renal review required before final prophylaxis dose.' : null,
      sourceGuideline: {
        guidelineId: '33333333-3333-3333-3333-333333333333',
        title: 'Local Antimicrobial Protocol',
        version: 'dev',
        sectionId: '44444444-4444-4444-4444-444444444444',
        sectionTitle: 'Surgical Prophylaxis',
      },
    }];
  }

  if (hasPenicillinAllergy) {
    return [{
      drugName: 'Levofloxacin',
      dose: input.crCl && Number(input.crCl) < 50 ? 'Renal-adjusted protocol dose' : 'Protocol dose',
      frequency: input.crCl && Number(input.crCl) < 50 ? 'Renal-adjusted interval' : 'Daily',
      duration: '5 days or protocol duration',
      route: setting === 'outpatient' ? 'PO' : 'IV/PO',
      therapyLine: intent === 'standardTreatment' ? 'Standard alternative' : 'Empirical alternative',
      originalDose: 'Protocol dose',
      doseAdjustmentReason: input.crCl && Number(input.crCl) < 50 ? 'Adjusted because CrCl is below 50 mL/min.' : null,
      sourceGuideline: {
        guidelineId: '33333333-3333-3333-3333-333333333333',
        title: 'CAP Local Protocol',
        version: 'dev',
        sectionId: '55555555-5555-5555-5555-555555555555',
        sectionTitle,
      },
    }];
  }

  if (setting === 'icu' || setting === 'inpatient') {
    return [
      {
        drugName: 'Ceftriaxone',
        dose: 'Protocol dose',
        frequency: 'Daily',
        duration: 'Per clinical response',
        route: 'IV',
        therapyLine: intent === 'standardTreatment' ? 'Standard first-line' : 'Empirical first-line',
        originalDose: null,
        doseAdjustmentReason: null,
        sourceGuideline: {
          guidelineId: '33333333-3333-3333-3333-333333333333',
          title: 'CAP Local Protocol',
          version: 'dev',
          sectionId: '55555555-5555-5555-5555-555555555555',
          sectionTitle,
        },
      },
      {
        drugName: 'Azithromycin',
        dose: 'Protocol dose',
        frequency: 'Daily',
        duration: 'Per protocol',
        route: 'IV/PO',
        therapyLine: 'Atypical coverage',
        originalDose: null,
        doseAdjustmentReason: null,
        sourceGuideline: {
          guidelineId: '33333333-3333-3333-3333-333333333333',
          title: 'CAP Local Protocol',
          version: 'dev',
          sectionId: '55555555-5555-5555-5555-555555555555',
          sectionTitle,
        },
      },
    ];
  }

  return [{
    drugName: 'Amoxicillin',
    dose: 'Protocol dose',
    frequency: 'Every 8 hours',
    duration: '5 days',
    route: 'PO',
    therapyLine: intent === 'standardTreatment' ? 'Standard first-line' : 'Empirical first-line',
    originalDose: null,
    doseAdjustmentReason: null,
    sourceGuideline: {
      guidelineId: '33333333-3333-3333-3333-333333333333',
      title: 'CAP Local Protocol',
      version: 'dev',
      sectionId: '55555555-5555-5555-5555-555555555555',
      sectionTitle,
    },
  }];
}

function buildEvaluation(input) {
  const disease = diseases.find((item) => norm(item.code) === norm(input.diagnosisCode)) || diseases[0];
  const recommendations = buildRecommendations(input);
  const factors = [
    'diagnosisCode',
    'careSetting',
    'treatmentIntent',
    ...(input.allergies?.length ? ['allergies'] : []),
    ...(input.crCl ? ['crCl'] : []),
  ];

  return {
    evaluationId: '66666666-6666-6666-6666-666666666666',
    diagnosisCode: disease.code,
    diseaseName: disease.displayName,
    guidelineName: recommendations[0].sourceGuideline.title,
    guidelineVersion: recommendations[0].sourceGuideline.version,
    recommendations,
    safetyAlerts: input.allergyStatus === 'hasAllergies'
      ? [{ severity: 'warning', message: `Allergy path applied for: ${(input.allergies || []).join(', ')}` }]
      : [],
    fallbackWarnings: [],
    explanation: {
      whySelected: [
        `Matched ${input.severityFactors?.treatmentIntent || 'empiricalTreatment'} pathway`,
        `Care setting: ${input.careSetting || 'outpatient'}`,
      ],
      rejectedRules: [],
      influencingFactors: factors,
    },
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});

  const url = new URL(req.url, 'http://localhost:5262');

  if (url.pathname === '/health') return send(res, 200, { status: 'healthy' });

  if (url.pathname === '/api/v1/diseases/search') {
    return send(res, 200, searchDiseases(url.searchParams.get('q') || ''));
  }

  if (url.pathname === '/api/v1/evaluations' && req.method === 'POST') {
    try {
      const input = await readJson(req);
      return send(res, 200, buildEvaluation(input));
    } catch (error) {
      return send(res, 400, { error: error instanceof Error ? error.message : 'Invalid request body' });
    }
  }

  if (url.pathname === '/api/v1/drugs/summary') {
    return send(res, 200, {
      count: meta.counts.drugNameRows,
      distinctDrugCount: meta.counts.distinctDrugs,
      genericCount: meta.counts.genericNames,
      monographCount: meta.counts.monographs,
      classCount: meta.counts.classes,
      dataset: meta.about.dataset,
      version: meta.about.version,
      source: meta.source,
      extractedFrom: meta.extractedFrom,
    });
  }

  if (url.pathname === '/api/v1/drugs/search') {
    const query = norm(url.searchParams.get('q') || '');
    const limit = Math.max(1, Math.min(2500, Number(url.searchParams.get('limit') || 40)));
    const results = (query
      ? index
          .map((item) => ({ item, score: score(item, query) }))
          .filter((item) => item.score > 0)
          .sort((left, right) => right.score - left.score || left.item.title.localeCompare(right.item.title))
          .map((item) => item.item)
      : index.slice().sort((left, right) => left.title.localeCompare(right.title))
    ).slice(0, limit);

    return send(res, 200, results);
  }

  if (url.pathname === '/api/v1/drugs/classes') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    return fs.createReadStream(path.join(root, 'classes.json')).pipe(res);
  }

  if (url.pathname === '/api/v1/drugs/sections') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    return fs.createReadStream(path.join(root, 'sections.json')).pipe(res);
  }

  const detailMatch = url.pathname.match(/^\/api\/v1\/drugs\/(\d+)$/);
  if (detailMatch) {
    const file = path.join(root, 'details', `${detailMatch[1]}.json`);
    if (!fs.existsSync(file)) return send(res, 404, { error: 'Not found' });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    return fs.createReadStream(file).pipe(res);
  }

  return send(res, 404, { error: 'Not found' });
});

server.listen(5262, '0.0.0.0', () => {
  console.log('Drug API listening on http://localhost:5262');
});
