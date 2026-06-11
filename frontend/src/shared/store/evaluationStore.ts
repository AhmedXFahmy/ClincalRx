/**
 * evaluationStore.ts
 * Single Source of Truth for all patient form data.
 * Follows: S (single responsibility), L (consistent interface for all Steps)
 */

export type TreatmentIntent = '' | 'surgicalProphylaxis' | 'nonSurgicalProphylaxis' | 'empiricalTreatment' | 'standardTreatment';
export type CareSetting = '' | 'icu' | 'inpatient' | 'outpatient';
export type CaseWorkflowMode = 'fast' | 'clinical';
export type ChildPughClass = 'A' | 'B' | 'C' | 'none';
export type Gender = '' | 'male' | 'female' | 'unknown';
export type PregnancyStatus = '' | 'Not Pregnant' | '1st Trimester' | '2nd Trimester' | '3rd Trimester' | 'Lactating';
export type AgeUnit = '' | 'days' | 'months' | 'years';

/**
 * Complete patient form state — shared across all Wizard Steps (Liskov compliance).
 */
export interface PatientFormData {
  // Step 1 – Diagnosis
  workflowMode: CaseWorkflowMode;
  query: string;
  selectedDiseaseCode: string;
  selectedDiseaseName: string;
  treatmentIntent: TreatmentIntent;
  careSetting: CareSetting;

  // Step 2 – Patient Factors
  age: string;
  ageUnit: AgeUnit;
  weight: string;
  hasObesity: boolean;
  gender: Gender;
  hasRenalImpairment: boolean;
  crCl: string;
  serumCreatinine: string;
  bloodUreaNitrogen: string;
  hasHepaticImpairment: boolean;
  childPughClass: ChildPughClass;

  // Step 2b – Vital Signs (CURB-65)
  respiratoryRate: string;
  systolicBloodPressure: string;
  diastolicBloodPressure: string;
  confusion: boolean;

  // Step 3 – Safety / Allergy
  allergy: string;
  pregnancyStatus: PregnancyStatus;

  // Step 4 – Comorbidities & Medications (comma-separated strings)
  comorbidities: string;
  currentMedications: string;

  // Clinical mode extras
  patientLabel: string;
  patientName: string;
  admissionDate: string;
  infectionSite: string;
}

/**
 * Default initial state for a new evaluation.
 */
export const DEFAULT_PATIENT_FORM: PatientFormData = {
  workflowMode: 'fast',
  query: '',
  selectedDiseaseCode: '',
  selectedDiseaseName: '',
  treatmentIntent: '',
  careSetting: '',

  age: '',
  ageUnit: '',
  weight: '',
  hasObesity: false,
  gender: '',
  hasRenalImpairment: false,
  crCl: '',
  serumCreatinine: '',
  bloodUreaNitrogen: '',
  hasHepaticImpairment: false,
  childPughClass: 'none',

  respiratoryRate: '',
  systolicBloodPressure: '',
  diastolicBloodPressure: '',
  confusion: false,

  allergy: '',
  pregnancyStatus: '',

  comorbidities: '',
  currentMedications: '',

  patientLabel: '',
  patientName: '',
  admissionDate: new Date().toISOString().slice(0, 10),
  infectionSite: '',
};

/**
 * Props interface every Wizard Step must implement — Liskov Substitution compliance.
 * Any step can be swapped with another that implements this interface.
 */
export interface StepProps {
  data: PatientFormData;
  onChange: (patch: Partial<PatientFormData>) => void;
  onNext?: () => void;
  onBack?: () => void;
}
