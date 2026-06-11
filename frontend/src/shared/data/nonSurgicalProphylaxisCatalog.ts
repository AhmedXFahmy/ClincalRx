import type { Disease } from '@/shared/api/types';
import { fuzzyMatch } from '@/shared/utils/fuzzySearch';

type NonSurgicalCondition = {
  section: string;
  code: string;
  displayName: string;
  description?: string;
  aliases?: string[];
};

type NonSurgicalProtocolRef = {
  id?: string | null;
  code?: string | null;
  title?: string | null;
};

const conditions: NonSurgicalCondition[] = [
  {
    section: 'Cardiac Conditions',
    code: 'NSAP_ENDOCARDITIS',
    displayName: 'Endocarditis',
    description: 'Dental procedure prophylaxis for vulnerable cardiac patients.',
    aliases: [
      'infective endocarditis',
      'dental procedure prophylaxis',
      'prosthetic cardiac valve',
      'previous infective endocarditis',
      'congenital heart disease',
    ],
  },
  {
    section: 'Cardiac Conditions',
    code: 'NSAP_RHEUMATIC_FEVER',
    displayName: 'Rheumatic fever',
    description: 'Secondary prophylaxis for documented rheumatic fever or rheumatic heart disease.',
    aliases: ['acute rheumatic fever', 'rheumatic heart disease', 'mitral stenosis'],
  },
  {
    section: 'Cancer Related Infections',
    code: 'NSAP_CHEMO_NEUTROPENIA',
    displayName: 'Chemotherapy induced neutropenia',
    description: 'Antibacterial, antifungal, and antiviral prophylaxis pathways for selected cancer-related neutropenia risks.',
    aliases: ['neutropenia', 'chemotherapy neutropenia', 'acute leukemia', 'HCT', 'HSV', 'VZV'],
  },
  {
    section: 'Cancer Related Infections',
    code: 'NSAP_CMV_HCT',
    displayName: 'Cytomegalovirus (CMV)',
    description: 'CMV surveillance and preemptive antiviral pathway for high-risk HCT patients.',
    aliases: ['CMV', 'cytomegalovirus', 'hematopoietic cell transplant', 'alemtuzumab'],
  },
  {
    section: 'Cancer Related Infections',
    code: 'NSAP_PJP_CANCER',
    displayName: 'Pneumocystis jirovecii (PJP)',
    description: 'PJP prophylaxis for allogeneic HCT, ALL, alemtuzumab, PI3K inhibitors, prolonged corticosteroids, and related risks.',
    aliases: ['PJP', 'pneumocystis jirovecii', 'pneumocystis pneumonia', 'TMP-SMX'],
  },
  {
    section: 'Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients',
    code: 'NSAP_HSV_VZV_SOT',
    displayName: 'Herpes simplex virus (HSV), Varicella-Zoster virus (VZV) Prevention',
    description: 'HSV/VZV prophylaxis considerations for selected solid organ transplant recipients.',
    aliases: ['HSV', 'VZV', 'varicella zoster', 'solid organ transplant', 'SOT'],
  },
  {
    section: 'Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients',
    code: 'NSAP_ASPERGILLUS_SOT',
    displayName: 'Aspergillus',
    description: 'Antifungal prophylaxis considerations during intensified immunosuppression, especially lung transplant.',
    aliases: ['aspergillus', 'lung transplant', 'posaconazole', 'voriconazole'],
  },
  {
    section: 'Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients',
    code: 'NSAP_CANDIDIASIS_SOT',
    displayName: 'Candidiasis',
    description: 'Candida prophylaxis for selected liver, pancreas, small-bowel, and multi-visceral transplant risks.',
    aliases: ['candidiasis', 'candida', 'liver transplant', 'pancreas transplant', 'small bowel transplant'],
  },
  {
    section: 'Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients',
    code: 'NSAP_PCP_IMMUNOCOMPROMISED',
    displayName: 'Pneumocystis pneumonia',
    description: 'Primary prophylaxis pathway for HIV/AIDS, prolonged corticosteroids, and solid organ transplant immunosuppression.',
    aliases: ['PCP', 'PJP', 'HIV', 'AIDS', 'CD4', 'corticosteroids'],
  },
  {
    section: 'Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients',
    code: 'NSAP_COCCIDIOIDES',
    displayName: 'Coccidioides immitis',
    description: 'Prophylaxis considerations for transplant or HIV patients with positive serology and no active infection.',
    aliases: ['coccidioides', 'coccidioidomycosis', 'positive serology'],
  },
  {
    section: 'Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients',
    code: 'NSAP_CMV_SOT',
    displayName: 'Cytomegalovirus (CMV) in solid organ transplant',
    description: 'CMV prophylaxis in high-risk solid organ transplant recipients.',
    aliases: ['CMV', 'cytomegalovirus', 'kidney transplant', 'kidney pancreas transplant'],
  },
  {
    section: 'Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients',
    code: 'NSAP_TOXOPLASMOSIS',
    displayName: 'Toxoplasmosis',
    description: 'Primary and secondary toxoplasmosis prophylaxis in immunocompromised patients.',
    aliases: ['toxoplasma', 'toxoplasmosis', 'AIDS', 'post transplantation'],
  },
  {
    section: 'Solid Organ Transplant / Immunosuppressive Agents / Immunocompromised Patients',
    code: 'NSAP_TB_BIOLOGICS',
    displayName: 'Tuberculosis (TB) before biologics',
    description: 'Latent TB screening and treatment before selected biologic therapies.',
    aliases: ['TB', 'tuberculosis', 'latent TB', 'TNF blockers', 'biologics'],
  },
  {
    section: 'Pre Exposure Prophylaxis',
    code: 'NSAP_PRE_EXPOSURE_INFLUENZA',
    displayName: 'Influenza pre-exposure prophylaxis',
    description: 'Pre-exposure prophylaxis during widespread outbreaks for very high-risk people not protected by vaccination.',
    aliases: ['influenza', 'flu', 'pre exposure'],
  },
  {
    section: 'Pre Exposure Prophylaxis',
    code: 'NSAP_MALARIA',
    displayName: 'Malaria',
    description: 'Pre-travel malaria prophylaxis for travel to malarious areas.',
    aliases: ['malaria', 'travel prophylaxis', 'malarious areas'],
  },
  {
    section: 'Post Exposure Prophylaxis',
    code: 'NSAP_POST_EXPOSURE_INFLUENZA',
    displayName: 'Influenza post-exposure prophylaxis',
    description: 'Post-exposure prophylaxis for high-risk people after clear influenza exposure.',
    aliases: ['influenza', 'flu', 'post exposure'],
  },
  {
    section: 'Post Exposure Prophylaxis',
    code: 'NSAP_MENINGITIS',
    displayName: 'Meningitis exposure prophylaxis',
    description: 'Post-exposure prophylaxis for selected Hib or Neisseria meningitidis close contacts.',
    aliases: ['meningitis', 'Hib', 'haemophilus influenzae', 'neisseria meningitidis', 'close contact'],
  },
  {
    section: 'Post Exposure Prophylaxis',
    code: 'NSAP_PERTUSSIS',
    displayName: 'Pertussis exposure prophylaxis',
    description: 'Post-exposure prophylaxis for household contacts and high-risk exposure groups.',
    aliases: ['pertussis', 'whooping cough', 'household contacts'],
  },
  {
    section: 'Dermatological Condition',
    code: 'NSAP_RECURRENT_CELLULITIS',
    displayName: 'Recurrent cellulitis',
    description: 'Prophylaxis for frequent recurrent erysipelas or cellulitis.',
    aliases: ['cellulitis', 'erysipelas', 'recurrent cellulitis'],
  },
  {
    section: 'Dermatological Condition',
    code: 'NSAP_NON_INFECTED_BURN',
    displayName: 'Non-infected burn',
    description: 'Prophylaxis consideration for severely burned patients requiring mechanical ventilation.',
    aliases: ['burn', 'non infected burn', 'mechanical ventilation'],
  },
  {
    section: 'Hepatic Conditions',
    code: 'NSAP_SCLEROSING_CHOLANGITIS',
    displayName: 'Sclerosing cholangitis',
    description: 'Long-term prophylaxis considerations for recurrent bacterial cholangitis in selected patients.',
    aliases: ['sclerosing cholangitis', 'recurrent cholangitis', 'biliary sepsis'],
  },
  {
    section: 'Hepatic Conditions',
    code: 'NSAP_SBP',
    displayName: 'Spontaneous bacterial peritonitis (SBP)',
    description: 'Primary or secondary SBP prophylaxis in selected patients with ascites and advanced liver disease.',
    aliases: ['SBP', 'spontaneous bacterial peritonitis', 'ascites', 'cirrhosis'],
  },
  {
    section: 'Hepatic Conditions',
    code: 'NSAP_VARICEAL_BLEEDING',
    displayName: 'Variceal bleeding',
    description: 'Short-course prophylaxis for cirrhotic patients with gastrointestinal hemorrhage.',
    aliases: ['variceal bleeding', 'GI hemorrhage', 'cirrhosis'],
  },
  {
    section: 'Hepatic Conditions',
    code: 'NSAP_HEPATIC_ENCEPHALOPATHY',
    displayName: 'Hepatic encephalopathy',
    description: 'Secondary prophylaxis adjunct after recurrent overt hepatic encephalopathy.',
    aliases: ['hepatic encephalopathy', 'HE', 'rifaximin'],
  },
  {
    section: 'Genitourinary & Dialysis',
    code: 'NSAP_RECURRENT_CYSTITIS',
    displayName: 'Recurrent cystitis',
    description: 'Recurrent UTI prophylaxis pathways for non-pregnant and pregnant women.',
    aliases: ['cystitis', 'recurrent UTI', 'urinary tract infection', 'pregnancy'],
  },
  {
    section: 'Genitourinary & Dialysis',
    code: 'NSAP_PERITONEAL_DIALYSIS',
    displayName: 'Peritoneal dialysis (PD)',
    description: 'Systemic, topical, and antifungal prophylaxis considerations around PD catheter care and antibiotic exposure.',
    aliases: ['peritoneal dialysis', 'PD', 'catheter', 'exit site infection'],
  },
  {
    section: 'Respiratory Conditions',
    code: 'NSAP_COPD_BRONCHIECTASIS',
    displayName: 'COPD / Bronchiectasis',
    description: 'Long-term prophylaxis consideration for frequent COPD or bronchiectasis exacerbations.',
    aliases: ['COPD', 'bronchitis', 'bronchiectasis', 'exacerbations'],
  },
  {
    section: 'Respiratory Conditions',
    code: 'NSAP_CYSTIC_FIBROSIS',
    displayName: 'Cystic fibrosis (CF)',
    description: 'Prophylaxis considerations for selected chronic Pseudomonas aeruginosa infection contexts.',
    aliases: ['cystic fibrosis', 'CF', 'pseudomonas aeruginosa'],
  },
  {
    section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
    code: 'NSAP_ENDOTRACHEAL_INTUBATION',
    displayName: 'Endotracheal intubation',
    description: 'ICU prophylaxis guidance around endotracheal intubation and VAP prevention.',
    aliases: ['endotracheal intubation', 'VAP', 'ventilator associated pneumonia'],
  },
  {
    section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
    code: 'NSAP_INTRAVASCULAR_CATHETER',
    displayName: 'Intravascular catheter',
    description: 'ICU guidance around systemic prophylaxis and antimicrobial lock solutions for selected catheter contexts.',
    aliases: ['intravascular catheter', 'CRBSI', 'catheter related bloodstream infection'],
  },
  {
    section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
    code: 'NSAP_ACUTE_PANCREATITIS',
    displayName: 'Acute pancreatitis',
    description: 'ICU guidance on antimicrobial prophylaxis for acute pancreatitis.',
    aliases: ['acute pancreatitis', 'infected necrosis'],
  },
  {
    section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
    code: 'NSAP_CHEST_DRAIN',
    displayName: 'Chest drain insertion',
    description: 'ICU guidance on antibiotic prophylaxis around chest drain insertion.',
    aliases: ['chest drain', 'thoracostomy', 'ICU'],
  },
  {
    section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
    code: 'NSAP_CEREBRAL_INTRAVENTRICULAR_DRAIN',
    displayName: 'Cerebral intraventricular drains',
    description: 'ICU/neurocritical care antimicrobial prophylaxis guidance for cerebral intraventricular drains.',
    aliases: ['cerebral intraventricular drain', 'EVD', 'neurocritical care'],
  },
  {
    section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
    code: 'NSAP_POSTTRAUMATIC_CSF_FISTULAE',
    displayName: 'Posttraumatic cerebrospinal fistulae and skull fractures',
    description: 'ICU guidance for posttraumatic CSF fistulae, basilar skull fractures, and facial fractures.',
    aliases: ['CSF fistula', 'basilar skull fracture', 'facial fracture', 'posttraumatic CSF'],
  },
  {
    section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
    code: 'NSAP_URINARY_CATHETER',
    displayName: 'Urinary Catheter',
    description: 'ICU guidance around urinary catheter prophylaxis and CAUTI risk reduction.',
    aliases: ['urinary catheter', 'CAUTI', 'catheter associated urinary tract infection'],
  },
  {
    section: 'Non Surgical Antimicrobial Prophylaxis at Intensive Care Unit (ICU)',
    code: 'NSAP_MDR_PROPHYLAXIS',
    displayName: 'Prophylaxis against Multidrug Resistant Microorganisms (MDR)',
    description: 'ICU guidance on prophylaxis targeted against multidrug resistant microorganisms.',
    aliases: ['MDR', 'multidrug resistant', 'multidrug resistant microorganisms'],
  },
];

