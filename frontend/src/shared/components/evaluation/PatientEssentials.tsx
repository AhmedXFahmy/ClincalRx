/**
 * PatientEssentials.tsx
 *
 * SRP: Renders the always-visible essential patient fields only.
 * ISP: Props interface contains only what this component needs.
 * OCP: New essential fields can be added here without modifying EvaluationPanel.
 */

import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Theme } from '@/shared/theme';
import type { AgeUnit, PatientFormData } from '@/shared/store/evaluationStore';
import type { SurgicalPopulation } from '@/shared/data/surgicalProphylaxisCatalog';

const PT = {
  colors: {
    charcoal: '#0E0F12',
    graphite: '#40434A',
    green: '#10A37F',
    greenSoft: '#E8F7F2',
    azure: '#2B8FFF',
    border: '#DDE3EA',
    borderSoft: '#EEF2F6',
    mist: '#F5F7FA',
  },
  shadows: {
    quiet: {
      shadowColor: '#0E0F12',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 10,
      elevation: 1,
    },
  },
};

type PatientEssentialsProps = {
  form: Pick<PatientFormData, 'age' | 'ageUnit' | 'weight' | 'gender' | 'treatmentIntent' | 'pregnancyStatus'>;
  onChange: (patch: Partial<PatientFormData>) => void;
  ageUnitOptions: AgeUnit[];
  weightPlaceholder: string;
  surgicalPopulation: SurgicalPopulation;
  onSurgicalPopulationChange: (value: SurgicalPopulation) => void;
  onTreatmentIntentToggle: (value: PatientFormData['treatmentIntent']) => void;
};

