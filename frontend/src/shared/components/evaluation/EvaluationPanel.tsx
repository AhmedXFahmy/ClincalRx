/**
 * EvaluationPanel.tsx
 *
 * SRP: Serves as an Orchestrator component only. Coordinates form state, triggers hooks,
 *      renders child components, and maps data. No direct styling details, layout logic, or clinical calculations.
 * OCP: New sections (e.g. additional diagnostic categories or form inputs) can be composed
 *      as child components without modifying this panel.
 * ISP: Relies on segregated props interfaces for children rather than passing the entire form state.
 * DIP: Depends on custom hooks and utility abstractions rather than direct API client calls.
 */

import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { apiClient } from '@/shared/api/client';
import { DEFAULT_PATIENT_FORM, type AgeUnit, type PatientFormData } from '@/shared/store/evaluationStore';
import { useEvaluationRunner } from '@/shared/hooks/useEvaluationRunner';
import {
  getProtocolScope,
  isProtocolRefEnabled,
  setProtocolScope,
  type ProtocolScope,
  getSelectedProtocolRefs,
} from '@/shared/store/protocolScopeStore';
import type { Disease, Guideline } from '@/shared/api/types';
import { Theme } from '@/shared/theme';
import {
  getKnownSurgicalProtocolCode,
  type SurgicalPopulation,
} from '@/shared/data/surgicalProphylaxisCatalog';
import {
  getKnownNonSurgicalProphylaxisProtocolCode,
} from '@/shared/data/nonSurgicalProphylaxisCatalog';
import { formatEstimatedWeightPlaceholder } from '@/shared/clinical/surgicalDoseDisplay';
import { DiagnosisPickerPanel } from './DiagnosisPickerPanel';
import { HeroSection } from './HeroSection';
import { PatientEssentials } from './PatientEssentials';
import { AdvancedOptionsPanel } from './AdvancedOptionsPanel';
import { EvaluationResultView } from './EvaluationResultView';

import {
  GUID_PATTERN,
  SURGICAL_PROPHYLAXIS_GUIDELINE_REF,
  buildSingleProtocolScope,
  buildSourceGroups,
  getScopeSurgicalProtocolCodes,
  getSingleSelectedProtocolRef,
} from '@/shared/utils/guidelineUtils';

import { useProtocolScopeManager } from '@/shared/hooks/useProtocolScopeManager';
import { useFormReadiness } from '@/shared/hooks/useFormReadiness';
import { useAdvancedFilters } from '@/shared/hooks/useAdvancedFilters';

