import { surgicalProcedureRecommendations } from './surgicalProphylaxisRecommendations';

export type ReferenceStatus = 'Active' | 'Needs review' | 'Archived';
export type ReferenceType = 'Guideline' | 'Custom Hospital Protocol' | 'Drug Reference' | 'Local Policy';

export type ReferenceSource = {
  id: string;
  title: string;
  referenceType: ReferenceType;
  clinicalCategory: string;
  organization: string;
  country: string;
  publicationDate: string;
  sourceYear: number;
  version: string;
  sourceUrl: string;
  pdfFileName: string;
  pdfUrl: string;
  linkedProtocolCodes: string[];
  usedIn: string[];
  status: ReferenceStatus;
  lastReviewedAt: string;
  notes: string;
};

const surgicalSections = Array.from(
  new Set(surgicalProcedureRecommendations.map((procedure) => procedure.section.replace(/^4\.\d+\.\s*/, ''))),
);

export const referenceSources: ReferenceSource[] = [
  {
    id: 'ref-sap-sg-2022',
    title: 'National Surgical Antibiotic Prophylaxis Guideline (Singapore)',
    referenceType: 'Guideline',
    clinicalCategory: 'Surgical Prophylaxis',
    organization: 'National Antimicrobial Stewardship Expert Panel / NCID Singapore',
    country: 'Singapore',
    publicationDate: '01 Sep 2022',
    sourceYear: 2022,
    version: '2022',
    sourceUrl: 'https://www.ncid.sg/Health-Professionals/Documents/NationalSAPGuidelineSingapore.pdf',
    pdfFileName: 'NationalSAPGuidelineSingapore.pdf',
    pdfUrl: 'https://www.ncid.sg/Health-Professionals/Documents/NationalSAPGuidelineSingapore.pdf',
    linkedProtocolCodes: ['SAP-SG-2022'],
    usedIn: surgicalSections,
    status: 'Active',
    lastReviewedAt: '08 May 2026',
    notes: `${surgicalProcedureRecommendations.length} surgical prophylaxis procedures are mapped from this reference.`,
  },
  {
    id: 'ref-sap-eg-2022',
    title: 'National Guidance for Antimicrobial Prophylaxis in Surgery (Egypt)',
    referenceType: 'Guideline',
    clinicalCategory: 'Surgical Prophylaxis',
    organization: 'Egyptian Drug Authority / Central Administration of Pharmaceutical Care',
    country: 'Egypt',
    publicationDate: '01 Dec 2022',
    sourceYear: 2022,
    version: '1.0',
    sourceUrl: 'https://edaegypt.gov.eg/media/42tfsvm4/2-national-guidance-for-antimicrobial-prophylaxis-in-surgery_3.pdf',
    pdfFileName: '2-national-guidance-for-antimicrobial-prophylaxis-in-surgery_3.pdf',
    pdfUrl: 'https://edaegypt.gov.eg/media/42tfsvm4/2-national-guidance-for-antimicrobial-prophylaxis-in-surgery_3.pdf',
    linkedProtocolCodes: ['SAP-EG-2022'],
    usedIn: [
      'Cardiothoracic',
      'Gastrointestinal',
      'Urologic and Endo-urologic',
      'Gynecological',
      'Head and Neck and Neurosurgery',
      'Orthopedic',
      'Vascular',
      'Plastic',
      'Ophthalmic',
      'Neonatal Surgical Prophylaxis',
    ],
    status: 'Active',
    lastReviewedAt: '09 May 2026',
    notes: 'Egyptian EDA surgical prophylaxis protocol mapped as a selectable secondary surgical prophylaxis guideline.',
  },
  {
    id: 'ref-nsap-eda-2023',
    title: 'National Guidance for Non-Surgical Antimicrobial Prophylaxis',
    referenceType: 'Guideline',
    clinicalCategory: 'Non-Surgical Antimicrobial Prophylaxis',
    organization: 'Egyptian Drug Authority / Central Administration of Pharmaceutical Care',
    country: 'Egypt',
    publicationDate: '01 Jan 2023',
    sourceYear: 2023,
    version: '1.0',
    sourceUrl: 'https://edaegypt.gov.eg/media/2exgmxed/8-national-guidance-for-non-surgical-antimicrobial-prophylaxis_33.pdf',
    pdfFileName: '8-national-guidance-for-non-surgical-antimicrobial-prophylaxis_33.pdf',
    pdfUrl: 'https://edaegypt.gov.eg/media/2exgmxed/8-national-guidance-for-non-surgical-antimicrobial-prophylaxis_33.pdf',
    linkedProtocolCodes: ['NSAP-EDA-2023'],
    usedIn: [
      'Cardiac Conditions',
      'Cancer Related Infections',
      'Solid Organ Transplant / Immunocompromised Patients',
      'Pre Exposure Prophylaxis',
      'Post Exposure Prophylaxis',
      'Dermatological Condition',
      'Hepatic Conditions',
      'Genitourinary & Dialysis',
      'Respiratory Conditions',
      'ICU',
    ],
    status: 'Active',
    lastReviewedAt: '17 May 2026',
    notes: 'Clinically reviewed and activated as an independent non-surgical antimicrobial prophylaxis source.',
  },
];

export const referenceTypes: Array<'All' | ReferenceType> = [
  'All',
  'Guideline',
  'Custom Hospital Protocol',
  'Drug Reference',
  'Local Policy',
];

export const referenceCategories = [
  'All',
  ...Array.from(new Set(referenceSources.map((reference) => reference.clinicalCategory))).sort((a, b) =>
    a.localeCompare(b),
  ),
];
