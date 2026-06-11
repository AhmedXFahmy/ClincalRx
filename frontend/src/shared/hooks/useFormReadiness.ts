/**
 * useFormReadiness.ts
 *
 * SRP: Computes whether the evaluation form is ready to submit.
 *      No side effects — purely derived state.
 * ISP: Takes only the fields it needs, not the entire form.
 */

import type { PatientFormData } from '@/shared/store/evaluationStore';

type ReadinessFields = Pick<
  PatientFormData,
  'age' | 'ageUnit' | 'weight' | 'treatmentIntent' | 'selectedDiseaseCode' | 'query'
>;

export type FormReadiness = {
  canRun: boolean;
  statusLabel: string;
  patientDoseInputReady: boolean;
};

/**
 * Derives form readiness status from current form state and runner state.
 */
export function useFormReadiness(
  form: ReadinessFields,
  loading: boolean,
  hasResult: boolean,
): FormReadiness {
  const hasAgeForDose = Boolean(form.age.trim() && form.ageUnit);
  const hasWeightForDose = Boolean(form.weight.trim());
  const patientDoseInputReady =
    form.treatmentIntent !== 'surgicalProphylaxis' || hasAgeForDose || hasWeightForDose;

  const canRun = Boolean(
    (form.selectedDiseaseCode || form.query.trim()) && patientDoseInputReady,
  );

  const statusLabel = loading
    ? 'Analyzing...'
    : hasResult
      ? 'Evaluation Complete'
      : canRun
        ? 'Ready to Evaluate'
        : patientDoseInputReady
          ? 'Not Evaluated'
          : 'Age or Weight Required';

  return { canRun, statusLabel, patientDoseInputReady };
}
