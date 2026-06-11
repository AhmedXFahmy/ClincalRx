const fs = require('fs');

const scope = {
  guidelineId: null,
  title: 'National Guidance for Antimicrobial Prophylaxis in Surgery (Egypt)',
  guidelineIds: null,
  selectedProtocols: [
    {
      id: 'some-uuid',
      code: 'SAP-EG-2022',
      title: 'National Guidance for Antimicrobial Prophylaxis in Surgery (Egypt)'
    }
  ]
};

const guidelines = [
  {
    id: 'some-uuid',
    code: 'SAP-EG-2022',
    title: 'National Guidance for Antimicrobial Prophylaxis in Surgery (Egypt)',
    status: 'Active'
  }
];

function getSelectedProtocolRefs(scope) {
  if (Array.isArray(scope.selectedProtocols)) {
    return scope.selectedProtocols.filter((item) => item.id && item.title);
  }
  return null;
}

function getKnownSurgicalProtocolCode(ref) {
  const raw = `${ref.code ?? ''} ${ref.id ?? ''} ${ref.title ?? ''}`.toUpperCase();
  if (raw.includes('SAP-SG-2022') || raw.includes('SINGAPORE')) return 'SAP-SG-2022';
  if (raw.includes('SAP-EG-2022') || raw.includes('EGYPT')) return 'SAP-EG-2022';
  return null;
}

function getKnownSurgicalProtocolCodes(refs) {
  if (!refs) return null;
  return Array.from(
    new Set(
      refs
        .map(getKnownSurgicalProtocolCode)
        .filter((code) => Boolean(code)),
    ),
  );
}

const refs = getSelectedProtocolRefs(scope);
console.log('refs', refs);

const enrichedRefs = refs.map((ref) => {
  return guidelines.find(g => g.id === ref.id) ?? ref;
});
console.log('enrichedRefs', enrichedRefs);

const codes = getKnownSurgicalProtocolCodes(enrichedRefs);
console.log('codes', codes);
