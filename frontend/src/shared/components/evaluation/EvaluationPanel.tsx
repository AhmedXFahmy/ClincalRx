import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { apiClient } from '@/shared/api/client';
import { DEFAULT_PATIENT_FORM, type AgeUnit, type PatientFormData } from '@/shared/store/evaluationStore';
import { useEvaluationRunner } from '@/shared/hooks/useEvaluationRunner';
import { TherapyCard } from '@/shared/components/ui/TherapyCard';
import { SafetyAlert } from '@/shared/components/ui/SafetyAlert';
import {
  getProtocolScope,
  getSelectedProtocolRefs,
  isProtocolRefEnabled,
  setProtocolScope,
  subscribeToProtocolScope,
  type ProtocolScope,
  type ProtocolScopeRef,
} from '@/shared/store/protocolScopeStore';
import type { AvailableGuideline, ClinicalScore, Disease, Guideline, RecommendationResult } from '@/shared/api/types';
import { Theme } from '@/shared/theme';
import {
  getKnownSurgicalProtocolCode,
  getKnownSurgicalProtocolCodes,
  type SurgicalPopulation,
} from '@/shared/data/surgicalProphylaxisCatalog';
import {
  getKnownNonSurgicalProphylaxisProtocolCode,
  getKnownNonSurgicalProphylaxisProtocolCodes,
} from '@/shared/data/nonSurgicalProphylaxisCatalog';
import { formatEstimatedWeightPlaceholder } from '@/shared/clinical/surgicalDoseDisplay';
import { DiagnosisPickerPanel } from './DiagnosisPickerPanel';

const SURGICAL_PROPHYLAXIS_GUIDELINE_REF = {
  id: 'SAP-SG-2022-local',
  code: 'SAP-SG-2022',
  title: 'National Surgical Antibiotic Prophylaxis Guideline (Singapore)',
};

const EGYPTIAN_SURGICAL_PROPHYLAXIS_GUIDELINE_REF = {
  id: 'SAP-EG-2022-local',
  code: 'SAP-EG-2022',
  title: 'National Guidance for Antimicrobial Prophylaxis in Surgery (Egypt)',
};

const SURGICAL_PROPHYLAXIS_FOOTER_NOTE =
  'IF patient already receiving antimicrobial\nAND current antimicrobial is appropriate for planned surgical prophylaxis\nTHEN give extra pre-op dose within 60 min before incision';

const SURGICAL_PROPHYLAXIS_RENAL_REDOSING_NOTE =
  '*IF patient has renal insufficiency/failure\nTHEN redosing may not be warranted or should be reassessed';

const NON_SURGICAL_PROPHYLAXIS_GUIDELINE_REF = {
  id: 'NSAP-EDA-2023',
  code: 'NSAP-EDA-2023',
  title: 'National Guidance for Non-Surgical Antimicrobial Prophylaxis',
};

const GUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type EligibilitySection = {
  title: string;
  items: string[];
};

type SourceGroup = {
  title: string;
  items: AvailableGuideline[];
};

const PREVIEW_THEME = {
  colors: {
    charcoal: '#0E0F12',
    slate: '#202123',
    mist: '#F5F7FA',
    steel: '#9EA1AA',
    graphite: '#40434A',
    green: '#10A37F',
    greenSoft: '#E8F7F2',
    azure: '#2B8FFF',
    border: '#DDE3EA',
    borderSoft: '#EEF2F6',
  },
  gradients: {
    header: ['#0E0F12', '#10A37F'] as [string, string],
    accent: ['#10A37F', '#2B8FFF'] as [string, string],
  },
  shadows: {
    quiet: {
      shadowColor: '#0E0F12',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 10,
      elevation: 1,
    },
    button: {
      shadowColor: '#10A37F',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 3,
    },
  },
};

function isMeaningfulClinicalScore(score: ClinicalScore) {
  return !(score.name.toLowerCase() === 'crcl' && score.riskLevel.toLowerCase() === 'unknown');
}

function cleanEligibilityItem(value: string) {
  return value.replace(/\s+/g, ' ').replace(/[.;]\s*$/, '').trim();
}

function splitMeningitisEligibility(evidenceText: string): EligibilitySection[] | null {
  const normalized = evidenceText.replace(/\s+/g, ' ').trim();
  const neisseriaMatch = normalized.match(/\bIf\s+Neisseria\s+meningitid(?:is|es):/i);

  if (!/Haemophilus\s+influenzae?\s+type\s+B/i.test(normalized) || !neisseriaMatch?.index) {
    return null;
  }

  const hibText = normalized
    .slice(0, neisseriaMatch.index)
    .replace(/^If\s+Haemophilus\s+influenzae?\s+type\s+B\s+\(Hib\):\s*/i, '');
  const neisseriaText = normalized.slice(neisseriaMatch.index + neisseriaMatch[0].length);

  const hibCloseContact = cleanEligibilityItem(hibText.match(/Close contact group:\s*(.*?)(?=\s+Daycare contact:|$)/i)?.[1] ?? '');
  let hibDaycare = cleanEligibilityItem(hibText.match(/Daycare contact:\s*(.*)$/i)?.[1] ?? '');
  if (hibDaycare && !/under-immunized/i.test(hibDaycare) && /within 60 days/i.test(hibDaycare)) {
    hibDaycare = `${hibDaycare} and unimmunized or under-immunized persons attend the facility`;
  }

  const neisseriaParts = neisseriaText
    .split(';')
    .map(cleanEligibilityItem)
    .filter(Boolean)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1));

  return [
    {
      title: 'Haemophilus influenzae type B (Hib)',
      items: [
        hibCloseContact ? `Close contact group: ${hibCloseContact}` : '',
        hibDaycare ? `Daycare contact: ${hibDaycare}` : '',
      ].filter(Boolean),
    },
    {
      title: 'Neisseria meningitidis',
      items: neisseriaParts,
    },
  ].filter((section) => section.items.length > 0);
}

function buildEligibilitySections(evidenceText?: string): EligibilitySection[] {
  if (!evidenceText?.trim()) return [];
  if (evidenceText.trim().startsWith('Source:')) return [];

  const meningitisSections = splitMeningitisEligibility(evidenceText);
  if (meningitisSections) return meningitisSections;

  const normalized = evidenceText.replace(/\s+/g, ' ').trim();
  const vulnerableMatch = normalized.match(/Vulnerable people:\s*(.*)$/i);
  const textToSplit = vulnerableMatch?.[1] ?? normalized;
  const items = textToSplit
    .split(/;\s+|\.\s+(?=[A-Z])/)
    .map(cleanEligibilityItem)
    .filter(Boolean);

  return [{ title: vulnerableMatch ? 'Vulnerable people' : 'Criteria', items: items.length > 0 ? items : [normalized] }];
}

function guidelineMatchesRef(
  guideline: Guideline,
  ref: { id: string; code?: string | null; title?: string | null },
) {
  return ref.id === guideline.id ||
    (Boolean(ref.code) && ref.code === guideline.code) ||
    (Boolean(ref.title) && ref.title === guideline.title);
}

function uniqueProtocolCodes(codes: string[]) {
  return Array.from(new Set(codes));
}

function protocolScopeRefFromGuideline(guideline: Guideline): ProtocolScopeRef {
  return {
    id: guideline.id,
    code: guideline.code,
    title: guideline.title,
  };
}

function findKnownProtocolGuideline(
  guidelines: Guideline[],
  fallback: { id: string; code: string; title: string },
) {
  return guidelines.find((guideline) =>
    guideline.code === fallback.code ||
    guideline.title === fallback.title ||
    guideline.id === fallback.id
  );
}

