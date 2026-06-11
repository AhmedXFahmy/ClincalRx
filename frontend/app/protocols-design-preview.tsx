import { useEffect, useMemo, useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { ProtocolIntelligenceWorkspace } from './protocol-intelligence-design-preview';
import { apiClient } from '@/shared/api/client';
import type { Guideline, ProtocolType, RuleImportResult } from '@/shared/api/types';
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
  const [protocolType, setProtocolType] = useState<ProtocolType>('Guideline');
  const [hospitalName, setHospitalName] = useState('');
  const [clinicalCategory, setClinicalCategory] = useState<(typeof CLINICAL_CATEGORIES)[number]>('Pulmonary / Respiratory');
  const [diseaseCode, setDiseaseCode] = useState('CAP');
  const [title, setTitle] = useState('CAP Imported Protocol');
  const [ruleJson, setRuleJson] = useState(sampleRuleJson);
  const [message, setMessage] = useState<string | null>(null);
  const [activating, setActivating] = useState(false);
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
    const nextScope = { guidelineId: null, title: null, guidelineIds: null, selectedProtocols: null };
    setProtocolScope(nextScope);
    setProtocolScopeState(nextScope);
    setMessage('Evaluation will use all active protocols.');
  }

  function setSelectedProtocols(nextRefs: ProtocolScopeRef[]) {
    const nextScope: ProtocolScope = {
      guidelineId: nextRefs.length === 1 ? nextRefs[0].id : null,
      title: nextRefs.length === 0
        ? 'No protocols selected'
        : nextRefs.length === 1
          ? nextRefs[0].title
          : `${nextRefs.length} selected protocols`,
      guidelineIds: nextRefs.map((item) => item.id),
      selectedProtocols: nextRefs,
    };
    setProtocolScope(nextScope);
    setProtocolScopeState(nextScope);
    setMessage(
      nextRefs.length === 0
        ? 'No protocols are selected for evaluation.'
        : `Evaluation will use ${nextRefs.length} selected protocol${nextRefs.length === 1 ? '' : 's'}.`
    );
  }

  function toggleProtocol(guideline: Guideline) {
    setSelectedId(guideline.id);
    if (guideline.status !== 'Active') {
      setMessage('Activate this protocol first, then select it for evaluation.');
      return;
    }

    const currentRefs = selectedRefs ?? [];
    const exists = currentRefs.some((item) => protocolRefMatchesGuideline(item, guideline));
    const nextRefs = selectedRefs === null
      ? [createProtocolScopeRef(guideline)]
      : exists
      ? currentRefs.filter((item) => !protocolRefMatchesGuideline(item, guideline))
      : [...currentRefs, createProtocolScopeRef(guideline)];

    setSelectedProtocols(nextRefs);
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
        const currentRefs = getSelectedProtocolRefs(getProtocolScope());
        if (currentRefs === null) {
          setSelectedProtocols([createProtocolScopeRef(result)]);
        } else if (!currentRefs.some((ref) => protocolRefMatchesGuideline(ref, result))) {
          setSelectedProtocols([...currentRefs, createProtocolScopeRef(result)]);
        }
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
          <Text style={styles.label}>Current protocol or guidelines</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Select protocol"
            onPress={() => setIsDropdownOpen((value) => !value)}
            style={({ pressed }) => [styles.dropdownButton, pressed && styles.dropdownPressed]}
          >
            <View style={styles.dropdownTextBlock}>
              <Text style={styles.dropdownTitle}>
                {scopeTitle}
              </Text>
              <Text style={styles.dropdownMeta}>{scopeMeta}</Text>
            </View>
            <Feather name={isDropdownOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#807D8B" />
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
                <View style={styles.selectAllIcon}>
                  <Feather name={isAllProtocolsScope(protocolScope) ? 'check' : 'layers'} size={15} color={DesignPreviewTheme.colors.green} />
                </View>
                <View style={styles.dropdownItemBody}>
                  <Text style={styles.selectAllTitle}>Select all protocols</Text>
                  <Text style={styles.dropdownItemMeta}>Use every active guideline and custom protocol</Text>
                </View>
              </Pressable>

              {guidelineGroups.length > 0 || customProtocolGroups.length > 0 ? (
                <>
                  {empiricalGroups.length > 0 ? (
                    <ProtocolDropdownSection
                      title="Empirical Treatment Guidelines"
                      groups={empiricalGroups}
                      protocolScope={protocolScope}
                      statusChanging={activating}
                      onSelect={toggleProtocol}
                      onStatusChange={setProtocolStatus}
                    />
                  ) : null}
                  {surgicalGroups.length > 0 ? (
                    <ProtocolDropdownSection
                      title="Surgical Prophylaxis"
                      groups={surgicalGroups}
                      protocolScope={protocolScope}
                      statusChanging={activating}
                      onSelect={toggleProtocol}
                      onStatusChange={setProtocolStatus}
                    />
                  ) : null}
                  {nonSurgicalGroups.length > 0 ? (
                    <ProtocolDropdownSection
                      title="Non-Surgical Prophylaxis"
                      groups={nonSurgicalGroups}
                      protocolScope={protocolScope}
                      statusChanging={activating}
                      onSelect={toggleProtocol}
                      onStatusChange={setProtocolStatus}
                    />
                  ) : null}
                  {customProtocolGroups.length > 0 ? (
                    <ProtocolDropdownSection
                      title="Custom Protocols"
                      groups={customProtocolGroups}
                      protocolScope={protocolScope}
                      statusChanging={activating}
                      onSelect={toggleProtocol}
                      onStatusChange={setProtocolStatus}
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
              <Text style={styles.advancedTitle}>Import PDF or JSON</Text>
              <Text style={styles.advancedSubtitle}>
                Create a draft protocol, then import from a PDF analysis or a reviewed Rule Engine JSON file.
              </Text>
            </View>
            <Feather name={isAdvancedOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#807D8B" />
          </Pressable>

          {isAdvancedOpen ? (
            <View style={styles.advancedBody}>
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

              <View style={styles.importDivider} />

              <Text style={styles.label}>PDF source</Text>
              <ProtocolIntelligenceWorkspace
                embedded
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
  onStatusChange,
}: {
  title: string;
  groups: ProtocolGroup[];
  protocolScope: ProtocolScope;
  statusChanging: boolean;
  onSelect: (guideline: Guideline) => void;
  onStatusChange: (guideline: Guideline, status: 'Active' | 'Draft') => void;
}) {
  return (
    <View style={styles.dropdownSection}>
      <Text style={styles.dropdownSectionTitle}>{title}</Text>
      {groups.map((group) => (
        <View key={group.key} style={styles.protocolGroup}>
          <View style={styles.protocolGroupHeader}>
            <Text style={styles.protocolGroupTitle}>{group.title}</Text>
            <Text style={styles.protocolGroupCount}>{group.protocols.length.toLocaleString()}</Text>
          </View>

          {group.protocols.map((guideline) => {
            const isSelected = isProtocolRefEnabled(protocolScope, guideline);
            const isActive = guideline.status === 'Active';
            const cannotChangeStatus = statusChanging || isLocalGuideline(guideline);
            return (
              <View key={guideline.id} style={[styles.dropdownItem, isSelected && styles.dropdownItemActive]}>
                <Pressable
                  onPress={() => onSelect(guideline)}
                  style={({ pressed }) => [styles.dropdownSelectArea, pressed && styles.dropdownPressed]}
                >
                  <View style={[styles.protocolCheck, isSelected && styles.protocolCheckActive]}>
                    {isSelected ? (
                      <Feather name="check" size={13} color={Theme.colors.surface} />
                    ) : null}
                  </View>
                  <View style={styles.dropdownItemBody}>
                    <Text style={[styles.dropdownItemTitle, isSelected && styles.dropdownItemTitleActive]}>
                      {guideline.title}
                    </Text>
                    <Text style={styles.dropdownItemMeta}>
                      {guideline.code} | {protocolKindLabel(guideline)}
                    </Text>
                  </View>
                </Pressable>

                <View style={styles.dropdownStatusActions}>
                  <View style={[styles.statusBadge, isActive ? styles.statusBadgeActive : styles.statusBadgeDraft]}>
                    <Text style={[styles.statusBadgeText, isActive ? styles.statusTextActive : styles.statusTextDraft]}>
                      {guideline.status}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => onStatusChange(guideline, isActive ? 'Draft' : 'Active')}
                    disabled={cannotChangeStatus}
                    style={[
                      styles.dropdownStatusButton,
                      isActive ? styles.dropdownDeactivateButton : styles.dropdownActivateButton,
                      cannotChangeStatus && styles.actionButtonDisabled,
                    ]}
                  >
                    <Text style={styles.dropdownStatusButtonText}>
                      {isActive ? 'Deactivate' : 'Activate'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      ))}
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
  dropdownButton: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 58,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  dropdownPressed: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
  },
  dropdownTextBlock: {
    flex: 1,
    gap: 3,
  },
  dropdownTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  dropdownMeta: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    lineHeight: 16,
  },
  dropdownMenu: {
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    marginTop: 8,
    padding: 6,
  },
  dropdownSection: {
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: DesignPreviewTheme.colors.borderSoft,
    paddingTop: 12,
    marginTop: 6,
  },
  dropdownSectionTitle: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 4,
    textTransform: 'uppercase',
  },
  protocolGroup: {
    gap: 4,
  },
  protocolGroupHeader: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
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
    borderRadius: 8,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  dropdownItemActive: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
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
    gap: 6,
  },
  dropdownStatusButton: {
    alignItems: 'center',
    borderRadius: 6,
    minWidth: 78,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  dropdownActivateButton: {
    backgroundColor: Theme.colors.success,
  },
  dropdownDeactivateButton: {
    backgroundColor: Theme.colors.warning,
  },
  dropdownStatusButtonText: {
    color: Theme.colors.surface,
    fontFamily: Theme.fonts.main,
    fontSize: 11,
    fontWeight: '700',
  },
  protocolCheck: {
    alignItems: 'center',
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 6,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  protocolCheckActive: {
    backgroundColor: DesignPreviewTheme.colors.green,
    borderColor: DesignPreviewTheme.colors.green,
  },
  dropdownItemBody: {
    flex: 1,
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
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  selectAllItemActive: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderColor: DesignPreviewTheme.colors.green,
  },
  selectAllIcon: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderRadius: 8,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  selectAllTitle: {
    color: DesignPreviewTheme.colors.green,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    fontWeight: '700',
  },
  scopePanel: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    marginTop: 12,
    padding: 12,
  },
  scopeInfo: {
    gap: 3,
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
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  selectedProtocolPillActive: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderColor: DesignPreviewTheme.colors.green,
  },
  selectedProtocolPillText: {
    color: DesignPreviewTheme.colors.charcoal,
    flex: 1,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '600',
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
