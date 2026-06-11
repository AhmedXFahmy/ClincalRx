/**
 * Step3_SafetyChecks.tsx
 * Single Responsibility: collects allergy and pregnancy safety data only.
 * Liskov: implements StepProps — same contract as all other Steps.
 */
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { StepProps, PregnancyStatus } from '@/shared/store/evaluationStore';

const PREGNANCY_OPTIONS: PregnancyStatus[] = [
  'Not Pregnant', '1st Trimester', '2nd Trimester', '3rd Trimester', 'Lactating',
];

interface Step3Props extends StepProps {
  onRun: () => void;
  running: boolean;
}

export function Step3_SafetyChecks({ data, onChange, onBack, onRun, running }: Step3Props) {
  return (
    <View style={styles.container}>

      {/* Allergy */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Known Allergies</Text>
        <View style={styles.inputRow}>
          <Feather name="alert-triangle" size={16} color="#7C3AED" style={{ marginTop: 12 }} />
          <TextInput
            value={data.allergy}
            onChangeText={(v) => onChange({ allergy: v })}
            style={styles.input}
            placeholder="e.g. penicillin, sulfa (leave empty if none)"
            placeholderTextColor="#98A2B3"
          />
        </View>
        {data.allergy.trim() ? (
          <View style={styles.allergyBadge}>
            <Feather name="alert-triangle" size={12} color="#7C3AED" />
            <Text style={styles.allergyBadgeText}>Will check cross-reactivity for: {data.allergy}</Text>
          </View>
        ) : (
          <Text style={styles.hint}>No allergies documented = wider antibiotic options.</Text>
        )}
      </View>

      {/* Pregnancy */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pregnancy / Lactation Status</Text>
        <View style={styles.optionsList}>
          {PREGNANCY_OPTIONS.map((opt) => {
            const active = data.pregnancyStatus === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => onChange({ pregnancyStatus: opt })}
                style={[styles.optionRow, active && styles.optionRowActive]}
              >
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <View style={styles.radioDot} />}
                </View>
                <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{opt}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Summary before run */}
      <View style={styles.summaryBox}>
        <Text style={styles.summaryTitle}>Ready to Evaluate</Text>
        <Text style={styles.summaryLine}>📍 Diagnosis: <Text style={styles.summaryValue}>{data.selectedDiseaseName || data.query}</Text></Text>
        <Text style={styles.summaryLine}>🏥 Setting: <Text style={styles.summaryValue}>{data.careSetting}</Text></Text>
        {data.hasRenalImpairment && <Text style={styles.summaryLine}>🔶 Renal impairment: CrCl {data.crCl || '?'} mL/min</Text>}
        {data.hasHepaticImpairment && <Text style={styles.summaryLine}>🔴 Hepatic impairment: Child-Pugh {data.childPughClass}</Text>}
        {data.allergy.trim() && <Text style={styles.summaryLine}>⚠️ Allergy: {data.allergy}</Text>}
      </View>

      {/* Navigation */}
      <View style={styles.navRow}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Feather name="arrow-left" size={16} color="#344054" />
          <Text style={styles.backBtnText}>Back</Text>
        </Pressable>
        <Pressable onPress={onRun} disabled={running} style={[styles.runBtn, running && styles.runBtnDisabled]}>
          <Feather name="zap" size={16} color="#FFFFFF" />
          <Text style={styles.runBtnText}>{running ? 'Evaluating…' : 'Run Evaluation'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 20 },
  section: { gap: 12, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E4E7EC' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#344054' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  input: { flex: 1, backgroundColor: '#F9FAFB', borderRadius: 8, borderWidth: 1.5, borderColor: '#E4E7EC', paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#101828' },
  allergyBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F5F3FF', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#C4B5FD' },
  allergyBadgeText: { fontSize: 13, color: '#7C3AED', fontWeight: '600' },
  hint: { fontSize: 13, color: '#98A2B3', fontStyle: 'italic' },
  optionsList: { gap: 8 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, borderWidth: 1.5, borderColor: '#E4E7EC', backgroundColor: '#F9FAFB' },
  optionRowActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#D0D5DD', alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: '#2563EB' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2563EB' },
  optionLabel: { fontSize: 14, fontWeight: '500', color: '#344054' },
  optionLabelActive: { color: '#2563EB', fontWeight: '700' },
  summaryBox: { backgroundColor: '#F0FDF4', borderRadius: 12, padding: 16, gap: 6, borderWidth: 1, borderColor: '#BBF7D0' },
  summaryTitle: { fontSize: 14, fontWeight: '700', color: '#15803D', marginBottom: 4 },
  summaryLine: { fontSize: 13, color: '#344054' },
  summaryValue: { fontWeight: '700', color: '#101828' },
  navRow: { flexDirection: 'row', gap: 12 },
  backBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: '#D0D5DD' },
  backBtnText: { fontSize: 15, fontWeight: '600', color: '#344054' },
  runBtn: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#2563EB', paddingVertical: 14, borderRadius: 12 },
  runBtnDisabled: { backgroundColor: '#93C5FD' },
  runBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});