function buildSingleProtocolScope(ref: ProtocolScopeRef): ProtocolScope {
  return {
    guidelineId: ref.id,
    title: ref.title,
    guidelineIds: [ref.id],
    selectedProtocols: [ref],
  };
}

function getSingleSelectedProtocolRef(scope: ProtocolScope, guidelines: Guideline[]) {
  const refs = getSelectedProtocolRefs(scope) ?? [];
  for (const ref of refs) {
    const guideline = guidelines.find((item) => guidelineMatchesRef(item, ref));
    if (guideline) return protocolScopeRefFromGuideline(guideline);
    if (GUID_PATTERN.test(ref.id)) return ref;
  }

  return null;
}

function isSurgicalGuidelineTitle(value: string) {
  const text = value.toLowerCase();
  return text.includes('surgical') && !text.includes('non-surgical');
}

function isNonSurgicalGuidelineTitle(value: string) {
  return value.toLowerCase().includes('non-surgical');
}

function toAvailableGuideline(guideline: Guideline, currentGuidelineId?: string): AvailableGuideline {
  return {
    id: guideline.id,
    code: guideline.code,
    title: guideline.title,
    organization: guideline.organization ?? guideline.clinicalCategory ?? 'Clinical guideline',
    version: guideline.localVersion,
    isCurrentlySelected: guideline.id === currentGuidelineId || guideline.title === currentGuidelineId,
  };
}

function uniqueGuidelineOptions(items: AvailableGuideline[]) {
  const byKey = new Map<string, AvailableGuideline>();
  for (const item of items) {
    // Deduplicate by both code AND title to avoid items appearing twice
    const codeKey = (item.code || '').toUpperCase().trim();
    const titleKey = (item.title || '').toUpperCase().trim();
    const primaryKey = codeKey || titleKey || item.id.toUpperCase();
    const current = byKey.get(primaryKey);
    // Also check if same title already exists under a different code key
    const existingByTitle = titleKey
      ? Array.from(byKey.entries()).find(([, v]) => v.title.toUpperCase().trim() === titleKey)
      : undefined;
    if (existingByTitle) {
      // Same title found - update if this one is selected or has a better id
      if (item.isCurrentlySelected || (!existingByTitle[1].id && item.id)) {
        byKey.delete(existingByTitle[0]);
        byKey.set(primaryKey, item);
      }
      continue;
    }
    if (!current || (!current.id && item.id) || item.isCurrentlySelected) {
      byKey.set(primaryKey, item);
    }
  }
  return Array.from(byKey.values());
}

function buildSourceGroups(
  result: { guidelineId: string; guidelineName: string; availableGuidelines: AvailableGuideline[] } | null,
  guidelines: Guideline[],
  treatmentIntent?: string,
): SourceGroup[] {
  if (!result) return [];

  // Build the currently selected item if availableGuidelines from API is empty
  const available = result.availableGuidelines.length > 0
    ? result.availableGuidelines
    : [{
        id: result.guidelineId,
        code: '',
        title: result.guidelineName,
        organization: 'Clinical guideline',
        version: '',
        isCurrentlySelected: true,
      }];

  const currentGuidelineId = result.guidelineId;
  const currentTitle = result.guidelineName;

  // Determine which categories to show based on treatment intent
  const showSurgical = treatmentIntent === 'surgicalProphylaxis' || (!treatmentIntent && isSurgicalGuidelineTitle(currentTitle));
  const showNonSurgical = treatmentIntent === 'nonSurgicalProphylaxis' || (!treatmentIntent && isNonSurgicalGuidelineTitle(currentTitle));

  const groups: SourceGroup[] = [];

  if (showSurgical) {
    const surgicalGuidelines = guidelines
      .filter((g) => g.clinicalCategory === 'Surgical Prophylaxis' || isSurgicalGuidelineTitle(g.title))
      .map((g) => toAvailableGuideline(g, currentGuidelineId));
    const availSurgical = available.filter((item) => isSurgicalGuidelineTitle(item.title));
    const items = uniqueGuidelineOptions([...availSurgical, ...surgicalGuidelines]);
    for (const item of items) {
      item.isCurrentlySelected = item.id === currentGuidelineId || item.title === currentTitle;
    }
    if (items.length > 0) {
      groups.push({ title: 'Surgical Prophylaxis', items });
    }
  }

  if (showNonSurgical) {
    const nonSurgicalGuidelines = guidelines
      .filter((g) => g.clinicalCategory === 'Non-Surgical Antimicrobial Prophylaxis' || isNonSurgicalGuidelineTitle(g.title))
      .map((g) => toAvailableGuideline(g, currentGuidelineId));
    const availNonSurgical = available.filter((item) => isNonSurgicalGuidelineTitle(item.title));
    const items = uniqueGuidelineOptions([...availNonSurgical, ...nonSurgicalGuidelines]);
    for (const item of items) {
      item.isCurrentlySelected = item.id === currentGuidelineId || item.title === currentTitle;
    }
    if (items.length > 0) {
      groups.push({ title: 'Non-Surgical Prophylaxis', items });
    }
  }

  if (groups.length === 0) {
    groups.push({ title: 'Available Guidelines', items: uniqueGuidelineOptions(available) });
  }

  return groups.filter((group) => group.items.length > 0);
}

function getScopeSurgicalProtocolCodes(scope: ProtocolScope, guidelines: Guideline[]) {
  const refs = getSelectedProtocolRefs(scope);

  if (refs === null) {
    if (guidelines.length === 0) return null;

    return uniqueProtocolCodes(
      guidelines
        .filter((guideline) => guideline.status === 'Active')
        .map(getKnownSurgicalProtocolCode)
        .filter((code): code is string => Boolean(code)),
    );
  }

  const enrichedRefs = refs.map((ref) =>
    guidelines.find((guideline) => guidelineMatchesRef(guideline, ref)) ?? ref,
  );

  return getKnownSurgicalProtocolCodes(enrichedRefs);
}

function getScopeNonSurgicalProphylaxisProtocolCodes(scope: ProtocolScope, guidelines: Guideline[]) {
  const refs = getSelectedProtocolRefs(scope);

  if (refs === null) {
    if (guidelines.length === 0) return null;

    return uniqueProtocolCodes(
      guidelines
        .filter((guideline) => guideline.status === 'Active')
        .map(getKnownNonSurgicalProphylaxisProtocolCode)
        .filter((code): code is string => Boolean(code)),
    );
  }

  const enrichedRefs = refs.map((ref) =>
    guidelines.find((guideline) => guidelineMatchesRef(guideline, ref)) ?? ref,
  );

  return getKnownNonSurgicalProphylaxisProtocolCodes(enrichedRefs);
}

function SectionLabel({ text, required = false }: { text: string; required?: boolean }) {
  return (
    <Text style={s.sectionLabel}>
      {text}
      {required ? <Text style={s.requiredMark}> *</Text> : null}
    </Text>
  );
}

function InputField({
  value,
  onChange,
  placeholder,
  kbType = 'default',
  onFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  kbType?: 'default' | 'numeric';
  onFocus?: () => void;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      style={s.input}
      placeholder={placeholder}
      placeholderTextColor={Theme.colors.text.light}
      keyboardType={kbType as any}
      onFocus={onFocus}
    />
  );
}

function ToggleChip({
  active,
  label,
  onPress,
  activeColor = PREVIEW_THEME.colors.green,
  large = false,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
  activeColor?: string;
  large?: boolean;
}) {
  const activeBgColor = activeColor === Theme.colors.brandRed ? Theme.colors.brandRedSoft : PREVIEW_THEME.colors.greenSoft;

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
      <Text style={[s.toggleChipText, large && s.toggleChipTextLarge, active && { color: activeColor }]}>{label}</Text>
    </Pressable>
  );
}

