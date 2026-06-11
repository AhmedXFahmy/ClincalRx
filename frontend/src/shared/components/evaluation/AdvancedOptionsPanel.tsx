/**
 * AdvancedOptionsPanel.tsx
 *
 * SRP: Collapsible panel for advanced clinical options — separated from essential fields.
 * OCP: New advanced fields can be added without modifying EvaluationPanel or PatientEssentials.
 * ISP: Each sub-section receives only the props it needs.
 */

import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Theme } from '@/shared/theme';
import type { PatientFormData } from '@/shared/store/evaluationStore';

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

type AdvancedOptionsPanelProps = {
  form: Pick<
    PatientFormData,
    | 'careSetting'
    | 'hasRenalImpairment'
    | 'crCl'
    | 'hasHepaticImpairment'
    | 'childPughClass'
    | 'confusion'
    | 'hasObesity'
    | 'allergy'
    | 'comorbidities'
    | 'currentMedications'
    | 'gender'
    | 'pregnancyStatus'
  >;
  onChange: (patch: Partial<PatientFormData>) => void;
  activeFilterCount: number;
  defaultExpanded?: boolean;
};

function ToggleChip({
  active,
  label,
  onPress,
  activeColor = PT.colors.green,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
  activeColor?: string;
}) {
  const activeBgColor =
    activeColor === Theme.colors.brandRed ? Theme.colors.brandRedSoft : PT.colors.greenSoft;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.toggleChip,
        active && { backgroundColor: activeBgColor, borderColor: activeColor },
        pressed && s.pressed,
      ]}
    >
      <Text style={[s.toggleChipText, active && { color: activeColor }]}>{label}</Text>
    </Pressable>
  );
}

/**
 * Collapsible panel that houses all advanced/optional clinical fields.
 * Shows a badge with the count of active filters.
 * Auto-expands if defaultExpanded=true (e.g. when navigating back with active filters).
 */