const conditionsByProtocolCode: Record<string, NonSurgicalCondition[]> = {
  'NSAP-EDA-2023': conditions,
};

const nonSurgicalProtocolCodes = Object.keys(conditionsByProtocolCode);

function conditionToDisease(condition: NonSurgicalCondition, index: number, protocolCode: string): Disease {
  return {
    id: `local-${protocolCode}-${condition.code}-${index}`,
    code: condition.code,
    displayName: condition.displayName,
    specialty: 'Non-Surgical Antimicrobial Prophylaxis',
    isActive: true,
    aliases: ['non-surgical prophylaxis', protocolCode, condition.section, ...(condition.aliases ?? [])],
  };
}

export function getKnownNonSurgicalProphylaxisProtocolCode(ref: NonSurgicalProtocolRef): string | null {
  const raw = `${ref.code ?? ''} ${ref.id ?? ''} ${ref.title ?? ''}`.toUpperCase();
  if (raw.includes('NSAP-EDA-2023') || raw.includes('NON-SURGICAL ANTIMICROBIAL PROPHYLAXIS')) {
    return 'NSAP-EDA-2023';
  }

  return null;
}

export function getKnownNonSurgicalProphylaxisProtocolCodes(refs: NonSurgicalProtocolRef[] | null | undefined) {
  if (!refs) return null;

  return Array.from(
    new Set(
      refs
        .map(getKnownNonSurgicalProphylaxisProtocolCode)
        .filter((code): code is string => Boolean(code)),
    ),
  );
}

