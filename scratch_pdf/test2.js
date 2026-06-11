const fs = require('fs');
// Mocking the catalog

const proceduresByProtocolCode = {
  'SAP-SG-2022': [
    { section: '4.4. Hepatobiliary Surgery', code: 'SURG_BILIARY_TRACT', displayName: 'Biliary tract surgery', aliases: ['cholecystectomy', 'biliary surgery'] },
  ],
  'SAP-EG-2022': [
    { section: 'Gastrointestinal', code: 'SURG_BILIARY_TRACT', displayName: 'Biliary Open or Laparoscopic Procedures - high risk', aliases: ['biliary surgery high risk'] },
  ]
};

function procedureToDisease(procedure, index, protocolCode) {
  return {
  id: `local-${protocolCode}-${procedure.code}-${index}`,
  code: procedure.code,
  displayName: procedure.displayName,
  specialty: 'Surgical Prophylaxis',
  isActive: true,
  aliases: ['surgical prophylaxis', protocolCode, procedure.section, ...(procedure.aliases ?? [])],
  };
}

function searchSurgicalProphylaxisDiseases(query, protocolCodes) {
  const candidateProtocolCodes = protocolCodes === undefined || protocolCodes === null
    ? ['SAP-SG-2022']
    : protocolCodes;
  const diseases = candidateProtocolCodes.flatMap((protocolCode) =>
    (proceduresByProtocolCode[protocolCode] ?? []).map((procedure, index) =>
      procedureToDisease(procedure, index, protocolCode),
    ),
  );
  const normalized = query.trim().toLowerCase();
  if (!normalized) return diseases;

  return diseases.filter((disease) =>
    [disease.code, disease.displayName, disease.specialty, ...disease.aliases]
      .some((value) => value.toLowerCase().includes(normalized))
  );
}

const res = searchSurgicalProphylaxisDiseases('', ['SAP-EG-2022']);
console.log('localSurgicalDiseases', res);

function getSurgicalProcedureCodeSet(protocolCodes) {
  if (!protocolCodes) return null;

  const allowed = new Set();
  for (const protocolCode of protocolCodes) {
    for (const procedure of proceduresByProtocolCode[protocolCode] ?? []) {
      allowed.add(procedure.code.toUpperCase());
    }
  }

  return allowed;
}

const allowedSurgicalCodes = getSurgicalProcedureCodeSet(['SAP-EG-2022']);
console.log('allowedSurgicalCodes', Array.from(allowedSurgicalCodes));

const isAllowedSurgicalDisease = (disease) =>
  !allowedSurgicalCodes || allowedSurgicalCodes.has(disease.code.toUpperCase());

// Now API returns the Singapore disease
const diseases = [
  { code: 'SURG_BILIARY_TRACT', displayName: 'Biliary tract surgery (API)', specialty: 'Surgical Prophylaxis' }
];

const apiSurgicalDiseases = diseases
  .filter((disease) => disease.specialty.toLowerCase() === 'surgical prophylaxis')
  .filter(isAllowedSurgicalDisease);

const byCode = new Map();
const includeLocalSurgical = true;
const localItems = includeLocalSurgical ? res.filter(isAllowedSurgicalDisease) : [];
for (const disease of [...apiSurgicalDiseases, ...localItems]) {
  byCode.set(disease.code, disease);
}

const visibleDiseases = Array.from(byCode.values());
console.log('visibleDiseases', visibleDiseases);

function getSurgicalProcedureSection(code, protocolCodes) {
  const normalizedCode = code.toUpperCase();
  const surgicalProtocolCodes = ['SAP-SG-2022', 'SAP-EG-2022'];
  const candidateProtocolCodes = protocolCodes?.length ? protocolCodes : surgicalProtocolCodes;

  for (const protocolCode of candidateProtocolCodes) {
    const procedure = proceduresByProtocolCode[protocolCode]?.find((item) => item.code.toUpperCase() === normalizedCode);
    if (procedure) return procedure.section;
  }

  return null;
}

const section = getSurgicalProcedureSection('SURG_BILIARY_TRACT', ['SAP-EG-2022']);
console.log('section', section);