export function AdvancedOptionsPanel({
  form,
  onChange,
  activeFilterCount,
  defaultExpanded = false,
}: AdvancedOptionsPanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const animHeight = useRef(new Animated.Value(defaultExpanded ? 1 : 0)).current;
  const rotateAnim = useRef(new Animated.Value(defaultExpanded ? 1 : 0)).current;

  // Sync expansion to defaultExpanded on mount only
  useEffect(() => {
    if (defaultExpanded && !expanded) {
      setExpanded(true);
      animHeight.setValue(1);
      rotateAnim.setValue(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggle() {
    const toValue = expanded ? 0 : 1;
    Animated.parallel([
      Animated.timing(animHeight, {
        toValue,
        duration: 260,
        useNativeDriver: false,
      }),
      Animated.timing(rotateAnim, {
        toValue,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start();
    setExpanded(!expanded);
  }

  const chevronRotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View style={s.container}>
      {/* Header — always visible, tap to expand/collapse */}
      <Pressable
        onPress={toggle}
        style={({ pressed }) => [s.header, pressed && s.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`Advanced Options, ${activeFilterCount} active filters`}
      >
        <View style={s.headerLeft}>
          <Feather name="settings" size={16} color={PT.colors.graphite} />
          <Text style={s.headerTitle}>Advanced Options</Text>
          {activeFilterCount > 0 ? (
            <View style={s.badge}>
              <Text style={s.badgeText}>{activeFilterCount} active</Text>
            </View>
          ) : null}
        </View>
        <Animated.View style={{ transform: [{ rotate: chevronRotation }] }}>
          <Feather name="chevron-down" size={18} color={PT.colors.graphite} />
        </Animated.View>
      </Pressable>

      {/* Collapsible Content */}
      {expanded ? (
        <View style={s.content}>
          {/* Care Setting */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Care Setting</Text>
            <View style={s.chipGroup}>
              <ToggleChip
                active={form.careSetting === 'outpatient'}
                label="Outpatient"
                onPress={() =>
                  onChange({ careSetting: form.careSetting === 'outpatient' ? '' : 'outpatient' })
                }
              />
              <ToggleChip
                active={form.careSetting === 'inpatient'}
                label="Inpatient"
                onPress={() =>
                  onChange({ careSetting: form.careSetting === 'inpatient' ? '' : 'inpatient' })
                }
              />
              <ToggleChip
                active={form.careSetting === 'icu'}
                label="ICU"
                onPress={() =>
                  onChange({ careSetting: form.careSetting === 'icu' ? '' : 'icu' })
                }
                activeColor={Theme.colors.brandRed}
              />
            </View>
          </View>

          <View style={s.divider} />

          {/* Clinical Status */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Clinical Status</Text>
            <View style={s.chipGroup}>
              <ToggleChip
                active={form.hasRenalImpairment}
                label="Renal impairment"
                onPress={() => onChange({ hasRenalImpairment: !form.hasRenalImpairment })}
                activeColor={Theme.colors.warning}
              />
              <ToggleChip
                active={form.hasHepaticImpairment}
                label="Hepatic impairment"
                onPress={() => onChange({ hasHepaticImpairment: !form.hasHepaticImpairment })}
                activeColor={Theme.colors.brandRed}
              />
              <ToggleChip
                active={form.confusion}
                label="Confusion"
                onPress={() => onChange({ confusion: !form.confusion })}
                activeColor={PT.colors.azure}
              />
              <ToggleChip
                active={form.hasObesity}
                label="Obese (BMI ≥ 30)"
                onPress={() => onChange({ hasObesity: !form.hasObesity })}
                activeColor={Theme.colors.warning}
              />
            </View>

            {form.hasRenalImpairment ? (
              <View style={s.inlinePanel}>
                <Text style={s.inlinePanelLabel}>CrCl (mL/min)</Text>
                <TextInput
                  value={form.crCl}
                  onChangeText={(v) => onChange({ crCl: v })}
                  style={s.inlineInput}
                  placeholder="25"
                  placeholderTextColor={Theme.colors.text.muted}
                  keyboardType="numeric"
                />
              </View>
            ) : null}

            {form.hasHepaticImpairment ? (
              <View style={s.inlinePanel}>
                <Text style={s.inlinePanelLabel}>Child-Pugh Class</Text>
                <View style={s.chipGroup}>
                  {(['A', 'B', 'C'] as const).map((c) => (
                    <ToggleChip
                      key={c}
                      active={form.childPughClass === c}
                      label={`Class ${c}`}
                      onPress={() => onChange({ childPughClass: c })}
                      activeColor={Theme.colors.brandRed}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </View>

          <View style={s.divider} />

          {/* Medications & Allergies */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Medications & Allergies</Text>
            <View style={s.fieldStack}>
              <View>
                <Text style={s.fieldLabel}>Allergies</Text>
                <View style={s.iconInput}>
                  <Feather name="alert-triangle" size={14} color={Theme.colors.text.muted} />
                  <TextInput
                    value={form.allergy}
                    onChangeText={(v) => onChange({ allergy: v })}
                    style={s.textInput}
                    placeholder="e.g. penicillin"
                    placeholderTextColor={Theme.colors.text.muted}
                  />
                </View>
              </View>
              <View>
                <Text style={s.fieldLabel}>Comorbidities</Text>
                <View style={s.iconInput}>
                  <Feather name="activity" size={14} color={Theme.colors.text.muted} />
                  <TextInput
                    value={form.comorbidities}
                    onChangeText={(v) => onChange({ comorbidities: v })}
                    style={s.textInput}
                    placeholder="diabetes, heart failure"
                    placeholderTextColor={Theme.colors.text.muted}
                  />
                </View>
              </View>
              <View>
                <Text style={s.fieldLabel}>Current medications</Text>
                <View style={s.iconInput}>
                  <Feather name="list" size={14} color={Theme.colors.text.muted} />
                  <TextInput
                    value={form.currentMedications}
                    onChangeText={(v) => onChange({ currentMedications: v })}
                    style={s.textInput}
                    placeholder="warfarin, metformin"
                    placeholderTextColor={Theme.colors.text.muted}
                  />
                </View>
              </View>
            </View>
          </View>

          {/* Pregnancy (Female only) */}
          {form.gender === 'female' ? (
            <>
              <View style={s.divider} />
              <View style={s.section}>
                <View style={s.pregnancyHeader}>
                  <Text style={s.sectionTitle}>Pregnancy & Lactation</Text>
                  {Boolean(
                    form.pregnancyStatus &&
                      form.pregnancyStatus !== 'Not Pregnant',
                  ) ? (
                    <View style={s.safetyBadge}>
                      <Feather
                        name="shield"
                        size={11}
                        color={Theme.colors.brandRed}
                        style={{ marginRight: 3 }}
                      />
                      <Text style={s.safetyBadgeText}>Safety Alert</Text>
                    </View>
                  ) : null}
                </View>

                <View style={s.pregnancyGrid}>
                  <Pressable
                    onPress={() => onChange({ pregnancyStatus: 'Not Pregnant' })}
                    style={[
                      s.pregBtn,
                      form.pregnancyStatus === 'Not Pregnant' && s.pregBtnSafe,
                    ]}
                  >
                    <View
                      style={[
                        s.pregRadio,
                        form.pregnancyStatus === 'Not Pregnant' && s.pregRadioSafe,
                      ]}
                    >
                      {form.pregnancyStatus === 'Not Pregnant' ? (
                        <View style={s.pregRadioDotSafe} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        s.pregBtnText,
                        form.pregnancyStatus === 'Not Pregnant' && s.pregBtnTextSafe,
                      ]}
                    >
                      Not Pregnant
                    </Text>
                  </Pressable>

                  <View style={s.pregRow}>
                    {(['1st Trimester', '2nd Trimester', '3rd Trimester'] as const).map((tri) => (
                      <Pressable
                        key={tri}
                        onPress={() => onChange({ pregnancyStatus: tri })}
                        style={[
                          s.pregBtn,
                          { flex: 1 },
                          form.pregnancyStatus === tri && s.pregBtnAlert,
                        ]}
                      >
                        <View
                          style={[
                            s.pregRadio,
                            form.pregnancyStatus === tri && s.pregRadioAlert,
                          ]}
                        >
                          {form.pregnancyStatus === tri ? (
                            <View style={s.pregRadioDotAlert} />
                          ) : null}
                        </View>
                        <Text
                          style={[
                            s.pregBtnText,
                            form.pregnancyStatus === tri && s.pregBtnTextAlert,
                          ]}
                        >
                          {tri === '1st Trimester' ? '1st Tri' : tri === '2nd Trimester' ? '2nd Tri' : '3rd Tri'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Pressable
                    onPress={() => onChange({ pregnancyStatus: 'Lactating' })}
                    style={[
                      s.pregBtn,
                      form.pregnancyStatus === 'Lactating' && s.pregBtnAlert,
                    ]}
                  >
                    <View
                      style={[
                        s.pregRadio,
                        form.pregnancyStatus === 'Lactating' && s.pregRadioAlert,
                      ]}
                    >
                      {form.pregnancyStatus === 'Lactating' ? (
                        <View style={s.pregRadioDotAlert} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        s.pregBtnText,
                        form.pregnancyStatus === 'Lactating' && s.pregBtnTextAlert,
                      ]}
                    >
                      Lactating / Breastfeeding
                    </Text>
                  </Pressable>
                </View>
              </View>
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.surface,
    borderColor: PT.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
    ...PT.shadows.quiet,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: PT.colors.charcoal,
    fontFamily: Theme.fonts.heading,
  },
  badge: {
    backgroundColor: PT.colors.greenSoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: PT.colors.green,
  },
  badgeText: {
    color: PT.colors.green,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: Theme.fonts.main,
  },
  content: {
    borderTopWidth: 1,
    borderTopColor: PT.colors.borderSoft,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  section: {
    gap: 10,
    paddingTop: 14,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
    fontFamily: Theme.fonts.main,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  divider: {
    height: 1,
    backgroundColor: PT.colors.borderSoft,
    marginTop: 14,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toggleChip: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderColor: PT.colors.border,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  toggleChipText: {
    color: PT.colors.graphite,
    fontSize: 13,
    fontWeight: '500',
    fontFamily: Theme.fonts.main,
  },
  inlinePanel: {
    backgroundColor: PT.colors.mist,
    borderColor: PT.colors.borderSoft,
    borderWidth: 1,
    borderRadius: 12,
    gap: 8,
    padding: 12,
  },
  inlinePanelLabel: {
    color: PT.colors.graphite,
    fontSize: 12,
    fontWeight: '500',
    fontFamily: Theme.fonts.main,
  },
  inlineInput: {
    backgroundColor: Theme.colors.surface,
    borderColor: PT.colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: PT.colors.charcoal,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  fieldStack: {
    gap: 12,
  },
  fieldLabel: {
    color: PT.colors.graphite,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
    fontFamily: Theme.fonts.main,
  },
  iconInput: {
    alignItems: 'center',
    backgroundColor: PT.colors.mist,
    borderColor: PT.colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
  },
  textInput: {
    color: PT.colors.charcoal,
    flex: 1,
    fontSize: 14,
    paddingVertical: 10,
    outlineStyle: 'none' as any,
  },
  pressed: {
    opacity: 0.8,
  },
  // Pregnancy styles
  pregnancyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  safetyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.brandRedSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Theme.colors.brandRed,
  },
  safetyBadgeText: {
    color: Theme.colors.brandRed,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: Theme.fonts.main,
    textTransform: 'uppercase',
  },
  pregnancyGrid: {
    gap: 6,
  },
  pregRow: {
    flexDirection: 'row',
    gap: 6,
  },
  pregBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: '#FFFFFF',
  },
  pregBtnSafe: {
    backgroundColor: PT.colors.greenSoft,
    borderColor: PT.colors.green,
  },
  pregBtnAlert: {
    backgroundColor: Theme.colors.brandRedSoft,
    borderColor: Theme.colors.brandRed,
  },
  pregBtnText: {
    fontSize: 12,
    fontWeight: '500',
    color: Theme.colors.text.main,
    fontFamily: Theme.fonts.main,
  },
  pregBtnTextSafe: {
    color: PT.colors.green,
    fontWeight: '700',
  },
  pregBtnTextAlert: {
    color: Theme.colors.brandRed,
    fontWeight: '700',
  },
  pregRadio: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: Theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 7,
  },
  pregRadioSafe: {
    borderColor: PT.colors.green,
  },
  pregRadioAlert: {
    borderColor: Theme.colors.brandRed,
  },
  pregRadioDotSafe: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PT.colors.green,
  },
  pregRadioDotAlert: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.colors.brandRed,
  },
});
