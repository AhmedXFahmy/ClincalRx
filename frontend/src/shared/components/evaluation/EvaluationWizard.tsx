/**
 * EvaluationWizard.tsx
 * Single Responsibility: orchestrates wizard steps and evaluation flow only.
 * Open/Closed: new steps added by inserting into STEPS array — no other changes needed.
 * Dependency Inversion: uses hooks (useEvaluationRunner) — not direct API calls.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { DEFAULT_PATIENT_FORM, type PatientFormData } from '@/shared/store/evaluationStore';
import { useEvaluationRunner } from '@/shared/hooks/useEvaluationRunner';
import { Step1_DiagnosisSearch } from './Step1_DiagnosisSearch';
import { Step2_PatientFactors } from './Step2_PatientFactors';
import { Step3_SafetyChecks } from './Step3_SafetyChecks';
import { EvaluationResultView } from './EvaluationResultView';

const STEP_LABELS = ['Diagnosis', 'Patient', 'Safety'];

interface EvaluationWizardProps {
  onDone: () => void;
}

export function EvaluationWizard({ onDone }: EvaluationWizardProps) {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState<PatientFormData>(DEFAULT_PATIENT_FORM);
  const { result, loading, error, run, reset } = useEvaluationRunner();
  const [switchingGuideline, setSwitchingGuideline] = useState(false);

  function updateForm(patch: Partial<PatientFormData>) {
    setFormData((prev) => ({ ...prev, ...patch }));
  }

  async function handleRun(guidelineIdOverride?: string) {
    if (guidelineIdOverride) setSwitchingGuideline(true);
    await run(formData, guidelineIdOverride);
    if (guidelineIdOverride) setSwitchingGuideline(false);
  }

  function handleRunAgain() {
    reset();
    setStep(0);
  }

  const stepProps = { data: formData, onChange: updateForm };

  return (
    <View style={styles.container}>
      {/* Step Progress Bar (hidden when viewing results) */}
      {!result && (
        <View style={styles.progressBar}>
          {STEP_LABELS.map((label, i) => (
            <View key={label} style={styles.stepItem}>
              <View style={[
                styles.stepCircle,
                i < step && styles.stepDone,
                i === step && styles.stepActive,
              ]}>
                {i < step
                  ? <Feather name="check" size={14} color="#FFFFFF" />
                  : <Text style={[styles.stepNum, i === step && styles.stepNumActive]}>{i + 1}</Text>
                }
              </View>
              <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{label}</Text>
              {i < STEP_LABELS.length - 1 && (
                <View style={[styles.stepLine, i < step && styles.stepLineDone]} />
              )}
            </View>
          ))}
        </View>
      )}

      {/* Error banner */}
      {error && (
        <View style={styles.errorBanner}>
          <Feather name="alert-circle" size={16} color="#B91C1C" />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={reset}>
            <Feather name="x" size={16} color="#B91C1C" />
          </Pressable>
        </View>
      )}

      {/* Step Content */}
      {result ? (
        <EvaluationResultView
          result={result}
          onSwitchGuideline={(id) => handleRun(id)}
          switchingGuideline={switchingGuideline}
          onRunAgain={handleRunAgain}
        />
      ) : step === 0 ? (
        <Step1_DiagnosisSearch {...stepProps} onNext={() => setStep(1)} />
      ) : step === 1 ? (
        <Step2_PatientFactors {...stepProps} onBack={() => setStep(0)} onNext={() => setStep(2)} />
      ) : (
        <Step3_SafetyChecks {...stepProps} onBack={() => setStep(1)} onRun={() => handleRun()} running={loading} />
      )}

      {/* Back to Home button */}
      {result && (
        <Pressable onPress={onDone} style={styles.doneBtn}>
          <Feather name="home" size={14} color="#667085" />
          <Text style={styles.doneBtnText}>Back to Dashboard</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 20 },
  progressBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 0, paddingVertical: 4 },
  stepItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#F2F4F7', borderWidth: 2, borderColor: '#D0D5DD', alignItems: 'center', justifyContent: 'center' },
  stepDone: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
  stepActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  stepNum: { fontSize: 12, fontWeight: '700', color: '#98A2B3' },
  stepNumActive: { color: '#FFFFFF' },
  stepLabel: { fontSize: 12, fontWeight: '600', color: '#98A2B3' },
  stepLabelActive: { color: '#2563EB' },
  stepLine: { width: 32, height: 2, backgroundColor: '#E4E7EC', marginHorizontal: 4 },
  stepLineDone: { backgroundColor: '#16A34A' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FEF2F2', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#FCA5A5' },
  errorText: { flex: 1, fontSize: 13, color: '#B91C1C' },
  doneBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 10, borderWidth: 1.5, borderColor: '#E4E7EC' },
  doneBtnText: { fontSize: 14, fontWeight: '600', color: '#667085' },
});
