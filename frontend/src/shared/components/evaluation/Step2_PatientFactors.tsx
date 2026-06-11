/**
 * Step2_PatientFactors.tsx
 * Single Responsibility: collects patient vitals and organ impairment data only.
 * Liskov: implements StepProps — same contract as all other Steps.
 */
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { StepProps } from '@/shared/store/evaluationStore';
import { ToggleButton } from '@/shared/components/ui/ToggleButton';

type Gender = 'male' | 'female' | 'unknown';

export function Step2_PatientFactors({ data, onChange, onNext, onBack }: StepProps) {
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>

      {/* Basic Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Basic Information</Text>
        <View style={styles.row}>
          <View style={styles.col}>
            <Text style={styles.fieldLabel}>Age (years)</Text>
            <TextInput value={data.age} onChangeText={(v) => onChange({ age: v })} style={styles.input} placeholder="e.g. 45" placeholderTextColor="#98A2B3" keyboardType="numeric" />
          </View>
          <View style={styles.col}>
            <Text style={styles.fieldLabel}>Weight (kg)</Text>
            <TextInput value={data.weight} onChangeText={(v) => onChange({ weight: v })} style={styles.input} placeholder="e.g. 70" placeholderTextColor="#98A2B3" keyboardType="numeric" />
          </View>
        </View>

        {/* Gender */}
        <Text style={styles.fieldLabel}>Gender</Text>
        <View style={styles.genderRow}>
          {(['male', 'female', 'unknown'] as Gender[]).map((g) => (
            <Pressable
              key={g}
              onPress={() => onChange({ gender: g })}
              style={[styles.genderBtn, data.gender === g && styles.genderBtnActive]}
            >
              <Text style={[styles.genderBtnText, data.gender === g && styles.genderBtnTextActive]}>
                {g.charAt(0).toUpperCase() + g.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Renal */}
      <View style={styles.section}>
        <ToggleButton
          label="Renal Impairment?"
          value={data.hasRenalImpairment}
          onChange={(v) => onChange({ hasRenalImpairment: v })}
          activeColor="#F59E0B"
        />
        {data.hasRenalImpairment && (
          <View style={[styles.row, styles.conditional]}>
            <View style={styles.col}>
              <Text style={styles.fieldLabel}>CrCl (mL/min)</Text>
              <TextInput value={data.crCl} onChangeText={(v) => onChange({ crCl: v })} style={styles.input} placeholder="≥90 = normal" placeholderTextColor="#98A2B3" keyboardType="numeric" />
            </View>
            <View style={styles.col}>
              <Text style={styles.fieldLabel}>SCr (mg/dL)</Text>
              <TextInput value={data.serumCreatinine} onChangeText={(v) => onChange({ serumCreatinine: v })} style={styles.input} placeholder="0.7–1.2" placeholderTextColor="#98A2B3" keyboardType="numeric" />
            </View>
          </View>
        )}
      </View>

      {/* Hepatic */}
      <View style={styles.section}>
        <ToggleButton
          label="Hepatic Impairment?"
          value={data.hasHepaticImpairment}
          onChange={(v) => onChange({ hasHepaticImpairment: v })}
          activeColor="#EF4444"
        />
        {data.hasHepaticImpairment && (
          <View style={styles.conditional}>
            <Text style={styles.fieldLabel}>Child-Pugh Class</Text>
            <View style={styles.genderRow}>
              {(['A', 'B', 'C'] as const).map((c) => (
                <Pressable
                  key={c}
                  onPress={() => onChange({ childPughClass: c })}
                  style={[styles.genderBtn, data.childPughClass === c && { backgroundColor: '#EF4444', borderColor: '#EF4444' }]}
                >
                  <Text style={[styles.genderBtnText, data.childPughClass === c && styles.genderBtnTextActive]}>
                    Class {c}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* CURB-65 Vitals */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Vital Signs (CURB-65)</Text>
        <View style={styles.row}>
          <View style={styles.col}>
            <Text style={styles.fieldLabel}>Resp. Rate (/min)</Text>
            <TextInput value={data.respiratoryRate} onChangeText={(v) => onChange({ respiratoryRate: v })} style={styles.input} placeholder="≥30 = severe" placeholderTextColor="#98A2B3" keyboardType="numeric" />
          </View>
          <View style={styles.col}>
            <Text style={styles.fieldLabel}>Systolic BP (mmHg)</Text>
            <TextInput value={data.systolicBloodPressure} onChangeText={(v) => onChange({ systolicBloodPressure: v })} style={styles.input} placeholder="≤90 = severe" placeholderTextColor="#98A2B3" keyboardType="numeric" />
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.col}>
            <Text style={styles.fieldLabel}>BUN (mg/dL)</Text>
            <TextInput value={data.bloodUreaNitrogen} onChangeText={(v) => onChange({ bloodUreaNitrogen: v })} style={styles.input} placeholder=">19 = 1 point" placeholderTextColor="#98A2B3" keyboardType="numeric" />
          </View>
          <View style={styles.col}>
            <ToggleButton label="Confusion?" value={data.confusion} onChange={(v) => onChange({ confusion: v })} activeColor="#7C3AED" />
          </View>
        </View>
      </View>

      {/* Navigation */}
      <View style={styles.navRow}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Feather name="arrow-left" size={16} color="#344054" />
          <Text style={styles.backBtnText}>Back</Text>
        </Pressable>
        <Pressable onPress={onNext} style={styles.nextBtn}>
          <Text style={styles.nextBtnText}>Next: Safety Checks</Text>
          <Feather name="arrow-right" size={16} color="#FFFFFF" />
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 20, paddingBottom: 20 },
  section: { gap: 12, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E4E7EC' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#344054' },
  row: { flexDirection: 'row', gap: 12 },
  col: { flex: 1, gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#344054' },
  input: { backgroundColor: '#F9FAFB', borderRadius: 8, borderWidth: 1.5, borderColor: '#E4E7EC', paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#101828' },
  conditional: { backgroundColor: '#FFFBEB', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#FCD34D', gap: 12 },
  genderRow: { flexDirection: 'row', gap: 8 },
  genderBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1.5, borderColor: '#D0D5DD', alignItems: 'center', backgroundColor: '#FFFFFF' },
  genderBtnActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  genderBtnText: { fontSize: 14, fontWeight: '600', color: '#667085' },
  genderBtnTextActive: { color: '#FFFFFF' },
  navRow: { flexDirection: 'row', gap: 12 },
  backBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: '#D0D5DD' },
  backBtnText: { fontSize: 15, fontWeight: '600', color: '#344054' },
  nextBtn: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#2563EB', paddingVertical: 14, borderRadius: 12 },
  nextBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});
