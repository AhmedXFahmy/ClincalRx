/**
 * useEvaluationRunner.ts
 * Single Responsibility: runs evaluation and manages result/loading/error state only.
 * Dependency Inversion: components never touch apiClient directly.
 */
import { useCallback, useState } from 'react';
import { apiClient } from '@/shared/api/client';
import type { EvaluationRequest, EvaluationResult } from '@/shared/api/types';
import type { PatientFormData } from '@/shared/store/evaluationStore';
import { buildLocalSurgicalEvaluation, isSurgicalProcedureCode } from '@/shared/data/surgicalProphylaxisRecommendations';

/** Maps UI form data to the API request shape.
 * The API currently accepts age as whole years. Day/month age is used locally
 * for surgical dose display and must not be sent as fractional years.
 */
function ageToWholeYears(age: string, unit: PatientFormData['ageUnit']) {
  const value = age ? parseFloat(age) : undefined;
  if (value === undefined || Number.isNaN(value)) return undefined;
  if (unit !== 'years') return undefined;
  return Math.floor(value);
}

function buildRequest(data: PatientFormData, guidelineIdOverride?: string): EvaluationRequest {
  const pStatusMap: Record<string, string> = {
    'Not Pregnant': 'notPregnant',
    '1st Trimester': 'firstTrimester',
    '2nd Trimester': 'secondTrimester',
    '3rd Trimester': 'thirdTrimester',
    'Lactating': 'lactating',
  };

  // Parse comorbidities: split comma-separated string from form
  const comorbidities = data.comorbidities
    ? data.comorbidities.trim().split(',').map(s => s.trim()).filter(Boolean)
    : [];

  // Parse current medications: split comma-separated string from form
  const currentMedications = data.currentMedications
    ? data.currentMedications.trim().split(',').map(s => s.trim()).filter(Boolean)
    : [];

  const hasRealAllergy =
    data.allergy.trim().length > 0 &&
    data.allergy.trim().toLowerCase() !== 'none';

  const severityFactors: Record<string, string> = {};
  if (data.treatmentIntent) {
    severityFactors.treatmentIntent = data.treatmentIntent;
  }
  if (data.careSetting) {
    severityFactors.caseLocation = data.careSetting;
  }
  if (data.hasObesity) {
    severityFactors.obesity = 'true';
    severityFactors.bmiCategory = 'obese';
  }
  return {
    diagnosisCode: data.selectedDiseaseCode || data.query,
    guidelineId: guidelineIdOverride,
    guidelineIds: undefined,
    age: ageToWholeYears(data.age, data.ageUnit),
    weightKg: data.weight ? parseFloat(data.weight) : undefined,
    gender: data.gender || undefined,
    serumCreatinine: data.serumCreatinine ? parseFloat(data.serumCreatinine) : undefined,
    crCl: data.hasRenalImpairment && data.crCl ? parseFloat(data.crCl) : undefined,
    confusion: data.confusion,
    bloodUreaNitrogenMgDl: data.bloodUreaNitrogen ? parseFloat(data.bloodUreaNitrogen) : undefined,
    respiratoryRate: data.respiratoryRate ? parseFloat(data.respiratoryRate) : undefined,
    systolicBloodPressure: data.systolicBloodPressure ? parseFloat(data.systolicBloodPressure) : undefined,
    diastolicBloodPressure: data.diastolicBloodPressure ? parseFloat(data.diastolicBloodPressure) : undefined,
    childPughClass: data.hasHepaticImpairment ? data.childPughClass : 'none',
    pregnancyStatus: (pStatusMap[data.pregnancyStatus] ?? 'unknown') as any,
    allergyStatus: hasRealAllergy ? 'hasAllergies' : 'knownNone',
    allergies: hasRealAllergy ? [data.allergy.trim()] : [],
    comorbidities,
    currentMedications,
    careSetting: data.careSetting || undefined,
    severityFactors,
  };
}

export function useEvaluationRunner() {
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (
      data: PatientFormData,
      guidelineIdOverride?: string,
      allowLocalSurgicalFallback = true,
      guidelineIds?: string[],
      selectedProtocolCode?: string | null,
    ) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const request = buildRequest(data, guidelineIdOverride);
      const response = await apiClient.evaluate(request);
      setResult(response);
      return response;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Evaluation failed. Please try again.';
      const request = buildRequest(data, guidelineIdOverride);
      if (allowLocalSurgicalFallback && isSurgicalProcedureCode(request.diagnosisCode)) {
        const localResult = buildLocalSurgicalEvaluation(request.diagnosisCode, selectedProtocolCode);
        if (localResult) {
          setResult(localResult);
          setError(null);
          return localResult;
        }
      }

      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
    },
    [],
  );

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setLoading(false);
  }, []);

  return { result, loading, error, run, reset };
}
