/**
 * useAdvancedFilters.ts
 *
 * SRP: Computes count of active advanced clinical filter fields.
 * ISP: Only reads the advanced-filter-relevant fields, not the full form.
 */

import { useMemo } from 'react';
import type { PatientFormData } from '@/shared/store/evaluationStore';

type AdvancedFields = Pick<
  PatientFormData,
  | 'careSetting'
  | 'hasRenalImpairment'
  | 'hasHepaticImpairment'
  | 'confusion'
  | 'hasObesity'
  | 'allergy'
  | 'comorbidities'
  | 'currentMedications'
  | 'pregnancyStatus'
  | 'gender'
>;

/**
 * Returns the number of active advanced filter fields.
 * Used to display a badge on the "Advanced Options" collapsible header.
 */
export function useAdvancedFilters(fields: AdvancedFields): number {
  return useMemo(() => {
    let count = 0;
    if (fields.careSetting) count++;
    if (fields.hasRenalImpairment) count++;
    if (fields.hasHepaticImpairment) count++;
    if (fields.confusion) count++;
    if (fields.hasObesity) count++;
    if (fields.allergy.trim()) count++;
    if (fields.comorbidities.trim()) count++;
    if (fields.currentMedications.trim()) count++;
    if (
      fields.gender === 'female' &&
      fields.pregnancyStatus &&
      fields.pregnancyStatus !== 'Not Pregnant'
    )
      count++;
    return count;
  }, [fields]);
}