export function EvaluationPanel() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [form, setForm] = useState<PatientFormData>(DEFAULT_PATIENT_FORM);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [switchingGuideline, setSwitchingGuideline] = useState(false);
  const [guidelines, setGuidelines] = useState<Guideline[]>([]);
  const [surgicalPopulation, setSurgicalPopulation] = useState<SurgicalPopulation>('adultPediatric');

  // Runners
  const { result, loading, error, run, reset } = useEvaluationRunner();

  // Custom Hooks
  const protocolScopeManager = useProtocolScopeManager(guidelines);
  const { canRun, statusLabel } = useFormReadiness(form, loading, !!result);
  const activeFilterCount = useAdvancedFilters(form);

  // Load Guidelines on mount
  useEffect(() => {
    let alive = true;
    apiClient
      .listGuidelines()
      .then((items) => {
        if (alive) setGuidelines(items);
      })
      .catch(() => {
        if (alive) setGuidelines([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Form helpers
  const selectedTitle = form.selectedDiseaseName || form.selectedDiseaseCode || 'Select a diagnosis';
  const showDaysAgeUnit = form.treatmentIntent === 'surgicalProphylaxis' && surgicalPopulation === 'neonate';
  const ageUnitOptions: AgeUnit[] = showDaysAgeUnit ? ['days', 'months', 'years'] : ['months', 'years'];

  const weightPlaceholder = formatEstimatedWeightPlaceholder({
    age: form.age,
    ageUnit: form.ageUnit,
    weight: form.weight,
    gender: form.gender,
    surgicalPopulation: form.treatmentIntent === 'surgicalProphylaxis' ? surgicalPopulation : null,
  });

  const sourceGroups = useMemo(
    () => buildSourceGroups(result, guidelines, form.treatmentIntent),
    [guidelines, result, form.treatmentIntent]
  );

  const nonSurgicalProphylaxisOnly =
    form.treatmentIntent === 'nonSurgicalProphylaxis' ||
    (form.treatmentIntent !== 'surgicalProphylaxis' &&
      protocolScopeManager.nonSurgicalProphylaxisProtocolCodes !== null &&
      protocolScopeManager.nonSurgicalProphylaxisProtocolCodes.length > 0 &&
      protocolScopeManager.surgicalProtocolCodes !== null &&
      protocolScopeManager.surgicalProtocolCodes.length === 0);

  // Handlers
  function patch(p: Partial<PatientFormData>) {
    setForm((prev) => ({ ...prev, ...p }));
  }

  function toggleTreatmentIntent(value: PatientFormData['treatmentIntent']) {
    const nextIntent = form.treatmentIntent === value ? '' : value;
    if (nextIntent === 'surgicalProphylaxis' || nextIntent === 'nonSurgicalProphylaxis') {
      protocolScopeManager.applyProtocolScopeForIntent(nextIntent);
      if (nextIntent === 'surgicalProphylaxis') {
        setSurgicalPopulation('adultPediatric');
      }
      patch({
        treatmentIntent: nextIntent,
        selectedDiseaseCode: '',
        selectedDiseaseName: '',
        query: '',
        ageUnit: form.ageUnit === 'days' ? '' : form.ageUnit,
      });
      return;
    }

    patch({
      treatmentIntent: nextIntent,
      ageUnit: form.ageUnit === 'days' ? '' : form.ageUnit,
    });
  }

  function selectSurgicalPopulation(value: SurgicalPopulation) {
    setSurgicalPopulation(value);
    if (value === 'neonate') {
      protocolScopeManager.applySingleKnownEgyptianScope();
    }
    patch({
      selectedDiseaseCode: '',
      selectedDiseaseName: '',
      query: '',
      ageUnit: value === 'neonate' || form.ageUnit !== 'days' ? form.ageUnit : '',
    });
  }

  function handleSelectDisease(d: Disease) {
    patch({
      selectedDiseaseCode: d.code,
      selectedDiseaseName: d.displayName,
      query: d.displayName,
    });
    setPickerOpen(false);
  }

  async function handleRun(guidelineIdOverride?: string | null) {
    const latestProtocolScope = getProtocolScope();
    const singleProtocolRef = getSingleSelectedProtocolRef(latestProtocolScope, guidelines);
    const normalizedProtocolScope = singleProtocolRef ? buildSingleProtocolScope(singleProtocolRef) : latestProtocolScope;
    if (singleProtocolRef) {
      setProtocolScope(normalizedProtocolScope);
    }
    protocolScopeManager.setProtocolScopeState(normalizedProtocolScope);
    const latestSurgicalProtocolCodes = getScopeSurgicalProtocolCodes(normalizedProtocolScope, guidelines);
    const allowLocalSurgical = latestSurgicalProtocolCodes === null
      ? isProtocolRefEnabled(normalizedProtocolScope, SURGICAL_PROPHYLAXIS_GUIDELINE_REF)
      : latestSurgicalProtocolCodes.length > 0;
    const validScopedId = singleProtocolRef && GUID_PATTERN.test(singleProtocolRef.id) && guidelines.some(g => g.id === singleProtocolRef.id)
      ? singleProtocolRef.id
      : undefined;
    const activeProtocolCodes = getSelectedProtocolRefs(normalizedProtocolScope)
      ?.map(getKnownSurgicalProtocolCode)
      .filter((code): code is string => Boolean(code));

    const guidelineId = guidelineIdOverride === null
      ? undefined
      : guidelineIdOverride ?? validScopedId;

    const selectedProtocolCode = activeProtocolCodes?.length === 1 ? activeProtocolCodes[0] : null;
    const requestForm = selectedProtocolCode && form.selectedDiseaseCode.toUpperCase().startsWith('SURG_')
      ? {
          ...form,
          selectedDiseaseCode: form.selectedDiseaseCode.replace(/^(SURG_SG_|SURG_EG_)/i, selectedProtocolCode === 'SAP-EG-2022' ? 'SURG_EG_' : 'SURG_SG_'),
        }
      : form;
    setSwitchingGuideline(true);
    try {
      await run(requestForm, guidelineId, allowLocalSurgical, undefined, selectedProtocolCode);
    } finally {
      setSwitchingGuideline(false);
    }
  }

  async function handleGuidelineSwitch(id: string) {
    const selectedOption = sourceGroups.flatMap((group) => group.items).find((item) => item.id === id);
    const knownSurgicalCode = selectedOption ? getKnownSurgicalProtocolCode(selectedOption) : null;
    const knownNonSurgicalCode = selectedOption ? getKnownNonSurgicalProphylaxisProtocolCode(selectedOption) : null;
    const guideline = guidelines.find((item) => item.id === id || item.code === selectedOption?.code || item.title === selectedOption?.title);

    if (knownSurgicalCode) {
      const ref = guideline
        ? { id: guideline.id, code: guideline.code, title: guideline.title }
        : { id, code: selectedOption?.code ?? knownSurgicalCode, title: selectedOption?.title ?? id };
      const nextScope: ProtocolScope = {
        guidelineId: ref.id,
        title: ref.title,
        guidelineIds: [ref.id],
        selectedProtocols: [ref],
      };
      setProtocolScope(nextScope);
      protocolScopeManager.setProtocolScopeState(nextScope);
      await handleRun(null);
      return;
    }

    if (knownNonSurgicalCode) {
      const ref = guideline
        ? { id: guideline.id, code: guideline.code, title: guideline.title }
        : { id, code: selectedOption?.code ?? knownNonSurgicalCode, title: selectedOption?.title ?? id };
      const nextScope: ProtocolScope = {
        guidelineId: ref.id,
        title: ref.title,
        guidelineIds: [ref.id],
        selectedProtocols: [ref],
      };
      setProtocolScope(nextScope);
      protocolScopeManager.setProtocolScopeState(nextScope);
      await handleRun(null);
      return;
    }

    if (guideline) {
      const ref = { id: guideline.id, code: guideline.code, title: guideline.title };
      const nextScope: ProtocolScope = {
        guidelineId: ref.id,
        title: ref.title,
        guidelineIds: [ref.id],
        selectedProtocols: [ref],
      };
      setProtocolScope(nextScope);
      protocolScopeManager.setProtocolScopeState(nextScope);
    }
    await handleRun(id);
  }

  return (
    <View style={s.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.container, isDesktop && s.containerDesktop]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.mainColumn}>
          {/* Top Hero Section */}
          <HeroSection
            statusLabel={statusLabel}
            hasResult={!!result}
            canRun={canRun}
            loading={loading}
            onEvaluate={() => {
              reset();
              handleRun();
            }}
          />

          {/* Selected Diagnosis Card */}
          <Pressable style={s.locationCard} onPress={() => setPickerOpen(true)}>
            <View style={s.locationCardIcon}>
              <Feather name="crosshair" size={18} color="#10A37F" />
            </View>
            <View style={s.locationCardBody}>
              <Text style={s.locationCardLabel}>Selected Diagnosis</Text>
              <Text style={s.locationCardTitle}>{selectedTitle}</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#40434A" />
          </Pressable>

          {/* Essential Patient Fields */}
          <PatientEssentials
            form={form}
            onChange={patch}
            ageUnitOptions={ageUnitOptions}
            weightPlaceholder={weightPlaceholder}
            surgicalPopulation={surgicalPopulation}
            onSurgicalPopulationChange={selectSurgicalPopulation}
            onTreatmentIntentToggle={toggleTreatmentIntent}
          />

          {/* Advanced Collapsible Options */}
          <AdvancedOptionsPanel
            form={form}
            onChange={patch}
            activeFilterCount={activeFilterCount}
            defaultExpanded={activeFilterCount > 0}
          />

          {/* Error Banner */}
          {error ? (
            <View style={s.errorAlert}>
              <Feather name="alert-circle" size={16} color={Theme.colors.error} />
              <Text style={s.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Evaluation Results (Non-scrollable nested container) */}
          {result ? (
            <EvaluationResultView
              result={result}
              onSwitchGuideline={handleGuidelineSwitch}
              switchingGuideline={switchingGuideline}
              onRunAgain={() => {
                reset();
                handleRun();
              }}
              treatmentIntent={form.treatmentIntent}
              surgicalPopulation={form.treatmentIntent === 'surgicalProphylaxis' ? surgicalPopulation : null}
              hasRenalImpairment={form.hasRenalImpairment}
              age={form.age}
              ageUnit={form.ageUnit}
              weight={form.weight}
              gender={form.gender}
              scrollable={false}
            />
          ) : null}
        </View>
      </ScrollView>

      {/* Diagnosis Picker Bottom Panel */}
      <DiagnosisPickerPanel
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleSelectDisease}
        surgicalOnly={form.treatmentIntent === 'surgicalProphylaxis'}
        includeLocalSurgical={protocolScopeManager.includeLocalSurgicalDiseases}
        surgicalProtocolCodes={protocolScopeManager.surgicalProtocolCodes}
        surgicalPopulation={form.treatmentIntent === 'surgicalProphylaxis' ? surgicalPopulation : null}
        nonSurgicalProphylaxisOnly={nonSurgicalProphylaxisOnly}
        nonSurgicalProphylaxisProtocolCodes={protocolScopeManager.nonSurgicalProphylaxisProtocolCodes}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
    height: '100%',
    backgroundColor: '#F5F7FA', // Warmer off-white background matching PREVIEW_THEME.colors.mist
  },
  container: {
    boxSizing: 'border-box' as any,
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  containerDesktop: {
    paddingHorizontal: 40,
  },
  mainColumn: {
    width: '100%',
    maxWidth: 580,
    gap: 16,
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: '#DDE3EA', // PREVIEW_THEME.colors.border
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0E0F12',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 1,
    zIndex: 10,
  },
  locationCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#E8F7F2', // PREVIEW_THEME.colors.greenSoft
    borderColor: 'rgba(16,163,127,0.18)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  locationCardBody: {
    flex: 1,
  },
  locationCardLabel: {
    color: '#40434A', // PREVIEW_THEME.colors.graphite
    fontSize: 14,
    marginBottom: 2,
    fontWeight: '500',
  },
  locationCardTitle: {
    color: '#0E0F12', // PREVIEW_THEME.colors.charcoal
    fontSize: 18,
    fontWeight: '600',
    fontFamily: Theme.fonts.heading,
  },
  errorAlert: {
    alignItems: 'center',
    backgroundColor: Theme.colors.errorLight,
    borderColor: Theme.colors.error,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 16,
  },
  errorText: {
    color: Theme.colors.errorDark,
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
});