function ToggleChip({
  active,
  label,
  onPress,
  activeColor = PT.colors.green,
  large = false,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
  activeColor?: string;
  large?: boolean;
}) {
  const activeBgColor =
    activeColor === Theme.colors.brandRed ? Theme.colors.brandRedSoft : PT.colors.greenSoft;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.toggleChip,
        large && s.toggleChipLarge,
        active && { backgroundColor: activeBgColor, borderColor: activeColor },
        pressed && s.pressed,
      ]}
    >
      <Text
        style={[
          s.toggleChipText,
          large && s.toggleChipTextLarge,
          active && { color: activeColor },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function PatientEssentials({
  form,
  onChange,
  ageUnitOptions,
  weightPlaceholder,
  surgicalPopulation,
  onSurgicalPopulationChange,
  onTreatmentIntentToggle,
}: PatientEssentialsProps) {
  return (
    <View style={s.gridContainer}>
      {/* Treatment Intent Card */}
      <View style={s.gridCard}>
        <Text style={s.gridCardLabel}>Treatment Intent</Text>
        <View style={s.chipGroupWrap}>
          <ToggleChip
            large
            active={form.treatmentIntent === 'surgicalProphylaxis'}
            label="Surgical Prophylaxis"
            onPress={() => onTreatmentIntentToggle('surgicalProphylaxis')}
          />
          <ToggleChip
            large
            active={form.treatmentIntent === 'nonSurgicalProphylaxis'}
            label="Non-surgical Prophylaxis"
            onPress={() => onTreatmentIntentToggle('nonSurgicalProphylaxis')}
          />
          <ToggleChip
            large
            active={form.treatmentIntent === 'empiricalTreatment'}
            label="Empirical"
            onPress={() => onTreatmentIntentToggle('empiricalTreatment')}
            activeColor={PT.colors.azure}
          />
          <ToggleChip
            large
            active={form.treatmentIntent === 'standardTreatment'}
            label="Standard"
            onPress={() => onTreatmentIntentToggle('standardTreatment')}
            activeColor={PT.colors.graphite}
          />
        </View>

        {form.treatmentIntent === 'surgicalProphylaxis' ? (
          <View style={s.surgicalPopulationBox}>
            <Text style={s.surgicalPopulationLabel}>Surgical section</Text>
            <View style={s.chipGroupWrap}>
              <ToggleChip
                active={surgicalPopulation === 'adultPediatric'}
                label="Adult & Pediatric"
                onPress={() => onSurgicalPopulationChange('adultPediatric')}
              />
              <ToggleChip
                active={surgicalPopulation === 'neonate'}
                label="Neonates"
                onPress={() => onSurgicalPopulationChange('neonate')}
                activeColor={PT.colors.azure}
              />
            </View>
          </View>
        ) : null}
      </View>

      {/* Patient Profile: Age + Weight */}
      <View style={s.gridCard}>
        <View style={s.gridCardHeader}>
          <Text style={s.gridCardLabel}>Patient Profile</Text>
          <Feather name="user-check" size={15} color={PT.colors.green} />
        </View>

        <View style={s.profileRow}>
          {/* Age Field */}
          <View style={s.profileField}>
            <View style={s.fieldLabelRow}>
              <Text style={s.sectionLabel}>
                Age <Text style={s.requiredMark}>*</Text>
              </Text>
              <View style={s.segmentedContainer}>
                {ageUnitOptions.map((unit) => (
                  <Pressable
                    key={unit}
                    onPress={() => onChange({ ageUnit: unit })}
                    style={[
                      s.segmentedSegment,
                      form.ageUnit === unit && s.segmentedSegmentActive,
                    ]}
                  >
                    <Text
                      style={[
                        s.segmentedSegmentText,
                        form.ageUnit === unit && s.segmentedSegmentTextActive,
                      ]}
                    >
                      {unit === 'days' ? 'Days' : unit === 'months' ? 'Months' : 'Years'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={s.inputContainer}>
              <Feather
                name="calendar"
                size={15}
                color={Theme.colors.text.muted}
                style={s.inputIcon}
              />
              <TextInput
                value={form.age}
                onChangeText={(v) => onChange({ age: v })}
                style={s.modernInput}
                placeholder="45"
                placeholderTextColor={Theme.colors.text.muted}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Weight Field */}
          <View style={s.profileField}>
            <Text style={s.sectionLabel}>
              Weight <Text style={s.requiredMark}>*</Text>
            </Text>
            <View style={s.inputContainer}>
              <Feather
                name="activity"
                size={15}
                color={Theme.colors.text.muted}
                style={s.inputIcon}
              />
              <TextInput
                value={form.weight}
                onChangeText={(v) => onChange({ weight: v })}
                style={s.modernInput}
                placeholder={weightPlaceholder}
                placeholderTextColor={Theme.colors.text.muted}
                keyboardType="numeric"
              />
              <View style={s.suffixContainer}>
                <Text style={s.suffixText}>kg</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Gender (always visible — impacts dosing + pregnancy) */}
        <View style={s.genderSection}>
          <Text style={s.sectionLabel}>Gender</Text>
          <View style={s.genderContainer}>
            <Pressable
              onPress={() => onChange({ gender: 'male', pregnancyStatus: 'Not Pregnant' })}
              style={[s.genderOptionBtn, form.gender === 'male' && s.genderOptionBtnActiveMale]}
            >
              <Feather
                name="user"
                size={15}
                color={form.gender === 'male' ? '#0070F3' : Theme.colors.text.secondary}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[s.genderOptionText, form.gender === 'male' && s.genderOptionTextActiveMale]}
              >
                Male
              </Text>
            </Pressable>

            <Pressable
              onPress={() => onChange({ gender: 'female' })}
              style={[
                s.genderOptionBtn,
                form.gender === 'female' && s.genderOptionBtnActiveFemale,
              ]}
            >
              <Feather
                name="user"
                size={15}
                color={form.gender === 'female' ? Theme.colors.brandRed : Theme.colors.text.secondary}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  s.genderOptionText,
                  form.gender === 'female' && s.genderOptionTextActiveFemale,
                ]}
              >
                Female
              </Text>
            </Pressable>

            <Pressable
              onPress={() => onChange({ gender: 'unknown', pregnancyStatus: 'Not Pregnant' })}
              accessibilityRole="button"
              style={[
                s.genderOptionBtn,
                form.gender === 'unknown' && s.genderOptionBtnActiveUnknown,
              ]}
            >
              <Feather
                name="help-circle"
                size={14}
                color={form.gender === 'unknown' ? '#4B5563' : Theme.colors.text.secondary}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  s.genderOptionText,
                  form.gender === 'unknown' && s.genderOptionTextActiveUnknown,
                ]}
              >
                Unknown
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridCard: {
    flex: 1,
    minWidth: 260,
    backgroundColor: Theme.colors.surface,
    borderColor: PT.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    ...PT.shadows.quiet,
  },
  gridCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  gridCardLabel: {
    color: PT.colors.graphite,
    fontSize: 14,
    marginBottom: 12,
    fontWeight: '500',
    fontFamily: Theme.fonts.main,
  },
  chipGroupWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toggleChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderColor: PT.colors.border,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  toggleChipLarge: {
    minHeight: 42,
    minWidth: 112,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  toggleChipText: {
    color: PT.colors.graphite,
    fontSize: 13,
    fontWeight: '500',
    fontFamily: Theme.fonts.main,
    textAlign: 'center',
  },
  toggleChipTextLarge: {
    fontSize: 13,
    fontWeight: '500',
  },
  surgicalPopulationBox: {
    backgroundColor: PT.colors.mist,
    borderColor: PT.colors.borderSoft,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    marginTop: 10,
    padding: 8,
  },
  surgicalPopulationLabel: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  profileRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 4,
  },
  profileField: {
    flex: 1,
    minWidth: 200,
    gap: 6,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionLabel: {
    color: PT.colors.graphite,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
    fontFamily: Theme.fonts.main,
  },
  requiredMark: {
    color: Theme.colors.brandRed,
    fontWeight: '800',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PT.colors.mist,
    borderColor: PT.colors.border,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
  },
  inputIcon: {
    marginRight: 8,
  },
  modernInput: {
    flex: 1,
    color: PT.colors.charcoal,
    fontSize: 14,
    height: '100%',
    padding: 0,
  },
  suffixContainer: {
    paddingLeft: 8,
    borderLeftWidth: 1,
    borderLeftColor: PT.colors.border,
    justifyContent: 'center',
  },
  suffixText: {
    color: Theme.colors.text.secondary,
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Theme.fonts.main,
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: '#EAEFF5',
    borderRadius: 8,
    padding: 2,
  },
  segmentedSegment: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedSegmentActive: {
    backgroundColor: Theme.colors.surface,
    ...PT.shadows.quiet,
  },
  segmentedSegmentText: {
    fontSize: 10,
    fontWeight: '600',
    color: Theme.colors.text.secondary,
    textTransform: 'uppercase',
  },
  segmentedSegmentTextActive: {
    color: PT.colors.green,
  },
  pressed: {
    opacity: 0.8,
  },
  genderSection: {
    marginTop: 16,
  },
  genderContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  genderOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: 'transparent',
  },
  genderOptionBtnActiveMale: {
    backgroundColor: '#FFFFFF',
    ...PT.shadows.quiet,
    borderWidth: 1,
    borderColor: '#0070F3',
  },
  genderOptionBtnActiveFemale: {
    backgroundColor: '#FFFFFF',
    ...PT.shadows.quiet,
    borderWidth: 1,
    borderColor: Theme.colors.brandRed,
  },
  genderOptionBtnActiveUnknown: {
    backgroundColor: '#FFFFFF',
    ...PT.shadows.quiet,
    borderWidth: 1,
    borderColor: '#6B7280',
  },
  genderOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.text.secondary,
    fontFamily: Theme.fonts.main,
  },
  genderOptionTextActiveMale: {
    color: '#0070F3',
    fontWeight: '700',
  },
  genderOptionTextActiveFemale: {
    color: Theme.colors.brandRed,
    fontWeight: '700',
  },
  genderOptionTextActiveUnknown: {
    color: '#374151',
    fontWeight: '700',
  },
});
