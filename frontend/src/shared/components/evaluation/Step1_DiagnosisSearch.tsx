/**
 * Step1_DiagnosisSearch.tsx
 * Single Responsibility: handles diagnosis search and selection only.
 * Liskov: implements StepProps interface — can be swapped with any other Step.
 */
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { StepProps } from '@/shared/store/evaluationStore';
import { useDiseaseSearch } from '@/shared/hooks/useDiseaseSearch';

const TREATMENT_INTENT_OPTIONS = [
  { value: 'surgicalProphylaxis', label: 'Surgical Prophylaxis', detail: 'Peri-operative prevention', icon: 'scissors' },
  { value: 'nonSurgicalProphylaxis', label: 'Non-surgical Prophylaxis', detail: 'Medical prophylaxis protocols', icon: 'shield' },
  { value: 'empiricalTreatment',  label: 'Empirical Treatment',  detail: 'Before culture result',    icon: 'activity' },
  { value: 'standardTreatment',   label: 'Standard Treatment',   detail: 'Confirmed care pathway',   icon: 'check-square' },
] as const;

const CARE_SETTING_OPTIONS = [
  { value: 'icu',       label: 'ICU Patient',  detail: 'Critical care',  icon: 'monitor' },
  { value: 'inpatient', label: 'Inpatient',    detail: 'Ward admission',  icon: 'home' },
  { value: 'outpatient',label: 'Outpatient',   detail: 'Clinic / home',  icon: 'user' },
] as const;

export function Step1_DiagnosisSearch({ data, onChange, onNext }: StepProps) {
  const { diseases, loading } = useDiseaseSearch(data.query, true);

  return (
    <View style={styles.container}>
      {/* Search */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Diagnosis</Text>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color="#98A2B3" />
          <TextInput
            value={data.query}
            onChangeText={(v) => onChange({ query: v })}
            style={styles.searchInput}
            placeholder="Type diagnosis, e.g. CAP"
            placeholderTextColor="#98A2B3"
          />
          {loading && <ActivityIndicator size="small" color="#2563EB" />}
        </View>

        <ScrollView style={styles.resultsList} showsVerticalScrollIndicator={false}>
          {diseases.map((d) => {
            const isSelected = data.selectedDiseaseCode === d.code;
            return (
              <Pressable
                key={d.id}
                onPress={() => onChange({ selectedDiseaseCode: d.code, selectedDiseaseName: d.displayName })}
                style={[styles.resultItem, isSelected && styles.resultItemActive]}
              >
                <View style={[styles.resultIcon, isSelected && styles.resultIconActive]}>
                  <Feather name="activity" size={14} color={isSelected ? '#FFFFFF' : '#2563EB'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.resultTitle, isSelected && styles.resultTitleActive]}>{d.displayName}</Text>
                  <Text style={styles.resultMeta}>{d.code} · {d.specialty}</Text>
                </View>
                {isSelected && <Feather name="check-circle" size={18} color="#2563EB" />}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Treatment Intent */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Treatment Intent</Text>
        <View style={styles.optionGrid}>
          {TREATMENT_INTENT_OPTIONS.map((opt) => {
            const active = data.treatmentIntent === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => onChange({ treatmentIntent: opt.value })}
                style={[styles.optionCard, active && styles.optionCardActive]}
              >
                <Feather name={opt.icon as any} size={20} color={active ? '#2563EB' : '#98A2B3'} />
                <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{opt.label}</Text>
                <Text style={styles.optionDetail}>{opt.detail}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Care Setting */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Care Setting</Text>
        <View style={styles.optionGrid}>
          {CARE_SETTING_OPTIONS.map((opt) => {
            const active = data.careSetting === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => onChange({ careSetting: opt.value })}
                style={[styles.optionCard, active && styles.optionCardActive]}
              >
                <Feather name={opt.icon as any} size={20} color={active ? '#2563EB' : '#98A2B3'} />
                <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{opt.label}</Text>
                <Text style={styles.optionDetail}>{opt.detail}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Next */}
      <Pressable
        onPress={onNext}
        disabled={!data.selectedDiseaseCode}
        style={[styles.nextBtn, !data.selectedDiseaseCode && styles.nextBtnDisabled]}
      >
        <Text style={styles.nextBtnText}>Next: Patient Factors</Text>
        <Feather name="arrow-right" size={16} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 20 },
  section: { gap: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#344054' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F9FAFB', borderRadius: 10, borderWidth: 1.5, borderColor: '#E4E7EC', paddingHorizontal: 14, paddingVertical: 12 },
  searchInput: { flex: 1, fontSize: 15, color: '#101828' },
  resultsList: { maxHeight: 200, borderRadius: 10, borderWidth: 1, borderColor: '#E4E7EC', overflow: 'hidden' },
  resultItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: '#F2F4F7' },
  resultItemActive: { backgroundColor: '#EFF6FF' },
  resultIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  resultIconActive: { backgroundColor: '#2563EB' },
  resultTitle: { fontSize: 14, fontWeight: '600', color: '#101828' },
  resultTitleActive: { color: '#2563EB' },
  resultMeta: { fontSize: 12, color: '#667085', marginTop: 2 },
  optionGrid: { flexDirection: 'row', gap: 10 },
  optionCard: { flex: 1, alignItems: 'center', gap: 6, padding: 14, borderRadius: 10, borderWidth: 1.5, borderColor: '#E4E7EC', backgroundColor: '#FFFFFF' },
  optionCardActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  optionLabel: { fontSize: 12, fontWeight: '700', color: '#667085', textAlign: 'center' },
  optionLabelActive: { color: '#2563EB' },
  optionDetail: { fontSize: 11, color: '#98A2B3', textAlign: 'center' },
  nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#2563EB', paddingVertical: 14, borderRadius: 12 },
  nextBtnDisabled: { backgroundColor: '#93C5FD' },
  nextBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});