export function getNonSurgicalProphylaxisConditionCodeSet(protocolCodes: string[] | null | undefined) {
  if (!protocolCodes) return null;

  const allowed = new Set<string>();
  for (const protocolCode of protocolCodes) {
    for (const condition of conditionsByProtocolCode[protocolCode] ?? []) {
      allowed.add(condition.code.toUpperCase());
    }
  }

  return allowed;
}

export function getNonSurgicalProphylaxisConditionSection(
  code: string,
  protocolCodes: string[] | null | undefined,
) {
  const normalizedCode = code.toUpperCase();
  const candidateProtocolCodes = protocolCodes?.length ? protocolCodes : nonSurgicalProtocolCodes;

  for (const protocolCode of candidateProtocolCodes) {
    const condition = conditionsByProtocolCode[protocolCode]?.find((item) => item.code.toUpperCase() === normalizedCode);
    if (condition) return condition.section;
  }

  return null;
}

export function getNonSurgicalProphylaxisConditionDisplayName(
  code: string,
  protocolCodes: string[] | null | undefined,
) {
  const normalizedCode = code.toUpperCase();
  const candidateProtocolCodes = protocolCodes?.length ? protocolCodes : nonSurgicalProtocolCodes;

  for (const protocolCode of candidateProtocolCodes) {
    const condition = conditionsByProtocolCode[protocolCode]?.find((item) => item.code.toUpperCase() === normalizedCode);
    if (condition) return condition.displayName;
  }

  return null;
}

export function getNonSurgicalProphylaxisConditionDescription(
  code: string,
  protocolCodes: string[] | null | undefined,
) {
  const normalizedCode = code.toUpperCase();
  const candidateProtocolCodes = protocolCodes?.length ? protocolCodes : nonSurgicalProtocolCodes;

  for (const protocolCode of candidateProtocolCodes) {
    const condition = conditionsByProtocolCode[protocolCode]?.find((item) => item.code.toUpperCase() === normalizedCode);
    if (condition) return condition.description ?? null;
  }

  return null;
}

export function searchNonSurgicalProphylaxisDiseases(query: string, protocolCodes?: string[] | null) {
  const candidateProtocolCodes = protocolCodes === undefined || protocolCodes === null
    ? ['NSAP-EDA-2023']
    : protocolCodes;
  const diseases = candidateProtocolCodes.flatMap((protocolCode) =>
    (conditionsByProtocolCode[protocolCode] ?? []).map((condition, index) =>
      conditionToDisease(condition, index, protocolCode),
    ),
  );
  if (!query.trim()) return diseases;

  return diseases.filter((disease) =>
    [disease.code, disease.displayName, disease.specialty, ...disease.aliases]
      .some((value) => fuzzyMatch(value, query))
  );
}