function SmallCheckbox({
  checked,
  label,
  onPress,
}: {
  checked: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onPress}
      style={({ pressed }) => [s.checkboxRow, pressed && s.pressed]}
    >
      <View style={[s.checkboxBox, checked && s.checkboxBoxActive]}>
        {checked ? <Feather name="check" size={12} color={Theme.colors.surface} /> : null}
      </View>
      <Text style={s.checkboxLabel}>{label}</Text>
    </Pressable>
  );
}

function ActiveProtocolBadge({ title, version }: { title: string; version?: string }) {
  return (
    <View style={s.activeProtocolBadge}>
      <View style={s.activeProtocolDot} />
      <Text style={s.activeProtocolText} numberOfLines={1}>{title}</Text>
      {version ? <Text style={s.activeProtocolVersion}>{version}</Text> : null}
    </View>
  );
}

export function EvaluationPanel() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [form, setForm] = useState<PatientFormData>(DEFAULT_PATIENT_FORM);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [switchingGuideline, setSwitchingGuideline] = useState(false);
  const [protocolScope, setProtocolScopeState] = useState<ProtocolScope>(() => getProtocolScope());
  const [guidelines, setGuidelines] = useState<Guideline[]>([]);
  const [surgicalPopulation, setSurgicalPopulation] = useState<SurgicalPopulation>('adultPediatric');

  const { result, loading, error, run, reset } = useEvaluationRunner();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (result) {
      fadeAnim.setValue(0);
      slideAnim.setValue(20);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [result, fadeAnim, slideAnim]);

  useEffect(() => {
    setProtocolScopeState(getProtocolScope());
    return subscribeToProtocolScope(setProtocolScopeState);
  }, []);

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

  const hasAgeForDose = Boolean(form.age.trim() && form.ageUnit);
  const hasWeightForDose = Boolean(form.weight.trim());
  const patientDoseInputReady = form.treatmentIntent !== 'surgicalProphylaxis' || hasAgeForDose || hasWeightForDose;
  const canRun = Boolean((form.selectedDiseaseCode || form.query.trim()) && patientDoseInputReady);
  const selectedTitle = form.selectedDiseaseName || form.selectedDiseaseCode || 'Select a diagnosis';
  const showDaysAgeUnit = form.treatmentIntent === 'surgicalProphylaxis' && surgicalPopulation === 'neonate';
  const ageUnitOptions: AgeUnit[] = showDaysAgeUnit ? ['days', 'months', 'years'] : ['months', 'years'];
  
  const statusLabel = loading ? 'Analyzing...' : result ? 'Evaluation Complete' : canRun ? 'Ready to Evaluate' : patientDoseInputReady ? 'Not Evaluated' : 'Age or Weight Required';
  const weightPlaceholder = formatEstimatedWeightPlaceholder({
    age: form.age,
    ageUnit: form.ageUnit,
    weight: form.weight,
    gender: form.gender,
    surgicalPopulation: form.treatmentIntent === 'surgicalProphylaxis' ? surgicalPopulation : null,
  });

  const isSurgicalProphylaxisResult = result?.diagnosisCode.toUpperCase().startsWith('SURG_') ?? false;
  const sourceGroups = useMemo(() => buildSourceGroups(result, guidelines, form.treatmentIntent), [guidelines, result, form.treatmentIntent]);
  const surgicalProtocolCodes = useMemo(
    () => getScopeSurgicalProtocolCodes(protocolScope, guidelines),
    [guidelines, protocolScope],
  );
  const nonSurgicalProphylaxisProtocolCodes = useMemo(
    () => getScopeNonSurgicalProphylaxisProtocolCodes(protocolScope, guidelines),
    [guidelines, protocolScope],
  );
  const includeLocalSurgicalDiseases = surgicalProtocolCodes === null || surgicalProtocolCodes.length > 0;
  const nonSurgicalProphylaxisOnly =
    form.treatmentIntent === 'nonSurgicalProphylaxis' ||
    (form.treatmentIntent !== 'surgicalProphylaxis' &&
    nonSurgicalProphylaxisProtocolCodes !== null &&
    nonSurgicalProphylaxisProtocolCodes.length > 0 &&
    surgicalProtocolCodes !== null &&
    surgicalProtocolCodes.length === 0);
  const groupedRecs = useMemo(() => {
    if (!result) return [] as RecommendationResult[][];
    return Object.values(result.recommendations.reduce<Record<number, RecommendationResult[]>>((acc, rec) => {
      const key = rec.therapyLineOrder;
      if (!acc[key]) acc[key] = [];
      acc[key].push(rec);
      return acc;
    }, {}));
  }, [result]);
  const visibleClinicalScores = useMemo(
    () => result?.clinicalScores.filter(isMeaningfulClinicalScore) ?? [],
    [result],
  );
  const eligibilitySections = useMemo(
    () => buildEligibilitySections(result?.evidenceText),
    [result?.evidenceText],
  );
  const recommendationSummary = `${result?.recommendations.length ?? 0} therapy recommendations`;

  function patch(p: Partial<PatientFormData>) {
    setForm((prev) => ({ ...prev, ...p }));
  }

  function applySingleKnownProtocolScope(fallback: { id: string; code: string; title: string }) {
    const guideline = findKnownProtocolGuideline(guidelines, fallback);
    const ref = guideline ? protocolScopeRefFromGuideline(guideline) : fallback;
    const nextScope = buildSingleProtocolScope(ref);
    setProtocolScope(nextScope);
    setProtocolScopeState(nextScope);
  }

  function applyProtocolScopeForIntent(value: PatientFormData['treatmentIntent']) {
    if (value === 'surgicalProphylaxis') {
      const existingRef = getSingleSelectedProtocolRef(protocolScope, guidelines);
      const existingCode = existingRef ? getKnownSurgicalProtocolCode(existingRef) : null;
      if (existingRef && existingCode) {
        const nextScope = buildSingleProtocolScope(existingRef);
        setProtocolScope(nextScope);
        setProtocolScopeState(nextScope);
        return;
      }

      const guideline = findKnownProtocolGuideline(guidelines, SURGICAL_PROPHYLAXIS_GUIDELINE_REF);
      const ref = guideline ? protocolScopeRefFromGuideline(guideline) : SURGICAL_PROPHYLAXIS_GUIDELINE_REF;
      const nextScope = buildSingleProtocolScope(ref);
      setProtocolScope(nextScope);
      setProtocolScopeState(nextScope);
      return;
    }

    if (value === 'nonSurgicalProphylaxis') {
      const existingRef = getSingleSelectedProtocolRef(protocolScope, guidelines);
      const existingCode = existingRef ? getKnownNonSurgicalProphylaxisProtocolCode(existingRef) : null;
      if (existingRef && existingCode) {
        const nextScope = buildSingleProtocolScope(existingRef);
        setProtocolScope(nextScope);
        setProtocolScopeState(nextScope);
        return;
      }

      const guideline = findKnownProtocolGuideline(guidelines, NON_SURGICAL_PROPHYLAXIS_GUIDELINE_REF);
      const ref = guideline ? protocolScopeRefFromGuideline(guideline) : NON_SURGICAL_PROPHYLAXIS_GUIDELINE_REF;
      const nextScope = buildSingleProtocolScope(ref);
      setProtocolScope(nextScope);
      setProtocolScopeState(nextScope);
    }
  }

  function toggleTreatmentIntent(value: PatientFormData['treatmentIntent']) {
    const nextIntent = form.treatmentIntent === value ? '' : value;
    if (nextIntent === 'surgicalProphylaxis' || nextIntent === 'nonSurgicalProphylaxis') {
      applyProtocolScopeForIntent(nextIntent);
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
      applySingleKnownProtocolScope(EGYPTIAN_SURGICAL_PROPHYLAXIS_GUIDELINE_REF);
    }
    patch({
      selectedDiseaseCode: '',
      selectedDiseaseName: '',
      query: '',
      ageUnit: value === 'neonate' || form.ageUnit !== 'days' ? form.ageUnit : '',
    });
  }

  function toggleCareSetting(value: PatientFormData['careSetting']) {
    patch({ careSetting: form.careSetting === value ? '' : value });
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
    setProtocolScopeState(normalizedProtocolScope);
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

    // Handle surgical protocol switching
    if (knownSurgicalCode) {
      const ref = guideline
        ? protocolScopeRefFromGuideline(guideline)
        : { id, code: selectedOption?.code ?? knownSurgicalCode, title: selectedOption?.title ?? id };
      const nextScope: ProtocolScope = {
        guidelineId: ref.id,
        title: ref.title,
        guidelineIds: [ref.id],
        selectedProtocols: [ref],
      };
      setProtocolScope(nextScope);
      setProtocolScopeState(nextScope);
      await handleRun(null);
      return;
    }

    // Handle non-surgical protocol switching
    if (knownNonSurgicalCode) {
      const ref = guideline
        ? protocolScopeRefFromGuideline(guideline)
        : { id, code: selectedOption?.code ?? knownNonSurgicalCode, title: selectedOption?.title ?? id };
      const nextScope: ProtocolScope = {
        guidelineId: ref.id,
        title: ref.title,
        guidelineIds: [ref.id],
        selectedProtocols: [ref],
      };
      setProtocolScope(nextScope);
      setProtocolScopeState(nextScope);
      await handleRun(null);
      return;
    }

    // Fallback: switch by guideline ID
    if (guideline) {
      const ref = protocolScopeRefFromGuideline(guideline);
      const nextScope: ProtocolScope = {
        guidelineId: ref.id,
        title: ref.title,
        guidelineIds: [ref.id],
        selectedProtocols: [ref],
      };
      setProtocolScope(nextScope);
      setProtocolScopeState(nextScope);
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
          <LinearGradient
            colors={PREVIEW_THEME.gradients.header}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.heroPanel}
          >
            <View style={s.heroCompactLayout}>
              <View style={s.heroInfo}>
                <View style={s.heroTitleRow}>
                  <Feather name="activity" size={20} color={Theme.colors.surface} />
                  <Text style={s.heroTitle}>ClinicalRx</Text>
                </View>
                <View style={s.statusBadge}>
                  <Feather name={result ? "shield" : "unlock"} size={14} color={Theme.colors.surface} />
                  <Text style={s.statusBadgeText}>{statusLabel}</Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => { reset(); handleRun(); }}
                disabled={!canRun || loading}
                style={({ pressed }) => [
                  s.compactRunButton,
                  (!canRun || loading) && s.pillButtonDisabled,
                  pressed && s.pillButtonPressed,
                  result && s.compactRunButtonSuccess
                ]}
              >
                {loading ? (
                  <ActivityIndicator color={PREVIEW_THEME.colors.green} size="small" />
                ) : (
                  <Feather name={result ? "refresh-cw" : "play"} size={16} color={result ? Theme.colors.surface : PREVIEW_THEME.colors.green} />
                )}
                <Text style={[s.compactRunButtonText, result && { color: Theme.colors.surface }]}>
                  {result ? 'Restart' : 'Evaluate'}
                </Text>
              </Pressable>
            </View>
          </LinearGradient>

          {/* Selected Diagnosis Card (Clickable to open picker) */}
          <Pressable 
            style={s.locationCard} 
            onPress={() => setPickerOpen(true)}
          >
            <View style={s.locationCardIcon}>
              <Feather name="crosshair" size={18} color={PREVIEW_THEME.colors.green} />
            </View>
            <View style={s.locationCardBody}>
              <Text style={s.locationCardLabel}>Selected Diagnosis</Text>
              <Text style={s.locationCardTitle}>{selectedTitle}</Text>
            </View>
            <Feather name="chevron-right" size={20} color={PREVIEW_THEME.colors.graphite} />
          </Pressable>

          {/* 2x2 Grid Info Cards */}
          <View style={s.gridContainer}>
            {/* Treatment Intent */}
            <View style={s.gridCard}>
               <Text style={s.gridCardLabel}>Treatment Intent</Text>
               <View style={s.chipGroupWrap}>
                  <ToggleChip large active={form.treatmentIntent === 'surgicalProphylaxis'} label="Surgical Prophylaxis" onPress={() => toggleTreatmentIntent('surgicalProphylaxis')} />
                  <ToggleChip large active={form.treatmentIntent === 'nonSurgicalProphylaxis'} label="Non-surgical Prophylaxis" onPress={() => toggleTreatmentIntent('nonSurgicalProphylaxis')} />
                  <ToggleChip large active={form.treatmentIntent === 'empiricalTreatment'} label="Empirical" onPress={() => toggleTreatmentIntent('empiricalTreatment')} activeColor={PREVIEW_THEME.colors.azure} />
                  <ToggleChip large active={form.treatmentIntent === 'standardTreatment'} label="Standard" onPress={() => toggleTreatmentIntent('standardTreatment')} activeColor={PREVIEW_THEME.colors.graphite} />
               </View>
               {form.treatmentIntent === 'surgicalProphylaxis' ? (
                 <View style={s.surgicalPopulationBox}>
                   <Text style={s.surgicalPopulationLabel}>Surgical section</Text>
                   <View style={s.chipGroupWrap}>
                     <ToggleChip active={surgicalPopulation === 'adultPediatric'} label="Adult & Pediatric" onPress={() => selectSurgicalPopulation('adultPediatric')} />
                     <ToggleChip active={surgicalPopulation === 'neonate'} label="Neonates" onPress={() => selectSurgicalPopulation('neonate')} activeColor={PREVIEW_THEME.colors.azure} />
                   </View>
                 </View>
               ) : null}
            </View>

            {/* Setting */}
            <View style={s.gridCard}>
               <View style={s.gridCardHeader}>
                  <Text style={s.gridCardLabel}>Care Setting</Text>
                  <Feather name="clock" size={14} color={Theme.colors.text.muted} />
               </View>
               <View style={s.chipGroupWrap}>
                 <ToggleChip active={form.careSetting === 'outpatient'} label="Out" onPress={() => toggleCareSetting('outpatient')} />
                 <ToggleChip active={form.careSetting === 'inpatient'} label="In" onPress={() => toggleCareSetting('inpatient')} />
                 <ToggleChip active={form.careSetting === 'icu'} label="ICU" onPress={() => toggleCareSetting('icu')} activeColor={Theme.colors.brandRed} />
               </View>
            </View>
             {/* Patient */}
             <View style={s.gridCard}>
                <View style={s.gridCardHeader}>
                   <Text style={s.gridCardLabel}>Patient Profile</Text>
                   <Feather name="user-check" size={15} color={PREVIEW_THEME.colors.green} />
                </View>
                
                <View style={s.profileRow}>
                  {/* Age Field */}
                  <View style={s.profileField}>
                     <View style={s.fieldLabelRow}>
                        <SectionLabel text="Age" required />
                        <View style={s.segmentedContainer}>
                          {ageUnitOptions.map((unit) => (
                            <Pressable
                              key={unit}
                              onPress={() => patch({ ageUnit: unit })}
                              style={[
                                s.segmentedSegment,
                                form.ageUnit === unit && s.segmentedSegmentActive
                              ]}
                            >
                              <Text style={[
                                s.segmentedSegmentText,
                                form.ageUnit === unit && s.segmentedSegmentTextActive
                              ]}>
                                {unit === 'days' ? 'Days' : unit === 'months' ? 'Months' : 'Years'}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                     </View>
                     <View style={s.inputContainer}>
                        <Feather name="calendar" size={15} color={Theme.colors.text.muted} style={s.inputIcon} />
                        <TextInput
                          value={form.age}
                          onChangeText={(v) => patch({ age: v })}
                          style={s.modernInput}
                          placeholder="45"
                          placeholderTextColor={Theme.colors.text.muted}
                          keyboardType="numeric"
                        />
                     </View>
                  </View>

                  {/* Weight Field */}
                  <View style={s.profileField}>
                     <SectionLabel text="Weight" required />
                     <View style={s.inputContainer}>
                        <Feather name="activity" size={15} color={Theme.colors.text.muted} style={s.inputIcon} />
                        <TextInput
                          value={form.weight}
                          onChangeText={(v) => patch({ weight: v })}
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

                <View style={s.obeseContainer}>
                  <ToggleChip
                    active={form.hasObesity}
                    label="Obese? (BMI ≥ 30)"
                    onPress={() => patch({ hasObesity: !form.hasObesity })}
                    activeColor={Theme.colors.warning}
                    large
                  />
                </View>
             </View>
            {/* Gender & Pregnancy Card */}
            <View style={s.genderPregnancyCard}>
               <View style={s.gridCardHeader}>
                  <View style={s.headerTitleWithIcon}>
                     <Feather name="user" size={16} color={Theme.colors.text.muted} style={{ marginRight: 6 }} />
                     <Text style={[s.gridCardLabel, { marginBottom: 0 }]}>Gender & Pregnancy</Text>
                  </View>
                  {Boolean(form.gender === 'female' && form.pregnancyStatus && form.pregnancyStatus !== 'Not Pregnant') && (
                     <View style={s.safetyBadge}>
                        <Feather name="shield" size={11} color={Theme.colors.brandRed} style={{ marginRight: 3 }} />
                        <Text style={s.safetyBadgeText}>Safety Alert</Text>
                     </View>
                  )}
               </View>

               {/* Gender Segmented Selection */}
               <View style={s.genderContainer}>
                  <Pressable
                     onPress={() => patch({ gender: 'male', pregnancyStatus: 'Not Pregnant' })}
                     style={[
                        s.genderOptionBtn,
                        form.gender === 'male' && s.genderOptionBtnActiveMale
                     ]}
                  >
                     <Feather 
                        name="user" 
                        size={15} 
                        color={form.gender === 'male' ? '#0070F3' : Theme.colors.text.secondary} 
                        style={{ marginRight: 4 }} 
                     />
                     <Text style={[
                        s.genderOptionText,
                        form.gender === 'male' && s.genderOptionTextActiveMale
                     ]}>
                        Male
                     </Text>
                  </Pressable>

                  <Pressable
                     onPress={() => patch({ gender: 'female' })}
                     style={[
                        s.genderOptionBtn,
                        form.gender === 'female' && s.genderOptionBtnActiveFemale
                     ]}
                  >
                     <Feather 
                        name="user" 
                        size={15} 
                        color={form.gender === 'female' ? Theme.colors.brandRed : Theme.colors.text.secondary} 
                        style={{ marginRight: 4 }} 
                     />
                     <Text style={[
                        s.genderOptionText,
                        form.gender === 'female' && s.genderOptionTextActiveFemale
                     ]}>
                        Female
                     </Text>
                  </Pressable>

                  <Pressable
                     onPress={() => patch({ gender: 'unknown', pregnancyStatus: 'Not Pregnant' })}
                     style={[
                        s.genderOptionBtn,
                        form.gender === 'unknown' && s.genderOptionBtnActiveUnknown
                     ]}
                     accessibilityRole="button"
                  >
                     <Feather 
                        name="help-circle" 
                        size={14} 
                        color={form.gender === 'unknown' ? '#4B5563' : Theme.colors.text.secondary} 
                        style={{ marginRight: 4 }} 
                     />
                     <Text style={[
                        s.genderOptionText,
                        form.gender === 'unknown' && s.genderOptionTextActiveUnknown
                     ]}>
                        Unknown
                     </Text>
                  </Pressable>
               </View>

               {/* Pregnancy Status Section (Female Only) */}
               {form.gender === 'female' && (
                  <View style={s.pregnancyStatusContainer}>
                     <Text style={s.pregnancySubTitle}>Pregnancy & Lactation Status</Text>
                     
                     <View style={s.pregnancyGrid}>
                        {/* Row 1: Not Pregnant */}
                        <Pressable
                           onPress={() => patch({ pregnancyStatus: 'Not Pregnant' })}
                           style={[
                              s.pregOptionBtn,
                              form.pregnancyStatus === 'Not Pregnant' && s.pregOptionBtnActiveSafe
                           ]}
                        >
                           <View style={[
                              s.pregRadio, 
                              form.pregnancyStatus === 'Not Pregnant' && s.pregRadioActiveSafe
                           ]}>
                              {form.pregnancyStatus === 'Not Pregnant' && <View style={s.pregRadioDotSafe} />}
                           </View>
                           <Text style={[
                              s.pregOptionText,
                              form.pregnancyStatus === 'Not Pregnant' && s.pregOptionTextActiveSafe
                           ]}>
                              Not Pregnant
                           </Text>
                        </Pressable>

                        {/* Row 2: Trimesters */}
                        <View style={s.pregGridRow}>
                           <Pressable
                              onPress={() => patch({ pregnancyStatus: '1st Trimester' })}
                              style={[
                                 s.pregOptionBtn,
                                 { flex: 1 },
                                 form.pregnancyStatus === '1st Trimester' && s.pregOptionBtnActiveAlert
                              ]}
                           >
                              <View style={[
                                 s.pregRadio, 
                                 form.pregnancyStatus === '1st Trimester' && s.pregRadioActiveAlert
                              ]}>
                                 {form.pregnancyStatus === '1st Trimester' && <View style={s.pregRadioDotAlert} />}
                              </View>
                              <Text style={[
                                 s.pregOptionText,
                                 form.pregnancyStatus === '1st Trimester' && s.pregOptionTextActiveAlert
                              ]}>
                                 1st Tri
                              </Text>
                           </Pressable>

                           <Pressable
                              onPress={() => patch({ pregnancyStatus: '2nd Trimester' })}
                              style={[
                                 s.pregOptionBtn,
                                 { flex: 1 },
                                 form.pregnancyStatus === '2nd Trimester' && s.pregOptionBtnActiveAlert
                              ]}
                           >
                              <View style={[
                                 s.pregRadio, 
                                 form.pregnancyStatus === '2nd Trimester' && s.pregRadioActiveAlert
                              ]}>
                                 {form.pregnancyStatus === '2nd Trimester' && <View style={s.pregRadioDotAlert} />}
                              </View>
                              <Text style={[
                                 s.pregOptionText,
                                 form.pregnancyStatus === '2nd Trimester' && s.pregOptionTextActiveAlert
                              ]}>
                                 2nd Tri
                              </Text>
                           </Pressable>

                           <Pressable
                              onPress={() => patch({ pregnancyStatus: '3rd Trimester' })}
                              style={[
                                 s.pregOptionBtn,
                                 { flex: 1 },
                                 form.pregnancyStatus === '3rd Trimester' && s.pregOptionBtnActiveAlert
                              ]}
                           >
                              <View style={[
                                 s.pregRadio, 
                                 form.pregnancyStatus === '3rd Trimester' && s.pregRadioActiveAlert
                              ]}>
                                 {form.pregnancyStatus === '3rd Trimester' && <View style={s.pregRadioDotAlert} />}
                              </View>
                              <Text style={[
                                 s.pregOptionText,
                                 form.pregnancyStatus === '3rd Trimester' && s.pregOptionTextActiveAlert
                              ]}>
                                 3rd Tri
                              </Text>
                           </Pressable>
                        </View>

                        {/* Row 3: Lactating */}
                        <Pressable
                           onPress={() => patch({ pregnancyStatus: 'Lactating' })}
                           style={[
                              s.pregOptionBtn,
                              form.pregnancyStatus === 'Lactating' && s.pregOptionBtnActiveAlert
                           ]}
                        >
                           <View style={[
                              s.pregRadio, 
                              form.pregnancyStatus === 'Lactating' && s.pregRadioActiveAlert
                           ]}>
                              {form.pregnancyStatus === 'Lactating' && <View style={s.pregRadioDotAlert} />}
                           </View>
                           <Text style={[
                              s.pregOptionText,
                              form.pregnancyStatus === 'Lactating' && s.pregOptionTextActiveAlert
                           ]}>
                              Lactating / Breastfeeding
                           </Text>
                        </Pressable>
                     </View>
                  </View>
               )}
            </View>
          </View>

          {/* Clinical Status Card */}
          <View style={s.card}>
            <Text style={s.clinicalStatusTitle}>Clinical Status</Text>
            <View style={s.chipGroupWrap}>
              <ToggleChip active={form.hasRenalImpairment} label="Renal impairment" onPress={() => patch({ hasRenalImpairment: !form.hasRenalImpairment })} activeColor={Theme.colors.warning} />
              <ToggleChip active={form.hasHepaticImpairment} label="Hepatic impairment" onPress={() => patch({ hasHepaticImpairment: !form.hasHepaticImpairment })} activeColor={Theme.colors.brandRed} />
              <ToggleChip active={form.confusion} label="Confusion" onPress={() => patch({ confusion: !form.confusion })} activeColor={PREVIEW_THEME.colors.azure} />
            </View>

            {form.hasRenalImpairment ? (
              <View style={s.inlinePanel}>
                <SectionLabel text="CrCl" />
                <InputField value={form.crCl} onChange={(v) => patch({ crCl: v })} placeholder="25" kbType="numeric" />
              </View>
            ) : null}

            {form.hasHepaticImpairment ? (
              <View style={s.inlinePanel}>
                <SectionLabel text="Child-Pugh" />
                <View style={s.chipGroup}>
                  {(['A', 'B', 'C'] as const).map((c) => (
                    <ToggleChip key={c} active={form.childPughClass === c} label={`Class ${c}`} onPress={() => patch({ childPughClass: c })} activeColor={Theme.colors.brandRed} />
                  ))}
                </View>
              </View>
            ) : null}

            <View style={s.fieldStack}>
              <View>
                <SectionLabel text="Allergies" />
                <View style={s.iconInput}>
                  <Feather name="alert-triangle" size={14} color={Theme.colors.text.muted} />
                  <TextInput value={form.allergy} onChangeText={(v) => patch({ allergy: v })} style={s.searchInput} placeholder="e.g. penicillin" placeholderTextColor={Theme.colors.text.muted} />
                </View>
              </View>
              <View>
                <SectionLabel text="Comorbidities" />
                <View style={s.iconInput}>
                  <Feather name="activity" size={14} color={Theme.colors.text.muted} />
                  <TextInput value={form.comorbidities} onChangeText={(v) => patch({ comorbidities: v })} style={s.searchInput} placeholder="diabetes, heart failure" placeholderTextColor={Theme.colors.text.muted} />
                </View>
              </View>
              <View>
                <SectionLabel text="Current medications" />
                <View style={s.iconInput}>
                  <Feather name="list" size={14} color={Theme.colors.text.muted} />
                  <TextInput value={form.currentMedications} onChangeText={(v) => patch({ currentMedications: v })} style={s.searchInput} placeholder="warfarin, metformin" placeholderTextColor={Theme.colors.text.muted} />
                </View>
              </View>
            </View>

          </View>

          {/* Error & Loading */}
          {error ? (
            <View style={s.errorAlert}>
              <Feather name="alert-circle" size={16} color={Theme.colors.error} />
              <Text style={s.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Results Area */}
          {result ? (
            <Animated.View style={[s.resultsContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <ActiveProtocolBadge title={result.guidelineName} version={result.guidelineVersion} />

              {!isSurgicalProphylaxisResult ? (
                <View style={s.resultHeaderCard}>
                  <LinearGradient
                    colors={PREVIEW_THEME.gradients.accent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={s.resultHeaderGradient}
                  />
                  <View style={s.resultHeaderTop}>
                    <View style={s.resultHeaderText}>
                      <Text style={s.resultTitle}>{result.diseaseName}</Text>
                      <Text style={s.resultSub}>{recommendationSummary}</Text>
                      <Text style={s.resultGuidelineName}>{result.guidelineName}</Text>
                    </View>
                  </View>
                </View>
              ) : null}

              {visibleClinicalScores.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.scoresList}>
                  {visibleClinicalScores.map((sc) => (
                    <View key={sc.name} style={s.scoreBox}>
                      <Text style={s.scoreBoxVal}>{sc.score}</Text>
                      <View>
                        <Text style={s.scoreBoxName}>{sc.name}</Text>
                        <Text style={s.scoreBoxRisk}>{sc.riskLevel}</Text>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              ) : null}

              {result.evidenceText ? (
                isSurgicalProphylaxisResult ? (
                  <View style={s.eligibilityAlert}>
                    <View style={s.eligibilityHeaderRow}>
                      <Feather name="file-text" size={16} color={PREVIEW_THEME.colors.azure} />
                      <Text style={s.eligibilityTitle}>Notes</Text>
                    </View>
                    <View style={[s.eligibilitySectionCard, { marginTop: 8 }]}>
                      <Text style={s.eligibilityText}>{result.evidenceText}</Text>
                    </View>
                  </View>
                ) : eligibilitySections.length > 0 ? (
                  <View style={s.eligibilityAlert}>
                    <View style={s.eligibilityHeaderRow}>
                      <Feather name="users" size={16} color={PREVIEW_THEME.colors.azure} />
                      <Text style={s.eligibilityTitle}>Eligibility &amp; Vulnerability Criteria</Text>
                    </View>
                    <View style={s.eligibilitySectionList}>
                      {eligibilitySections.map((section) => (
                        <View key={section.title} style={s.eligibilitySectionCard}>
                          <View style={s.eligibilitySectionHeader}>
                            <View style={s.eligibilitySectionIcon}>
                              <Feather name="check" size={12} color={PREVIEW_THEME.colors.azure} />
                            </View>
                            <Text style={s.eligibilitySectionTitle}>{section.title}</Text>
                          </View>
                          {section.items.map((item) => (
                            <View key={item} style={s.eligibilityBulletRow}>
                              <View style={s.eligibilityBulletDot} />
                              <Text style={s.eligibilityText}>{item}</Text>
                            </View>
                          ))}
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null
              ) : null}

              {result.safetyAlerts.map((a, i) => (
                <SafetyAlert key={`${a.message}-${i}`} type="info" message={a.message} />
              ))}

              <View style={s.cardsGrid}>
                {groupedRecs.map((group, i) => {
                  const first = group[0];
                  return (
                    <TherapyCard
                      key={`${first.therapyLine}-${i}`}
                      therapyLine={first.therapyLine}
                      therapyLineOrder={first.therapyLineOrder}
                      therapyLineRationale={first.therapyLineRationale}
                      sourceGuidelineTitle={first.sourceGuideline.title}
                      sourceGuidelineSectionTitle={first.sourceGuideline.sectionTitle}
                      sourceFooterNote={form.treatmentIntent === 'surgicalProphylaxis' ? SURGICAL_PROPHYLAXIS_FOOTER_NOTE : undefined}
                      redosingIntervalOverride={form.treatmentIntent === 'surgicalProphylaxis' && form.hasRenalImpairment ? SURGICAL_PROPHYLAXIS_RENAL_REDOSING_NOTE : undefined}
                      doseAudience={form.treatmentIntent === 'surgicalProphylaxis' ? surgicalPopulation : null}
                      patientContext={form.treatmentIntent === 'surgicalProphylaxis' ? {
                        age: form.age,
                        ageUnit: form.ageUnit,
                        weight: form.weight,
                        gender: form.gender,
                        surgicalPopulation,
                      } : undefined}
                      drugs={group}
                    />
                  );
                })}
              </View>

            </Animated.View>
          ) : null}
          
        </View>
      </ScrollView>

      {/* Slide-in Picker Panel */}
      <DiagnosisPickerPanel 
         visible={pickerOpen} 
         onClose={() => setPickerOpen(false)} 
         onSelect={handleSelectDisease}
         surgicalOnly={form.treatmentIntent === 'surgicalProphylaxis'}
         includeLocalSurgical={includeLocalSurgicalDiseases}
         surgicalProtocolCodes={surgicalProtocolCodes}
         surgicalPopulation={form.treatmentIntent === 'surgicalProphylaxis' ? surgicalPopulation : null}
         nonSurgicalProphylaxisOnly={nonSurgicalProphylaxisOnly}
         nonSurgicalProphylaxisProtocolCodes={nonSurgicalProphylaxisProtocolCodes}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
    height: '100%',
    backgroundColor: PREVIEW_THEME.colors.mist,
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
    maxWidth: 580, // Single column max width, slightly narrower for better focus
    gap: 16,
  },
  heroPanel: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    padding: 24,
    paddingBottom: 40,
    marginBottom: -24,
  },
  heroCompactLayout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  heroInfo: {
    flex: 1,
    gap: 6,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroTitle: {
    color: Theme.colors.surface,
    fontSize: 20,
    fontWeight: '700',
    fontFamily: Theme.fonts.heading,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadgeText: {
    color: 'rgba(245,247,250,0.92)',
    fontSize: 13,
    fontWeight: '600',
  },
  compactRunButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: 'rgba(16,163,127,0.22)',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    gap: 8,
    ...PREVIEW_THEME.shadows.button,
  },
  compactRunButtonSuccess: {
    backgroundColor: PREVIEW_THEME.colors.green,
  },
  compactRunButtonText: {
    color: PREVIEW_THEME.colors.green,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Theme.fonts.main,
  },
  pillButtonDisabled: {
    opacity: 0.6,
  },
  pillButtonPressed: {
    transform: [{ scale: 0.96 }],
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: PREVIEW_THEME.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    ...PREVIEW_THEME.shadows.quiet,
    zIndex: 10,
  },
  locationCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: PREVIEW_THEME.colors.greenSoft,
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
    color: PREVIEW_THEME.colors.graphite,
    fontSize: 14,
    marginBottom: 2,
    fontWeight: '500',
  },
  locationCardTitle: {
    color: PREVIEW_THEME.colors.charcoal,
    fontSize: 18,
    fontWeight: '600',
    fontFamily: Theme.fonts.heading,
  },
  guidelineScopeCard: {
    backgroundColor: Theme.colors.surface,
    borderColor: PREVIEW_THEME.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    gap: 10,
    padding: 16,
    ...PREVIEW_THEME.shadows.quiet,
  },
  guidelineScopeHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  guidelineScopeHeaderRight: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  clearScopeButton: {
    alignItems: 'center',
    backgroundColor: PREVIEW_THEME.colors.greenSoft,
    borderRadius: 999,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  clearScopeText: {
    color: PREVIEW_THEME.colors.green,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: Theme.fonts.main,
  },
  guidelineScopeCount: {
    backgroundColor: PREVIEW_THEME.colors.greenSoft,
    borderRadius: 999,
    color: PREVIEW_THEME.colors.green,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: Theme.fonts.main,
    minWidth: 28,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
    textAlign: 'center',
  },
  guidelineScopeList: {
    gap: 8,
    paddingRight: 4,
  },
  scopeChip: {
    alignItems: 'center',
    borderColor: PREVIEW_THEME.colors.border,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    maxWidth: 240,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  scopeChipActive: {
    backgroundColor: PREVIEW_THEME.colors.greenSoft,
    borderColor: PREVIEW_THEME.colors.green,
  },
  scopeChipText: {
    color: PREVIEW_THEME.colors.graphite,
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '800',
  },
  scopeChipTextActive: {
    color: PREVIEW_THEME.colors.green,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridCard: {
    flex: 1,
    minWidth: 260,
    backgroundColor: Theme.colors.surface,
    borderColor: PREVIEW_THEME.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    ...PREVIEW_THEME.shadows.quiet,
  },
  gridCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  gridCardLabel: {
    color: PREVIEW_THEME.colors.graphite,
    fontSize: 14,
    marginBottom: 12,
    fontWeight: '500',
    fontFamily: Theme.fonts.main,
  },
  card: {
    boxSizing: 'border-box' as any,
    backgroundColor: Theme.colors.surface,
    borderColor: PREVIEW_THEME.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    gap: 16,
    padding: 20,
    ...PREVIEW_THEME.shadows.quiet,
  },
  cardTitle: {
    color: PREVIEW_THEME.colors.charcoal,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Theme.fonts.heading,
  },
  clinicalStatusTitle: {
    color: PREVIEW_THEME.colors.charcoal,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Theme.fonts.heading,
  },
  sectionLabel: {
    color: PREVIEW_THEME.colors.graphite,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
    fontFamily: Theme.fonts.main,
  },
  requiredMark: {
    color: Theme.colors.brandRed,
    fontWeight: '800',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  flex1: {
    flex: 1,
    minWidth: 100,
  },
  input: {
    backgroundColor: PREVIEW_THEME.colors.mist,
    borderColor: PREVIEW_THEME.colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: PREVIEW_THEME.colors.charcoal,
    flex: 1,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PREVIEW_THEME.colors.mist,
    borderColor: PREVIEW_THEME.colors.border,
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
    color: PREVIEW_THEME.colors.charcoal,
    fontSize: 14,
    height: '100%',
    padding: 0,
  },
  suffixContainer: {
    paddingLeft: 8,
    borderLeftWidth: 1,
    borderLeftColor: PREVIEW_THEME.colors.border,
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
    ...PREVIEW_THEME.shadows.quiet,
  },
  segmentedSegmentText: {
    fontSize: 10,
    fontWeight: '600',
    color: Theme.colors.text.secondary,
    textTransform: 'uppercase',
  },
  segmentedSegmentTextActive: {
    color: PREVIEW_THEME.colors.green,
  },
  obeseContainer: {
    marginTop: 12,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipGroupWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  surgicalPopulationBox: {
    backgroundColor: PREVIEW_THEME.colors.mist,
    borderColor: PREVIEW_THEME.colors.borderSoft,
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
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  toggleChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderColor: PREVIEW_THEME.colors.border,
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
    color: PREVIEW_THEME.colors.graphite,
    fontSize: 13,
    fontWeight: '500',
    fontFamily: Theme.fonts.main,
    textAlign: 'center',
  },
  toggleChipTextLarge: {
    fontSize: 13,
    fontWeight: '500',
  },
  checkboxRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  checkboxBox: {
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: PREVIEW_THEME.colors.border,
    borderRadius: 4,
    borderWidth: 1.5,
    height: 18,
    justifyContent: 'center',
    width: 18,
  },
  checkboxBoxActive: {
    backgroundColor: PREVIEW_THEME.colors.green,
    borderColor: PREVIEW_THEME.colors.green,
  },
  checkboxLabel: {
    color: PREVIEW_THEME.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
  inlinePanel: {
    backgroundColor: PREVIEW_THEME.colors.mist,
    borderColor: PREVIEW_THEME.colors.borderSoft,
    borderWidth: 1,
    borderRadius: 12,
    gap: 12,
    padding: 12,
  },
  fieldStack: {
    gap: 14,
  },
  iconInput: {
    alignItems: 'center',
    backgroundColor: PREVIEW_THEME.colors.mist,
    borderColor: PREVIEW_THEME.colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
  },
  searchInput: {
    color: PREVIEW_THEME.colors.charcoal,
    flex: 1,
    fontSize: 14,
    paddingVertical: 10,
    outlineStyle: 'none' as any,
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
  resultsContainer: {
    gap: 12,
  },
  resultHeaderCard: {
    backgroundColor: Theme.colors.surface,
    borderColor: PREVIEW_THEME.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
    ...PREVIEW_THEME.shadows.quiet,
  },
  resultHeaderGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  resultHeaderTop: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  resultHeaderText: {
    flex: 1,
    minWidth: 210,
  },
  resultTitle: {
    color: PREVIEW_THEME.colors.charcoal,
    fontSize: 20,
    fontWeight: '600',
    fontFamily: Theme.fonts.heading,
  },
  resultSub: {
    color: PREVIEW_THEME.colors.graphite,
    fontSize: 14,
    fontWeight: '400',
    marginTop: 4,
    fontFamily: Theme.fonts.main,
  },
  resultGuidelineName: {
    color: PREVIEW_THEME.colors.green,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
    fontFamily: Theme.fonts.main,
  },
  surgicalSourceCard: {
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: PREVIEW_THEME.colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  surgicalSourceText: {
    flex: 1,
  },
  surgicalSourceLabel: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  surgicalSourceTitle: {
    color: PREVIEW_THEME.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  activeProtocolBadge: {
    alignItems: 'center',
    flexDirection: 'row',
    backgroundColor: PREVIEW_THEME.colors.greenSoft,
    borderColor: PREVIEW_THEME.colors.green,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  activeProtocolDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: PREVIEW_THEME.colors.green,
  },
  activeProtocolText: {
    color: PREVIEW_THEME.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  activeProtocolVersion: {
    color: PREVIEW_THEME.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 10,
    fontWeight: '600',
    opacity: 0.7,
  },
  scoresList: {
    flexDirection: 'row',
    gap: 12,
    paddingBottom: 4, // for shadow
  },
  scoreBox: {
    backgroundColor: Theme.colors.surface,
    borderColor: PREVIEW_THEME.colors.border,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 140,
    padding: 12,
    ...PREVIEW_THEME.shadows.quiet,
  },
  scoreBoxVal: {
    color: PREVIEW_THEME.colors.green,
    fontSize: 26,
    fontWeight: '700',
    fontFamily: Theme.fonts.heading,
  },
  scoreBoxName: {
    color: PREVIEW_THEME.colors.charcoal,
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Theme.fonts.main,
  },
  scoreBoxRisk: {
    color: Theme.colors.text.muted,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
    fontFamily: Theme.fonts.main,
  },
  cardsGrid: {
    gap: 12,
  },
  eligibilityAlert: {
    backgroundColor: '#EAF4FF',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: PREVIEW_THEME.colors.azure,
    marginBottom: 8,
  },
  eligibilityHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  eligibilityTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: PREVIEW_THEME.colors.azure,
    fontFamily: Theme.fonts.heading,
  },
  eligibilityText: {
    fontSize: 13,
    color: PREVIEW_THEME.colors.graphite,
    flex: 1,
    lineHeight: 20,
    fontFamily: Theme.fonts.main,
  },
  eligibilitySectionList: {
    gap: 10,
  },
  eligibilitySectionCard: {
    backgroundColor: Theme.colors.surface,
    borderColor: 'rgba(43,143,255,0.16)',
    borderRadius: 12,
    borderWidth: 1,
    gap: 9,
    padding: 12,
  },
  eligibilitySectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  eligibilitySectionIcon: {
    alignItems: 'center',
    backgroundColor: '#EAF4FF',
    borderRadius: 999,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  eligibilitySectionTitle: {
    color: PREVIEW_THEME.colors.charcoal,
    flex: 1,
    fontFamily: Theme.fonts.heading,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
  },
  eligibilityBulletRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 8,
  },
  eligibilityBulletDot: {
    backgroundColor: PREVIEW_THEME.colors.azure,
    borderRadius: 999,
    height: 6,
    marginTop: 7,
    width: 6,
  },
  genderPregnancyCard: {
    flex: 1,
    minWidth: 260,
    backgroundColor: Theme.colors.surface,
    borderColor: PREVIEW_THEME.colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    ...PREVIEW_THEME.shadows.quiet,
  },
  headerTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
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
    ...PREVIEW_THEME.shadows.quiet,
    borderWidth: 1,
    borderColor: '#0070F3',
  },
  genderOptionBtnActiveFemale: {
    backgroundColor: '#FFFFFF',
    ...PREVIEW_THEME.shadows.quiet,
    borderWidth: 1,
    borderColor: Theme.colors.brandRed,
  },
  genderOptionBtnActiveUnknown: {
    backgroundColor: '#FFFFFF',
    ...PREVIEW_THEME.shadows.quiet,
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
  pregnancyStatusContainer: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    gap: 8,
  },
  pregnancySubTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
    fontFamily: Theme.fonts.main,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  pregnancyGrid: {
    gap: 6,
  },
  pregGridRow: {
    flexDirection: 'row',
    gap: 6,
  },
  pregOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: '#FFFFFF',
  },
  pregOptionBtnActiveSafe: {
    backgroundColor: PREVIEW_THEME.colors.greenSoft,
    borderColor: PREVIEW_THEME.colors.green,
  },
  pregOptionBtnActiveAlert: {
    backgroundColor: Theme.colors.brandRedSoft,
    borderColor: Theme.colors.brandRed,
  },
  pregOptionText: {
    fontSize: 12,
    fontWeight: '500',
    color: Theme.colors.text.main,
    fontFamily: Theme.fonts.main,
  },
  pregOptionTextActiveSafe: {
    color: PREVIEW_THEME.colors.green,
    fontWeight: '700',
  },
  pregOptionTextActiveAlert: {
    color: Theme.colors.brandRed,
    fontWeight: '700',
  },
  pregRadio: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#9CA3AF',
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pregRadioActiveSafe: {
    borderColor: PREVIEW_THEME.colors.green,
  },
  pregRadioActiveAlert: {
    borderColor: Theme.colors.brandRed,
  },
  pregRadioDotSafe: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PREVIEW_THEME.colors.green,
  },
  pregRadioDotAlert: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.colors.brandRed,
  },
});
