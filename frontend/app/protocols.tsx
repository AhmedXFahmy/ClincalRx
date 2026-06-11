import { useEffect, useMemo, useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { ProtocolIntelligenceWorkspace } from './protocol-intelligence';
import { apiClient } from '@/shared/api/client';
import type { Guideline, ProtocolAuditResult, ProtocolType, RuleImportResult } from '@/shared/api/types';
import { AppShell } from '@/shared/components/AppShell';
import { surgicalProcedureRecommendations } from '@/shared/data/surgicalProphylaxisRecommendations';
import {
  getProtocolScope,
  getSelectedProtocolRefs,
  isAllProtocolsScope,
  isProtocolRefEnabled,
  setProtocolScope,
  type ProtocolScope,
  type ProtocolScopeRef,
} from '@/shared/store/protocolScopeStore';
import { Theme } from '@/shared/theme';
import { DesignPreviewTheme } from '@/shared/designPreviewTheme';

const sampleRuleJson = JSON.stringify({
  protocolCode: 'CAP-LOCAL-2026',
  protocolVersion: '1.0',
  diagnosisCode: 'CAP',
  rules: [
    {
      ruleName: 'Imported outpatient CAP with penicillin allergy',
      ruleType: 'ClinicalSelection',
      conditions: [
        { field: 'diagnosisCode', operator: 'eq', value: 'CAP' },
        { field: 'careSetting', operator: 'eq', value: 'outpatient' },
        { field: 'allergies', operator: 'contains', value: 'penicillin' },
      ],
      recommendation: {
        drug: 'Levofloxacin',
        drugClass: 'fluoroquinolone',
        dose: '750 mg',
        frequency: 'daily',
        duration: '5 days',
        route: 'PO',
        therapyLine: 'Alternative',
      },
      source: {
        sectionTitle: 'Outpatient Treatment',
        evidenceText: 'Imported sample from AI generated JSON.',
      },
      aiConfidence: 0.9,
      status: 'Draft',
    },
  ],
  doseAdjustments: [
    {
      drug: 'Levofloxacin',
      renalFunction: { crClMin: 20, crClMax: 49 },
      adjustedDose: '750 mg',
      frequency: 'Q48H',
      sourceSection: 'Renal Dose Adjustment',
    },
  ],
  safetyRules: [],
}, null, 2);

type ProtocolGroup = {
  key: string;
  title: string;
  protocols: Guideline[];
};

type ToolMode = 'create' | 'import' | 'audit';

type UploadedProtocolFile = {
  fileName: string;
  contentType: string;
  contentBase64: string;
  size: number;
};

const CLINICAL_CATEGORIES = [
  'Pulmonary / Respiratory',
  'Cardio',
  'Skin & Soft Tissue Infection',
  'Urinary Tract Infection',
  'GI / Intra-abdominal',
  'CNS',
  'Sepsis / Critical Care',
  'Surgical Prophylaxis',
  'Non-Surgical Antimicrobial Prophylaxis',
  'Pediatrics',
  'Renal / Dose Adjustment',
  'Hematology / Oncology',
  'OB/GYN',
  'ENT / Head & Neck',
  'Bone & Joint',
  'Ophthalmology',
  'Other',
] as const;

const surgicalProphylaxisGuideline = buildSurgicalProphylaxisGuideline();

export default function ProtocolsScreen() {
  const [guidelines, setGuidelines] = useState<Guideline[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(true);
  const [toolMode, setToolMode] = useState<ToolMode>('audit');
  const [protocolType, setProtocolType] = useState<ProtocolType>('Guideline');
  const [hospitalName, setHospitalName] = useState('');
  const [clinicalCategory, setClinicalCategory] = useState<(typeof CLINICAL_CATEGORIES)[number]>('Pulmonary / Respiratory');
  const [diseaseCode, setDiseaseCode] = useState('CAP');
  const [title, setTitle] = useState('CAP Imported Protocol');
  const [ruleJson, setRuleJson] = useState(sampleRuleJson);
  const [message, setMessage] = useState<string | null>(null);
  const [activating, setActivating] = useState(false);
  const [auditPdf, setAuditPdf] = useState<UploadedProtocolFile | null>(null);
  const [auditResult, setAuditResult] = useState<ProtocolAuditResult | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [protocolScope, setProtocolScopeState] = useState<ProtocolScope>(() => getProtocolScope());

  const selected = useMemo(
    () => selectedId ? guidelines.find((guideline) => guideline.id === selectedId) ?? null : null,
    [guidelines, selectedId],
  );
  const selectedRefs = useMemo(() => getSelectedProtocolRefs(protocolScope), [protocolScope]);
  const activeProtocols = useMemo(
    () => guidelines.filter((guideline) => guideline.status === 'Active' && isProtocolRefEnabled(protocolScope, guideline)),
    [guidelines, protocolScope],
  );
  const selectedHasSections = Boolean(selected?.sections?.length);
  const scopeTitle = isAllProtocolsScope(protocolScope)
    ? 'All protocols selected'
    : selectedRefs?.length === 1
      ? selectedRefs[0].title
      : `${selectedRefs?.length ?? 0} selected protocols`;
  const scopeMeta = isAllProtocolsScope(protocolScope)
    ? 'Every active protocol will be used'
    : `${selectedRefs?.length ?? 0} protocol${selectedRefs?.length === 1 ? '' : 's'} selected for evaluation`;

  const guidelineGroups = useMemo(
    () => groupProtocolsByDisease(guidelines.filter((guideline) => !isCustomProtocol(guideline))),
    [guidelines],
  );
  const empiricalGroups = useMemo(
    () => guidelineGroups.filter(g => g.key !== 'surgical prophylaxis' && g.key !== 'non-surgical antimicrobial prophylaxis'),
    [guidelineGroups]
  );
  const completedEmpiricalGroups = useMemo(() => {
    const list = [...empiricalGroups];
    const hasPneumonia = list.some(g => g.key === 'pneumonia');
    if (!hasPneumonia) {
      list.unshift({
        key: 'pneumonia',
        title: 'Pulmonary / Respiratory',
        protocols: []
      });
    }
    return list;
  }, [empiricalGroups]);
  const surgicalGroups = useMemo(
    () => guidelineGroups.filter(g => g.key === 'surgical prophylaxis'),
    [guidelineGroups]
  );
  const nonSurgicalGroups = useMemo(
    () => guidelineGroups.filter(g => g.key === 'non-surgical antimicrobial prophylaxis'),
    [guidelineGroups]
  );
  const customProtocolGroups = useMemo(
    () => groupCustomProtocols(guidelines.filter(isCustomProtocol)),
    [guidelines],
  );

  async function loadGuidelines() {
    const items = await apiClient.listGuidelines();
    setGuidelines(mergeLocalGuidelines(items));
    setSelectedId((current) => current ?? getProtocolScope().guidelineId ?? null);
  }

  useEffect(() => {
    loadGuidelines().catch((err: unknown) => {
      setGuidelines([surgicalProphylaxisGuideline]);
      setMessage(err instanceof Error ? `${err.message}. Showing local surgical guideline.` : 'Showing local surgical guideline.');
    });
  }, []);

  function useAllProtocols() {
    setMessage('Evaluation is restricted to one selected protocol only. Choose a single active protocol from the list.');
  }

  function setSelectedProtocols(nextRefs: ProtocolScopeRef[]) {
    const selectedRef = nextRefs[0];
    const nextScope: ProtocolScope = {
      guidelineId: selectedRef?.id ?? null,
      title: nextRefs.length === 0
        ? 'No protocols selected'
        : selectedRef.title,
      guidelineIds: selectedRef ? [selectedRef.id] : [],
      selectedProtocols: selectedRef ? [selectedRef] : [],
    };
    setProtocolScope(nextScope);
    setProtocolScopeState(nextScope);
    setMessage(
      nextRefs.length === 0
        ? 'No protocols are selected for evaluation.'
        : `Evaluation will use one selected protocol: ${selectedRef.title}.`
    );
  }

  async function toggleProtocol(guideline: Guideline) {
    setSelectedId(guideline.id);

    const currentRefs = selectedRefs ?? [];
    const alreadySelected = currentRefs.some((ref) => protocolRefMatchesGuideline(ref, guideline));

    // Toggle OFF: clicking a selected protocol deselects it
    if (alreadySelected) {
      const nextRefs = currentRefs.filter((ref) => !protocolRefMatchesGuideline(ref, guideline));
      setSelectedProtocols(nextRefs);
      setMessage(`${guideline.title} has been deselected.`);
      return;
    }

    // Auto-activate if the protocol is Draft (unless it's local)
    if (guideline.status !== 'Active' && !isLocalGuideline(guideline)) {
      setActivating(true);
      try {
        await apiClient.setGuidelineStatus(guideline.id, { status: 'Active', userName: 'local-admin' });
        await loadGuidelines();
      } catch (err: unknown) {
        setMessage(err instanceof Error ? err.message : 'Unable to activate protocol.');
        setActivating(false);
        return;
      } finally {
        setActivating(false);
      }
    }

    // Find the category group this protocol belongs to
    const clickedGroupKey = protocolDiseaseKey(guideline);
    const allGroups = [...guidelineGroups, ...customProtocolGroups];
    const siblingGroup = allGroups.find((group) => group.key === clickedGroupKey);

    setSelectedProtocols([createProtocolScopeRef(guideline)]);
    setMessage(`✓ ${guideline.title} is now the only protocol used for evaluation${siblingGroup ? ` in ${siblingGroup.title}` : ''}.`);
  }

  async function createProtocol() {
    try {
      const created = await apiClient.createGuideline({
        code: `${protocolType === 'CustomProtocol' ? 'CUSTOM' : diseaseCode || 'GUIDE'}-${Date.now()}`,
        title,
        organization: protocolType === 'CustomProtocol'
          ? hospitalName.trim() || 'Custom Hospital Protocol'
          : 'Local Clinical Pharmacy',
        localVersion: '1.0',
        sourceYear: protocolType === 'Guideline' ? new Date().getFullYear() : undefined,
        sourceUrl: null,
        diseaseCode: diseaseCode.trim() || 'CAP',
        protocolType,
        hospitalName: protocolType === 'CustomProtocol' ? hospitalName.trim() || null : null,
        clinicalCategory,
        sections: [
          {
            title: 'Outpatient Treatment',
            content: 'Protocol text can be pasted here or imported from PDF/HTML later.',
            sortOrder: 1,
          },
          {
            title: 'Renal Dose Adjustment',
            content: 'Dose adjustment tables and renal notes will be stored here.',
            sortOrder: 2,
          },
        ],
      });

      await loadGuidelines();
      setSelectedId(created.id);
      setMessage('Protocol created as Draft.');
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to create protocol.');
    }
  }

  async function importRules() {
    if (!selected) {
      setMessage('Select or create a draft protocol before importing rules.');
      return;
    }

    try {
      const result: RuleImportResult = await apiClient.importRules(selected.id, {
        sourceName: 'AI generated JSON',
        ruleEngineJson: ruleJson,
      });

      setMessage(`Imported ${result.importedRulesCount} rules and ${result.importedDoseAdjustmentsCount} dose rules as Draft.`);
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to import rules.');
    }
  }

  async function pickJsonFile() {
    if (typeof document === 'undefined') {
      setMessage('JSON upload is available in the web build.');
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      try {
        const text = await readFileAsText(file);
        JSON.parse(text);
        setRuleJson(text);
        setMessage(`Loaded ${file.name}. Review it, then import it to the selected protocol.`);
      } catch (err: unknown) {
        setMessage(err instanceof Error ? err.message : 'Could not load this JSON file.');
      }
    };
    input.click();
  }

  async function pickAuditPdf() {
    if (typeof document === 'undefined') {
      setMessage('PDF audit upload is available in the web build.');
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      try {
        const contentBase64 = await readFileAsBase64(file);
        setAuditPdf({
          fileName: file.name,
          contentType: file.type || 'application/pdf',
          contentBase64,
          size: file.size,
        });
        setAuditResult(null);
        setMessage(`Audit source ready: ${file.name}`);
      } catch (err: unknown) {
        setMessage(err instanceof Error ? err.message : 'Could not load the selected PDF.');
      }
    };
    input.click();
  }

  async function runProtocolAudit() {
    if (!selected) {
      setMessage('Select a stored protocol before running audit.');
      return;
    }

    if (!auditPdf) {
      setMessage('Choose the original PDF first.');
      return;
    }

    setAuditLoading(true);
    setMessage(null);
    try {
      const result = await apiClient.auditProtocol({
        guidelineId: selected.id,
        fileName: auditPdf.fileName,
        contentType: auditPdf.contentType,
        contentBase64: auditPdf.contentBase64,
        sourceUrl: selected.sourceUrl ?? null,
      });
      setAuditResult(result);
      setMessage(`Audit complete: ${result.coveragePercent}% coverage, ${result.missingStatementCount} possible gap(s).`);
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to audit this protocol.');
    } finally {
      setAuditLoading(false);
    }
  }

  async function setProtocolStatus(guideline: Guideline, status: 'Active' | 'Draft') {
    if (isLocalGuideline(guideline)) {
      setMessage('Local fallback protocols need the API connection before their status can be changed.');
      return;
    }

    if (guideline.status === status) {
      setMessage(status === 'Active' ? 'This protocol is already active.' : 'This protocol is already inactive.');
      return;
    }

    setActivating(true);
    try {
      const result = await apiClient.setGuidelineStatus(guideline.id, { status, userName: 'local-admin' });
      await loadGuidelines();
      setSelectedId(result.id);
      if (status === 'Active') {
        setSelectedProtocols([createProtocolScopeRef(result)]);
      } else {
        const currentRefs = getSelectedProtocolRefs(getProtocolScope());
        if (currentRefs?.some((ref) => protocolRefMatchesGuideline(ref, guideline))) {
          const remainingRefs = currentRefs.filter((ref) => !protocolRefMatchesGuideline(ref, guideline));
          setSelectedProtocols(remainingRefs);
        }
      }
      setMessage(
        status === 'Active'
          ? `Protocol activated and selected for evaluation. Activated rules: ${result.activatedRulesCount}`
          : 'Protocol deactivated. It will stay available here, but evaluation will ignore it until reactivated.'
      );
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to update protocol status.');
    } finally {
      setActivating(false);
    }
  }

  async function setSelectedProtocolStatus(status: 'Active' | 'Draft') {
    if (!selected) {
      return;
    }

    await setProtocolStatus(selected, status);
  }

  function useSelectedProtocol() {
    if (!selected) {
      return;
    }

    if (selected.status !== 'Active') {
      setMessage('Activate this protocol first, then select it for evaluation.');
      return;
    }

    setSelectedProtocols([createProtocolScopeRef(selected)]);
    setMessage(`${selected.title} will be used for evaluation.`);
  }

  return (
    <AppShell>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
        <View style={styles.mainColumn}>
          <LinearGradient
            colors={DesignPreviewTheme.gradients.header}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroPanel}
          >
            <View style={styles.heroCompactLayout}>
              <View style={styles.heroInfo}>
                <View style={styles.heroTitleRow}>
                  <Feather name="book" size={20} color={Theme.colors.surface} />
                  <Text style={styles.heroTitle}>Protocols and Guidelines</Text>
                </View>
                <View style={styles.heroStatusBadge}>
                  <Text style={styles.heroStatusBadgeText}>Clinical Rules</Text>
                </View>
              </View>

              <Link href="/" asChild>
                <Pressable style={styles.compactRunButton}>
                  <Feather name="arrow-left" size={16} color={DesignPreviewTheme.colors.green} />
                  <Text style={styles.compactRunButtonText}>Dashboard</Text>
                </Pressable>
              </Link>
            </View>
          </LinearGradient>

        <View style={styles.card}>
          <View style={styles.currentHeaderRow}>
            <View>
              <Text style={styles.label}>Current protocol or guidelines</Text>
              <Text style={styles.currentHeaderHint}>Choose what the evaluator should trust during clinical decisions.</Text>
            </View>
            <View style={styles.currentHeaderBadge}>
              <Feather name="shield" size={13} color={DesignPreviewTheme.colors.green} />
              <Text style={styles.currentHeaderBadgeText}>
                {isAllProtocolsScope(protocolScope) ? 'All active' : `${activeProtocols.length} active`}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Select protocol"
            onPress={() => setIsDropdownOpen((value) => !value)}
            style={({ pressed }) => [styles.dropdownButton, pressed && styles.dropdownPressed]}
          >
            <LinearGradient
              colors={DesignPreviewTheme.gradients.accent}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.currentProtocolIcon}
            >
              <Feather name={isAllProtocolsScope(protocolScope) ? 'layers' : 'check-circle'} size={18} color={Theme.colors.surface} />
            </LinearGradient>
            <View style={styles.dropdownTextBlock}>
              <Text style={styles.dropdownTitle}>
                {scopeTitle}
              </Text>
              <Text style={styles.dropdownMeta}>{scopeMeta}</Text>
              <View style={styles.selectionMetaRow}>
                <View style={styles.selectionChip}>
                  <View style={styles.selectionDot} />
                  <Text style={styles.selectionChipText}>
                    {isAllProtocolsScope(protocolScope) ? 'Broad coverage' : 'Focused selection'}
                  </Text>
                </View>
                <View style={styles.selectionChipMuted}>
                  <Text style={styles.selectionChipMutedText}>
                    {guidelines.length.toLocaleString()} available
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.dropdownChevron}>
              <Feather name={isDropdownOpen ? 'chevron-up' : 'chevron-down'} size={18} color={DesignPreviewTheme.colors.graphite} />
            </View>
          </Pressable>

          {isDropdownOpen ? (
            <View style={styles.dropdownMenu}>
              <Pressable
                onPress={() => {
                  useAllProtocols();
                  setSelectedId(null);
                  setIsDropdownOpen(false);
                }}
                style={({ pressed }) => [
                  styles.selectAllItem,
                  isAllProtocolsScope(protocolScope) && styles.selectAllItemActive,
                  pressed && styles.dropdownPressed,
                ]}
              >
                <LinearGradient
                  colors={isAllProtocolsScope(protocolScope) ? DesignPreviewTheme.gradients.accent : ['#FFFFFF', '#F5F7FA'] as [string, string]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.selectAllIcon}
                >
                  <Feather
                    name={isAllProtocolsScope(protocolScope) ? 'check' : 'layers'}
                    size={16}
                    color={isAllProtocolsScope(protocolScope) ? Theme.colors.surface : DesignPreviewTheme.colors.green}
                  />
                </LinearGradient>
                <View style={styles.dropdownItemBody}>
                  <Text style={styles.selectAllTitle}>Single protocol required</Text>
                  <Text style={styles.dropdownItemMeta}>Evaluation never mixes protocols. Select one active protocol below.</Text>
                  <View style={styles.selectAllMetaRow}>
                    <Text style={styles.selectAllMetaChip}>{guidelines.length.toLocaleString()} available</Text>
                    <Text style={styles.selectAllMetaChip}>{guidelines.filter((item) => item.status === 'Active').length.toLocaleString()} active</Text>
                  </View>
                </View>
                <View style={[styles.selectAllState, isAllProtocolsScope(protocolScope) && styles.selectAllStateActive]}>
                  <Text style={[styles.selectAllStateText, isAllProtocolsScope(protocolScope) && styles.selectAllStateTextActive]}>
                    Select one
                  </Text>
                </View>
              </Pressable>

              {guidelineGroups.length > 0 || customProtocolGroups.length > 0 ? (
                <>
                  <ProtocolDropdownSection
                    title="Empirical Treatment Guidelines"
                    groups={completedEmpiricalGroups}
                    protocolScope={protocolScope}
                    statusChanging={activating}
                    onSelect={toggleProtocol}
                  />
                  {surgicalGroups.length > 0 ? (
                    <ProtocolDropdownSection
                      title="Surgical Prophylaxis"
                      groups={surgicalGroups}
                      protocolScope={protocolScope}
                      statusChanging={activating}
                      onSelect={toggleProtocol}
                    />
                  ) : null}
                  {nonSurgicalGroups.length > 0 ? (
                    <ProtocolDropdownSection
                      title="Non-Surgical Prophylaxis"
                      groups={nonSurgicalGroups}
                      protocolScope={protocolScope}
                      statusChanging={activating}
                      onSelect={toggleProtocol}
                    />
                  ) : null}
                  {customProtocolGroups.length > 0 ? (
                    <ProtocolDropdownSection
                      title="Custom Protocols"
                      groups={customProtocolGroups}
                      protocolScope={protocolScope}
                      statusChanging={activating}
                      onSelect={toggleProtocol}
                    />
                  ) : null}
                </>
              ) : (
                <Text style={styles.emptyText}>No protocols available.</Text>
              )}
            </View>
          ) : null}
        </View>





        <View style={styles.card}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle advanced protocol tools"
            onPress={() => setIsAdvancedOpen((value) => !value)}
            style={styles.advancedHeader}
          >
            <View style={styles.advancedTitleBlock}>
              <Text style={styles.advancedTitle}>Protocol Management Workspace</Text>
              <Text style={styles.advancedSubtitle}>
                Create, import, and audit protocols against their original PDF source.
              </Text>
            </View>
            <Feather name={isAdvancedOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#807D8B" />
          </Pressable>

          {isAdvancedOpen ? (
            <View style={styles.advancedBody}>
              <View style={styles.toolTabs}>
                {([
                  ['audit', 'Audit', 'shield'],
                  ['import', 'Import', 'upload-cloud'],
                  ['create', 'Create', 'plus-circle'],
                ] as const).map(([mode, label, icon]) => {
                  const active = toolMode === mode;
                  return (
                    <Pressable
                      key={mode}
                      onPress={() => setToolMode(mode)}
                      style={[styles.toolTab, active && styles.toolTabActive]}
                    >
                      <Feather name={icon} size={15} color={active ? Theme.colors.surface : DesignPreviewTheme.colors.graphite} />
                      <Text style={[styles.toolTabText, active && styles.toolTabTextActive]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {toolMode === 'create' ? (
                <>
              <Text style={styles.label}>Protocol type</Text>
              <View style={styles.typeSelector}>
                <Pressable
                  onPress={() => setProtocolType('Guideline')}
                  style={[styles.typeButton, protocolType === 'Guideline' && styles.typeButtonActive]}
                >
                  <Feather name="book-open" size={15} color={protocolType === 'Guideline' ? Theme.colors.surface : DesignPreviewTheme.colors.graphite} />
                  <Text style={[styles.typeButtonText, protocolType === 'Guideline' && styles.typeButtonTextActive]}>
                    Core guideline
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setProtocolType('CustomProtocol')}
                  style={[styles.typeButton, protocolType === 'CustomProtocol' && styles.typeButtonActive]}
                >
                  <Feather name="home" size={15} color={protocolType === 'CustomProtocol' ? Theme.colors.surface : DesignPreviewTheme.colors.graphite} />
                  <Text style={[styles.typeButtonText, protocolType === 'CustomProtocol' && styles.typeButtonTextActive]}>
                    Custom protocol
                  </Text>
                </Pressable>
              </View>

              {protocolType === 'CustomProtocol' ? (
                <>
                  <Text style={styles.label}>Hospital name</Text>
                  <View style={styles.inputWrap}>
                    <TextInput
                      value={hospitalName}
                      onChangeText={setHospitalName}
                      style={styles.input}
                      placeholder="e.g., Ahmed Maher Teaching Hospital"
                      placeholderTextColor="#C9C8CE"
                    />
                  </View>
                </>
              ) : null}

              <Text style={styles.label}>Clinical category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
                {CLINICAL_CATEGORIES.map((category) => {
                  const active = clinicalCategory === category;
                  return (
                    <Pressable
                      key={category}
                      onPress={() => setClinicalCategory(category)}
                      style={[styles.categoryChip, active && styles.categoryChipActive]}
                    >
                      <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{category}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={styles.label}>Diagnosis code</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  value={diseaseCode}
                  onChangeText={setDiseaseCode}
                  autoCapitalize="characters"
                  style={styles.input}
                  placeholder="e.g., CAP, UTI, SSTI"
                  placeholderTextColor="#C9C8CE"
                />
              </View>

              <Text style={styles.label}>New protocol title</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  style={styles.input}
                  placeholder="e.g., CAP Local Protocol 2026"
                  placeholderTextColor="#C9C8CE"
                />
              </View>
              <Pressable onPress={createProtocol} style={[styles.actionButton, styles.createButton]}>
                <Feather name="save" size={15} color="#ffffff" />
                <Text style={styles.actionButtonText}>
                  {protocolType === 'CustomProtocol' ? 'Create Custom Draft' : 'Create Guideline Draft'}
                </Text>
              </Pressable>
                </>
              ) : null}

              {toolMode === 'import' ? (
                <>
              <View style={styles.compactHint}>
                <Feather name="info" size={15} color={DesignPreviewTheme.colors.azure} />
                <Text style={styles.compactHintText}>
                  Analyze a PDF or upload JSON. The generated rules stay Draft until reviewed.
                </Text>
              </View>

              <Text style={styles.label}>PDF source</Text>
              <ProtocolIntelligenceWorkspace
                embedded
                compact
                onDraftJsonGenerated={(draftJson) => {
                  setRuleJson(draftJson);
                  setMessage('PDF analyzed. Review the generated Rule Engine JSON, then import it to the selected protocol.');
                }}
              />

              <View style={styles.importDivider} />

              <Text style={styles.label}>JSON source</Text>
              <Pressable onPress={pickJsonFile} style={[styles.actionButton, styles.secondaryButton]}>
                <Feather name="file-plus" size={15} color={DesignPreviewTheme.colors.green} />
                <Text style={styles.secondaryButtonText}>Upload JSON File</Text>
              </Pressable>
              <View style={styles.textareaWrap}>
                <TextInput
                  value={ruleJson}
                  onChangeText={setRuleJson}
                  multiline
                  style={styles.textarea}
                  placeholder="Paste JSON rules here..."
                  placeholderTextColor="#C9C8CE"
                />
              </View>
              <Pressable onPress={importRules} style={[styles.actionButton, styles.importButton]}>
                <Feather name="upload-cloud" size={15} color="#ffffff" />
                <Text style={styles.actionButtonText}>Import JSON To Selected Protocol</Text>
              </Pressable>
                </>
              ) : null}

              {toolMode === 'audit' ? (
                <ProtocolAuditPanel
                  selected={selected}
                  auditPdf={auditPdf}
                  auditResult={auditResult}
                  loading={auditLoading}
                  onPickPdf={pickAuditPdf}
                  onRunAudit={runProtocolAudit}
                />
              ) : null}
            </View>
          ) : null}
        </View>


        </View>
      </ScrollView>
    </AppShell>
  );
}

function ProtocolDropdownSection({
  title,
  groups,
  protocolScope,
  statusChanging,
  onSelect,
}: {
  title: string;
  groups: ProtocolGroup[];
  protocolScope: ProtocolScope;
  statusChanging: boolean;
  onSelect: (guideline: Guideline) => void;
  onStatusChange?: (guideline: Guideline, status: 'Active' | 'Draft') => void;
}) {
  return (
    <View style={styles.dropdownSection}>
      <Text style={styles.dropdownSectionTitle}>{title}</Text>
      {groups.map((group) => {
        const isHeaderRedundant = group.title.toLowerCase().trim() === title.toLowerCase().trim();
        return (
          <View key={group.key} style={styles.protocolGroup}>
            {!isHeaderRedundant ? (
              <View style={styles.protocolGroupHeader}>
                <Text style={styles.protocolGroupTitle}>{group.title}</Text>
                <Text style={styles.protocolGroupCount}>{group.protocols.length.toLocaleString()}</Text>
              </View>
            ) : null}

            {group.protocols.length > 0 ? (
              group.protocols.map((guideline) => {
                const isSelected = isProtocolRefEnabled(protocolScope, guideline);
                return (
                  <Pressable
                    key={guideline.id}
                    onPress={() => onSelect(guideline)}
                    disabled={statusChanging}
                    style={({ pressed }) => [
                      styles.dropdownItem,
                      isSelected && styles.dropdownItemActive,
                      pressed && styles.dropdownPressed,
                      statusChanging && !isSelected && styles.actionButtonDisabled,
                    ]}
                  >
                    {/* Radio indicator */}
                    <View style={[styles.protocolRadio, isSelected && styles.protocolRadioActive]}>
                      {isSelected ? (
                        <View style={styles.protocolRadioDot} />
                      ) : null}
                    </View>
                    {/* Protocol info */}
                    <View style={styles.dropdownItemBody}>
                      <Text style={[styles.dropdownItemTitle, isSelected && styles.dropdownItemTitleActive]} numberOfLines={2}>
                        {guideline.title}
                      </Text>
                      <Text style={styles.dropdownItemMeta}>
                        {guideline.code} - {protocolKindLabel(guideline)}
                      </Text>
                    </View>
                    {/* Active indicator */}
                    {isSelected ? (
                      <Feather name="check-circle" size={16} color={DesignPreviewTheme.colors.green} />
                    ) : null}
                  </Pressable>
                );
              })
            ) : (
              <Text style={styles.emptyGroupText}>No protocols added yet. Add a protocol using the workspace below.</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

function ProtocolAuditPanel({
  selected,
  auditPdf,
  auditResult,
  loading,
  onPickPdf,
  onRunAudit,
}: {
  selected: Guideline | null;
  auditPdf: UploadedProtocolFile | null;
  auditResult: ProtocolAuditResult | null;
  loading: boolean;
  onPickPdf: () => void;
  onRunAudit: () => void;
}) {
  const coverageTone = !auditResult
    ? styles.auditToneNeutral
    : auditResult.coveragePercent >= 85
      ? styles.auditToneGood
      : auditResult.coveragePercent >= 65
        ? styles.auditToneWarn
        : styles.auditToneBad;

  return (
    <View style={styles.auditWorkspace}>
      <View style={styles.auditTopGrid}>
        <View style={styles.auditSourceCard}>
          <View style={styles.auditHeaderLine}>
            <Feather name="file-text" size={17} color={DesignPreviewTheme.colors.green} />
            <Text style={styles.auditTitle}>Original PDF Source</Text>
          </View>
          <Text style={styles.auditMeta}>
            {selected ? selected.title : 'Select a protocol first'}
          </Text>
          <Pressable onPress={onPickPdf} style={styles.auditUploadButton}>
            <Feather name="paperclip" size={16} color={DesignPreviewTheme.colors.green} />
            <Text style={styles.secondaryButtonText}>
              {auditPdf ? auditPdf.fileName : 'Choose original PDF'}
            </Text>
          </Pressable>
          {auditPdf ? <Text style={styles.auditFileMeta}>{formatBytes(auditPdf.size)} ready for audit</Text> : null}
        </View>

        <View style={[styles.auditScoreCard, coverageTone]}>
          <Text style={styles.auditScoreLabel}>Audit Coverage</Text>
          <Text style={styles.auditScoreValue}>{auditResult ? `${auditResult.coveragePercent}%` : '--'}</Text>
          <Text style={styles.auditScoreStatus}>{auditResult?.reviewStatus ?? 'Not audited yet'}</Text>
        </View>
      </View>

      <Pressable
        onPress={onRunAudit}
        disabled={!selected || !auditPdf || loading}
        style={[styles.actionButton, styles.importButton, (!selected || !auditPdf || loading) && styles.actionButtonDisabled]}
      >
        <Feather name={loading ? 'loader' : 'shield'} size={15} color="#ffffff" />
        <Text style={styles.actionButtonText}>{loading ? 'Auditing...' : 'Compare PDF With Stored Protocol'}</Text>
      </Pressable>

      {auditResult ? (
        <>
          <View style={styles.auditStatsRow}>
            <AuditStat label="PDF statements" value={auditResult.sourceStatementCount.toString()} />
            <AuditStat label="Covered" value={auditResult.coveredStatementCount.toString()} />
            <AuditStat label="Possible gaps" value={auditResult.missingStatementCount.toString()} />
            <AuditStat label="Stored rules" value={auditResult.storedRuleCount.toString()} />
          </View>

          {auditResult.criticalMissingPhrases.length > 0 ? (
            <View style={styles.auditFindingPanel}>
              <Text style={styles.auditSectionTitle}>Critical Missing Phrases</Text>
              {auditResult.criticalMissingPhrases.slice(0, 5).map((phrase) => (
                <View key={phrase} style={styles.auditBulletRow}>
                  <View style={styles.auditBulletDot} />
                  <Text style={styles.auditBulletText}>{phrase}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.auditFindingPanel}>
            <Text style={styles.auditSectionTitle}>Top Findings</Text>
            {auditResult.findings.slice(0, 5).map((finding, index) => (
              <View key={`${finding.sourceSnippet}-${index}`} style={styles.auditFindingItem}>
                <View style={styles.auditFindingHeader}>
                  <Text style={[styles.auditSeverity, finding.severity === 'High' && styles.auditSeverityHigh]}>
                    {finding.severity}
                  </Text>
                  <Text style={styles.auditFindingPage}>{finding.pageNumber ? `p. ${finding.pageNumber}` : 'source'}</Text>
                </View>
                <Text style={styles.auditFindingText}>{finding.sourceSnippet}</Text>
              </View>
            ))}
          </View>
        </>
      ) : (
        <View style={styles.compactHint}>
          <Feather name="check-square" size={15} color={DesignPreviewTheme.colors.azure} />
          <Text style={styles.compactHintText}>
            This audit extracts the PDF, compares it with stored rules and evidence text, then highlights possible missing clinical content before approval.
          </Text>
        </View>
      )}
    </View>
  );
}

function AuditStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.auditStat}>
      <Text style={styles.auditStatLabel}>{label}</Text>
      <Text style={styles.auditStatValue}>{value}</Text>
    </View>
  );
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.readAsText(file);
  });
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function groupProtocolsByDisease(guidelines: Guideline[]): ProtocolGroup[] {
  const groups = new Map<string, ProtocolGroup>();

  for (const guideline of guidelines) {
    const key = protocolDiseaseKey(guideline);
    const title = protocolDiseaseTitle(key);
    const group = groups.get(key);

    if (group) {
      group.protocols.push(guideline);
    } else {
      groups.set(key, { key, title, protocols: [guideline] });
    }
  }

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      protocols: [...group.protocols].sort((left, right) => left.title.localeCompare(right.title)),
    }))
    .sort((left, right) => left.title.localeCompare(right.title));
}

function createProtocolScopeRef(guideline: { id: string; code?: string | null; title: string }): ProtocolScopeRef {
  return {
    id: guideline.id,
    code: guideline.code,
    title: guideline.title,
  };
}

function protocolRefMatchesGuideline(ref: ProtocolScopeRef, guideline: { id: string; code?: string | null; title: string }) {
  return ref.id === guideline.id || ref.code === guideline.code || ref.title === guideline.title;
}

function mergeLocalGuidelines(items: Guideline[]) {
  const hasSurgicalGuideline = items.some((guideline) =>
    guideline.code === surgicalProphylaxisGuideline.code ||
    guideline.id === surgicalProphylaxisGuideline.id ||
    guideline.title === surgicalProphylaxisGuideline.title
  );

  return hasSurgicalGuideline ? items : [...items, surgicalProphylaxisGuideline];
}

function buildSurgicalProphylaxisGuideline(): Guideline {
  const sections = Array.from(
    new Map(
      surgicalProcedureRecommendations.map((procedure) => [
        procedure.section,
        {
          id: `local-${procedure.section.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          title: procedure.section,
          content: `${surgicalProcedureRecommendations.filter((item) => item.section === procedure.section).length} stored surgical prophylaxis procedures.`,
          sortOrder: Number(procedure.section.match(/^4\.(\d+)/)?.[1] ?? 99),
        },
      ])
    ).values()
  ).sort((left, right) => left.sortOrder - right.sortOrder);

  return {
    id: 'SAP-SG-2022-local',
    code: 'SAP-SG-2022',
    title: 'National Surgical Antibiotic Prophylaxis Guideline (Singapore)',
    organization: 'NCID Singapore / NASEP',
    localVersion: '1.0',
    sourceYear: 2022,
    sourceUrl: 'https://www.ncid.sg/Health-Professionals/Documents/NationalSAPGuidelineSingapore.pdf',
    diseaseCode: 'SURGICAL_PROPHYLAXIS',
    protocolType: 'Guideline',
    hospitalName: null,
    clinicalCategory: 'Surgical Prophylaxis',
    status: 'Active',
    sections,
    attachments: [],
  };
}

function groupCustomProtocols(guidelines: Guideline[]): ProtocolGroup[] {
  const groups = new Map<string, ProtocolGroup>();

  for (const guideline of guidelines) {
    const hospital = guideline.hospitalName || guideline.organization || 'Unassigned Hospital';
    const key = hospital.trim().toLowerCase() || 'unassigned-hospital';
    const group = groups.get(key);

    if (group) {
      group.protocols.push(guideline);
    } else {
      groups.set(key, { key, title: hospital, protocols: [guideline] });
    }
  }

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      protocols: [...group.protocols].sort((left, right) => left.title.localeCompare(right.title)),
    }))
    .sort((left, right) => left.title.localeCompare(right.title));
}

function isCustomProtocol(guideline: Guideline) {
  return guideline.protocolType === 'CustomProtocol';
}

function isLocalGuideline(guideline: Guideline) {
  return guideline.id.startsWith('local-') || guideline.id.endsWith('-local');
}

function protocolKindLabel(guideline: Guideline) {
  return isCustomProtocol(guideline) ? 'Custom protocol' : 'Guideline';
}

function protocolDiseaseKey(guideline: Guideline) {
  if (guideline.clinicalCategory) {
    return guideline.clinicalCategory.trim().toLowerCase();
  }

  const raw = `${guideline.diseaseCode ?? ''} ${guideline.code} ${guideline.title}`.toUpperCase();

  if (/\b(CAP|HAP|VAP|PNEUMONIA|PNEUMONIAE)\b/.test(raw)) return 'pneumonia';
  if (/\b(UTI|CYSTITIS|PYELONEPHRITIS|URINARY)\b/.test(raw)) return 'uti';
  if (/\b(SSTI|CELLULITIS|SKIN|SOFT TISSUE)\b/.test(raw)) return 'ssti';
  if (/\b(SEPSIS|SEPTIC)\b/.test(raw)) return 'sepsis';
  if (/\b(IAI|INTRA[- ]?ABDOMINAL|ABDOMINAL)\b/.test(raw)) return 'intra-abdominal';

  const fallback = guideline.diseaseCode || guideline.code.split('-')[0] || 'other';
  return fallback.trim().toLowerCase() || 'other';
}

function protocolDiseaseTitle(key: string) {
  const titles: Record<string, string> = {
    pneumonia: 'Pulmonary / Respiratory',
    uti: 'Urinary Tract Infection',
    ssti: 'Skin & Soft Tissue Infection',
    sepsis: 'Sepsis',
    'intra-abdominal': 'Intra-abdominal Infection',
    other: 'Other Protocols',
  };

  return titles[key] ?? key
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  mainColumn: {
    width: '100%',
    maxWidth: 580,
    gap: 16,
  },
  heroPanel: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    padding: 24,
    paddingBottom: 40,
    marginBottom: -24,
  },
  heroCompactLayout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  heroInfo: {
    flex: 1,
    gap: 6,
    minWidth: 0,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  heroTitle: {
    color: Theme.colors.surface,
    fontFamily: Theme.fonts.heading,
    fontSize: 20,
    fontWeight: '700',
    flexShrink: 1,
  },
  heroStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroStatusBadgeText: {
    color: 'rgba(255,255,255,0.85)',
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '500',
  },
  compactRunButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    flexShrink: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    gap: 8,
    ...DesignPreviewTheme.shadows.quiet,
  },
  compactRunButtonText: {
    color: DesignPreviewTheme.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    fontWeight: '700',
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    padding: 20,
    ...DesignPreviewTheme.shadows.quiet,
  },
  label: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  currentHeaderRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  currentHeaderHint: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    lineHeight: 17,
    marginTop: -2,
  },
  currentHeaderBadge: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderColor: 'rgba(16,163,127,0.18)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    flexShrink: 0,
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  currentHeaderBadgeText: {
    color: DesignPreviewTheme.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '800',
  },
  dropdownButton: {
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    minHeight: 86,
    padding: 14,
    ...DesignPreviewTheme.shadows.quiet,
  },
  dropdownPressed: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
  },
  currentProtocolIcon: {
    alignItems: 'center',
    borderRadius: 12,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  dropdownTextBlock: {
    flex: 1,
    gap: 5,
    minWidth: 0,
  },
  dropdownTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 21,
  },
  dropdownMeta: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    lineHeight: 16,
  },
  selectionMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  selectionChip: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderRadius: 999,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  selectionDot: {
    backgroundColor: DesignPreviewTheme.colors.green,
    borderRadius: 999,
    height: 6,
    width: 6,
  },
  selectionChipText: {
    color: DesignPreviewTheme.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '800',
  },
  selectionChipMuted: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  selectionChipMutedText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
  },
  dropdownChevron: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderRadius: 999,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  dropdownMenu: {
    backgroundColor: '#FFFFFF',
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    marginTop: 10,
    padding: 10,
    ...DesignPreviewTheme.shadows.quiet,
  },
  dropdownSection: {
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: DesignPreviewTheme.colors.borderSoft,
    paddingTop: 12,
    marginTop: 6,
  },
  dropdownSectionTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 13,
    fontWeight: '800',
    paddingHorizontal: 2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  emptyGroupText: {
    color: '#807D8B',
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontStyle: 'italic',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  protocolGroup: {
    gap: 6,
  },
  protocolGroupHeader: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderBottomColor: DesignPreviewTheme.colors.borderSoft,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingVertical: 7,
  },
  protocolGroupTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '700',
  },
  protocolGroupCount: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderRadius: 999,
    color: DesignPreviewTheme.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
    minWidth: 26,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
    textAlign: 'center',
  },
  dropdownItem: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  dropdownItemActive: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderColor: DesignPreviewTheme.colors.green,
  },
  dropdownSelectArea: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    minWidth: 0,
  },
  dropdownStatusActions: {
    alignItems: 'flex-end',
    gap: 7,
  },
  dropdownStatusButton: {
    alignItems: 'center',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 4,
    minWidth: 74,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  dropdownActivateButton: {
    backgroundColor: DesignPreviewTheme.colors.green,
  },
  dropdownDeactivateButton: {
    backgroundColor: Theme.colors.warningLight,
    borderColor: '#FCD34D',
    borderWidth: 1,
  },
  dropdownStatusButtonText: {
    color: Theme.colors.surface,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '800',
  },
  dropdownStatusButtonTextPaused: {
    color: Theme.colors.warningDark,
  },
  protocolCheck: {
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: 999,
    borderWidth: 1,
    height: 26,
    justifyContent: 'center',
    width: 26,
  },
  protocolCheckActive: {
    backgroundColor: DesignPreviewTheme.colors.green,
    borderColor: DesignPreviewTheme.colors.green,
  },
  protocolRadio: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: DesignPreviewTheme.colors.border,
    backgroundColor: Theme.colors.surface,
  },
  protocolRadioActive: {
    borderColor: DesignPreviewTheme.colors.green,
    backgroundColor: Theme.colors.surface,
  },
  protocolRadioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: DesignPreviewTheme.colors.green,
  },
  dropdownItemBody: {
    flex: 1,
    minWidth: 0,
  },
  dropdownItemTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    fontWeight: '600',
  },
  dropdownItemTitleActive: {
    color: DesignPreviewTheme.colors.green,
  },
  dropdownItemMeta: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    marginTop: 2,
  },
  selectAllItem: {
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 2,
    padding: 12,
  },
  selectAllItemActive: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderColor: DesignPreviewTheme.colors.green,
  },
  selectAllIcon: {
    alignItems: 'center',
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 12,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  selectAllTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 15,
    fontWeight: '800',
  },
  selectAllMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 7,
  },
  selectAllMetaChip: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderRadius: 999,
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  selectAllState: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderRadius: 999,
    flexShrink: 0,
    justifyContent: 'center',
    minWidth: 48,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  selectAllStateActive: {
    backgroundColor: DesignPreviewTheme.colors.green,
  },
  selectAllStateText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '800',
  },
  selectAllStateTextActive: {
    color: Theme.colors.surface,
  },
  scopePanel: {
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    padding: 14,
    ...DesignPreviewTheme.shadows.quiet,
  },
  scopeInfoRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  scopeInfoIcon: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderRadius: 10,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  scopeInfo: {
    gap: 3,
    flex: 1,
  },
  scopeLabel: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  scopeValue: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    fontWeight: '600',
  },
  scopeActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectedProtocolList: {
    gap: 8,
  },
  selectedProtocolPill: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  selectedProtocolPillActive: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderColor: DesignPreviewTheme.colors.green,
  },
  selectedProtocolMarker: {
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.green,
    borderRadius: 999,
    borderWidth: 1,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  selectedProtocolMarkerActive: {
    backgroundColor: DesignPreviewTheme.colors.green,
  },
  selectedProtocolTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  selectedProtocolPillText: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '800',
  },
  selectedProtocolPillMeta: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  scopeButton: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  scopeButtonSelected: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
  },
  scopeButtonInactive: {
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderWidth: 1,
  },
  scopeButtonCurrent: {
    backgroundColor: DesignPreviewTheme.colors.green,
  },
  scopeButtonAll: {
    backgroundColor: DesignPreviewTheme.colors.green,
  },
  scopeButtonAllCurrent: {
    backgroundColor: DesignPreviewTheme.colors.green,
  },
  scopeButtonTools: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
  },
  scopeButtonActivate: {
    backgroundColor: Theme.colors.success,
  },
  scopeButtonSelectedText: {
    color: DesignPreviewTheme.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '700',
  },
  scopeButtonAllText: {
    color: Theme.colors.surface,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '700',
  },
  scopeButtonActiveText: {
    color: Theme.colors.surface,
  },
  scopeButtonInactiveText: {
    color: DesignPreviewTheme.colors.green,
  },
  statusBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusBadgeActive: {
    backgroundColor: Theme.colors.successLight,
  },
  statusBadgeDraft: {
    backgroundColor: Theme.colors.warningLight,
  },
  statusBadgeText: {
    fontFamily: Theme.fonts.main,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statusTextActive: {
    color: Theme.colors.success,
  },
  statusTextDraft: {
    color: Theme.colors.warningDark,
  },
  protocolHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  protocolIcon: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.green,
    borderRadius: 8,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  protocolTitleBlock: {
    flex: 1,
  },
  protocolEyebrow: {
    color: DesignPreviewTheme.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  protocolTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  protocolMeta: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    marginTop: 4,
  },
  protocolTypeMeta: {
    color: DesignPreviewTheme.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  sectionList: {
    borderTopColor: DesignPreviewTheme.colors.borderSoft,
    borderTopWidth: 1,
    gap: 14,
    paddingTop: 16,
  },
  sectionEntry: {
    gap: 6,
  },
  sectionTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  sectionText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    lineHeight: 21,
  },
  actionRow: {
    borderTopColor: DesignPreviewTheme.colors.borderSoft,
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
    paddingTop: 16,
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  activateButton: {
    backgroundColor: Theme.colors.success,
  },
  deactivateButton: {
    backgroundColor: Theme.colors.warning,
  },
  createButton: {
    alignSelf: 'flex-start',
    backgroundColor: DesignPreviewTheme.colors.azure,
  },
  importButton: {
    alignSelf: 'flex-start',
    backgroundColor: DesignPreviewTheme.colors.green,
  },
  secondaryButton: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
  },
  actionButtonText: {
    color: Theme.colors.surface,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButtonText: {
    color: DesignPreviewTheme.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    fontWeight: '700',
  },
  advancedHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  advancedHeaderStatic: {
    alignItems: 'center',
    borderBottomColor: DesignPreviewTheme.colors.borderSoft,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingBottom: 14,
  },
  advancedTitleBlock: {
    flex: 1,
  },
  advancedTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  advancedSubtitle: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    marginTop: 3,
  },
  advancedBody: {
    borderTopColor: DesignPreviewTheme.colors.borderSoft,
    borderTopWidth: 1,
    gap: 12,
    marginTop: 14,
    paddingTop: 14,
  },
  toolTabs: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    padding: 4,
  },
  toolTab: {
    alignItems: 'center',
    borderRadius: 8,
    flex: 1,
    flexDirection: 'row',
    gap: 7,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  toolTabActive: {
    backgroundColor: DesignPreviewTheme.colors.green,
  },
  toolTabText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '800',
  },
  toolTabTextActive: {
    color: Theme.colors.surface,
  },
  compactHint: {
    alignItems: 'flex-start',
    backgroundColor: DesignPreviewTheme.colors.azureSoft,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 9,
    padding: 12,
  },
  compactHintText: {
    color: DesignPreviewTheme.colors.graphite,
    flex: 1,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    lineHeight: 18,
  },
  auditWorkspace: {
    gap: 12,
  },
  auditTopGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  auditSourceCard: {
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
    flex: 2,
    gap: 9,
    minWidth: 260,
    padding: 14,
  },
  auditScoreCard: {
    borderRadius: 8,
    flex: 1,
    minWidth: 180,
    padding: 14,
  },
  auditToneNeutral: {
    backgroundColor: DesignPreviewTheme.colors.mist,
  },
  auditToneGood: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
  },
  auditToneWarn: {
    backgroundColor: '#FFF6DE',
  },
  auditToneBad: {
    backgroundColor: '#FFE8E5',
  },
  auditHeaderLine: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  auditTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 14,
    fontWeight: '800',
  },
  auditMeta: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    lineHeight: 17,
  },
  auditUploadButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  auditFileMeta: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
  },
  auditScoreLabel: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontWeight: '700',
  },
  auditScoreValue: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 30,
    fontWeight: '900',
    marginTop: 6,
  },
  auditScoreStatus: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  auditStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  auditStat: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minWidth: 120,
    padding: 12,
  },
  auditStatLabel: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
  },
  auditStatValue: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
  },
  auditFindingPanel: {
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
    gap: 9,
    padding: 12,
  },
  auditSectionTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 14,
    fontWeight: '800',
  },
  auditBulletRow: {
    flexDirection: 'row',
    gap: 8,
  },
  auditBulletDot: {
    backgroundColor: DesignPreviewTheme.colors.green,
    borderRadius: 4,
    height: 7,
    marginTop: 6,
    width: 7,
  },
  auditBulletText: {
    color: DesignPreviewTheme.colors.graphite,
    flex: 1,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    lineHeight: 18,
  },
  auditFindingItem: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderRadius: 8,
    gap: 6,
    padding: 10,
  },
  auditFindingHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  auditSeverity: {
    color: DesignPreviewTheme.colors.azure,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '900',
  },
  auditSeverityHigh: {
    color: '#B42318',
  },
  auditFindingPage: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
  },
  auditFindingText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    lineHeight: 18,
  },
  importDivider: {
    borderTopColor: DesignPreviewTheme.colors.borderSoft,
    borderTopWidth: 1,
    marginTop: 8,
    paddingTop: 8,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryList: {
    gap: 8,
    paddingRight: 4,
  },
  categoryChip: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  categoryChipActive: {
    backgroundColor: DesignPreviewTheme.colors.green,
    borderColor: DesignPreviewTheme.colors.green,
  },
  categoryChipText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontWeight: '600',
  },
  categoryChipTextActive: {
    color: Theme.colors.surface,
  },
  typeButton: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  typeButtonActive: {
    backgroundColor: DesignPreviewTheme.colors.green,
    borderColor: DesignPreviewTheme.colors.green,
  },
  typeButtonText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '700',
  },
  typeButtonTextActive: {
    color: Theme.colors.surface,
  },
  inputWrap: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
  },
  input: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    outlineStyle: 'none' as any,
  },
  textareaWrap: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
    padding: 8,
  },
  textarea: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: 'monospace',
    fontSize: 12,
    minHeight: 170,
    padding: 10,
    outlineStyle: 'none' as any,
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 16,
    borderStyle: 'dashed',
    borderWidth: 1,
    gap: 10,
    justifyContent: 'center',
    minHeight: 160,
    padding: 20,
  },
  emptyText: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    fontWeight: '500',
  },
  messageBox: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.azureSoft,
    borderColor: DesignPreviewTheme.colors.azure,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  messageText: {
    color: DesignPreviewTheme.colors.azure,
    flex: 1,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    fontWeight: '600',
  },
});
