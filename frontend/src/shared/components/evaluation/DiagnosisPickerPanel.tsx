import { useState, useEffect, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { Theme } from '@/shared/theme';
import type { Disease } from '@/shared/api/types';
import { useDiseaseSearch } from '@/shared/hooks/useDiseaseSearch';
import {
  getSurgicalProcedureCodeSet,
  getSurgicalProcedureDescription,
  getSurgicalProcedureDisplayName,
  getSurgicalProcedureOrder,
  getSurgicalProcedurePopulation,
  getSurgicalProcedureSection,
  searchSurgicalProphylaxisDiseases,
  type SurgicalPopulation,
} from '@/shared/data/surgicalProphylaxisCatalog';
import {
  getNonSurgicalProphylaxisConditionCodeSet,
  getNonSurgicalProphylaxisConditionDescription,
  getNonSurgicalProphylaxisConditionDisplayName,
  getNonSurgicalProphylaxisConditionSection,
  searchNonSurgicalProphylaxisDiseases,
} from '@/shared/data/nonSurgicalProphylaxisCatalog';

type DiagnosisPickerPanelProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (disease: Disease) => void;
  surgicalOnly?: boolean;
  includeLocalSurgical?: boolean;
  surgicalProtocolCodes?: string[] | null;
  surgicalPopulation?: SurgicalPopulation | null;
  nonSurgicalProphylaxisOnly?: boolean;
  nonSurgicalProphylaxisProtocolCodes?: string[] | null;
};

export function DiagnosisPickerPanel({
  visible,
  onClose,
  onSelect,
  surgicalOnly = false,
  includeLocalSurgical = true,
  surgicalProtocolCodes = null,
  surgicalPopulation = null,
  nonSurgicalProphylaxisOnly = false,
  nonSurgicalProphylaxisProtocolCodes = null,
}: DiagnosisPickerPanelProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'recommended' | 'all'>('recommended');
  const slideAnim = useRef(new Animated.Value(400)).current; // Start off-screen right
  const [renderPanel, setRenderPanel] = useState(visible);

  const { diseases, loading } = useDiseaseSearch(query, renderPanel);
  const allowedSurgicalCodes = useMemo(
    () => getSurgicalProcedureCodeSet(surgicalProtocolCodes),
    [surgicalProtocolCodes],
  );
  const localSurgicalDiseases = useMemo(
    () => searchSurgicalProphylaxisDiseases(query, surgicalProtocolCodes, surgicalPopulation),
    [query, surgicalProtocolCodes, surgicalPopulation],
  );
  const allowedNonSurgicalProphylaxisCodes = useMemo(
    () => getNonSurgicalProphylaxisConditionCodeSet(nonSurgicalProphylaxisProtocolCodes),
    [nonSurgicalProphylaxisProtocolCodes],
  );
  const localNonSurgicalProphylaxisDiseases = useMemo(
    () => searchNonSurgicalProphylaxisDiseases(query, nonSurgicalProphylaxisProtocolCodes),
    [query, nonSurgicalProphylaxisProtocolCodes],
  );
  const visibleDiseases = useMemo(() => {
    // 1. Process Surgical Diseases
    const isAllowedSurgicalDisease = (disease: Disease) =>
      !allowedSurgicalCodes || allowedSurgicalCodes.has(disease.code.toUpperCase());
    const isAllowedSurgicalPopulation = (disease: Disease) =>
      !surgicalPopulation || getSurgicalProcedurePopulation(disease.code, surgicalProtocolCodes) === surgicalPopulation;
      
    const apiSurgicalDiseases = diseases
      .filter((disease) => disease.specialty.toLowerCase() === 'surgical prophylaxis')
      .filter(isAllowedSurgicalDisease)
      .filter(isAllowedSurgicalPopulation);
      
    const byCodeSurgical = new Map<string, Disease>();
    const localSurgicalItems = includeLocalSurgical
      ? localSurgicalDiseases.filter(isAllowedSurgicalDisease).filter(isAllowedSurgicalPopulation)
      : [];
    for (const disease of [...apiSurgicalDiseases, ...localSurgicalItems]) {
      byCodeSurgical.set(disease.code, disease);
    }
    const processedSurgical = Array.from(byCodeSurgical.values());

    // 2. Process Non-Surgical Diseases
    const isAllowedNonSurgicalDisease = (disease: Disease) =>
      !allowedNonSurgicalProphylaxisCodes || allowedNonSurgicalProphylaxisCodes.has(disease.code.toUpperCase());
      
    const apiNonSurgicalDiseases = diseases
      .filter((disease) => disease.specialty.toLowerCase() === 'non-surgical antimicrobial prophylaxis')
      .filter(isAllowedNonSurgicalDisease);
      
    const byCodeNonSurgical = new Map<string, Disease>();
    for (const disease of [...apiNonSurgicalDiseases, ...localNonSurgicalProphylaxisDiseases.filter(isAllowedNonSurgicalDisease)]) {
      byCodeNonSurgical.set(disease.code, disease);
    }
    const processedNonSurgical = Array.from(byCodeNonSurgical.values());

    // 3. Process Others
    const otherDiseases = diseases.filter(d => 
      d.specialty.toLowerCase() !== 'surgical prophylaxis' && 
      d.specialty.toLowerCase() !== 'non-surgical antimicrobial prophylaxis');

    if (surgicalOnly) return processedSurgical;
    if (nonSurgicalProphylaxisOnly) return processedNonSurgical;
    
    return [...processedSurgical, ...processedNonSurgical, ...otherDiseases];
  }, [
    allowedSurgicalCodes, 
    allowedNonSurgicalProphylaxisCodes,
    diseases, 
    includeLocalSurgical, 
    localSurgicalDiseases, 
    localNonSurgicalProphylaxisDiseases,
    surgicalPopulation,
    surgicalProtocolCodes,
    surgicalOnly,
    nonSurgicalProphylaxisOnly
  ]);

  const visibleNonSurgicalProphylaxisDiseases = useMemo(
    () => visibleDiseases.filter(d => d.specialty.toLowerCase() === 'non-surgical antimicrobial prophylaxis'),
    [visibleDiseases]
  );
  const surgicalGroups = useMemo(() => {
    const groups = new Map<string, Disease[]>();
    for (const disease of visibleDiseases) {
      const section = getSurgicalProcedureSection(disease.code, surgicalProtocolCodes)
        ?? disease.aliases.find((alias) => /^4\.\d+\./.test(alias))
        ?? 'Surgical Prophylaxis';
      const current = groups.get(section) ?? [];
      current.push(disease);
      groups.set(section, current);
    }

    return Array.from(groups.entries()).map(([title, items]) => ({
      title,
      items: items.sort((a, b) => {
        const leftOrder = getSurgicalProcedureOrder(a.code, surgicalProtocolCodes);
        const rightOrder = getSurgicalProcedureOrder(b.code, surgicalProtocolCodes);
        if (leftOrder !== rightOrder) return leftOrder - rightOrder;

        const leftName = getSurgicalProcedureDisplayName(a.code, surgicalProtocolCodes) ?? a.displayName;
        const rightName = getSurgicalProcedureDisplayName(b.code, surgicalProtocolCodes) ?? b.displayName;
        return leftName.localeCompare(rightName);
      }),
    }));
  }, [surgicalProtocolCodes, visibleDiseases]);
  const nonSurgicalProphylaxisGroups = useMemo(() => {
    const groups = new Map<string, Disease[]>();
    for (const disease of visibleNonSurgicalProphylaxisDiseases) {
      const section = getNonSurgicalProphylaxisConditionSection(disease.code, nonSurgicalProphylaxisProtocolCodes)
        ?? 'Non-Surgical Antimicrobial Prophylaxis';
      const current = groups.get(section) ?? [];
      current.push(disease);
      groups.set(section, current);
    }

    return Array.from(groups.entries()).map(([title, items]) => ({
      title,
      items: items.sort((a, b) => {
        const leftName = getNonSurgicalProphylaxisConditionDisplayName(a.code, nonSurgicalProphylaxisProtocolCodes) ?? a.displayName;
        const rightName = getNonSurgicalProphylaxisConditionDisplayName(b.code, nonSurgicalProphylaxisProtocolCodes) ?? b.displayName;
        return leftName.localeCompare(rightName);
      }),
    }));
  }, [nonSurgicalProphylaxisProtocolCodes, visibleNonSurgicalProphylaxisDiseases]);
  const getDiagnosisMeta = (disease: Disease) => {
    const isSurg = disease.specialty.toLowerCase() === 'surgical prophylaxis';
    const isNonSurg = disease.specialty.toLowerCase() === 'non-surgical antimicrobial prophylaxis';

    if (isSurg) {
      return getSurgicalProcedureDescription(disease.code, surgicalProtocolCodes)
        ?? `${disease.code} - ${disease.specialty}`;
    }

    if (isNonSurg) {
      return getNonSurgicalProphylaxisConditionDescription(disease.code, nonSurgicalProphylaxisProtocolCodes)
        ?? `${disease.code} - ${disease.specialty}`;
    }

    return `${disease.code} - ${disease.specialty}`;
  };
  const diagnosisIcon = 'activity';
  const renderDiseaseItem = (disease: Disease) => {
    const isSurg = disease.specialty.toLowerCase() === 'surgical prophylaxis';
    const isNonSurg = disease.specialty.toLowerCase() === 'non-surgical antimicrobial prophylaxis';
    
    const displayName = isSurg
      ? getSurgicalProcedureDisplayName(disease.code, surgicalProtocolCodes) ?? disease.displayName
      : isNonSurg
        ? getNonSurgicalProphylaxisConditionDisplayName(disease.code, nonSurgicalProphylaxisProtocolCodes) ?? disease.displayName
      : disease.displayName;
      
    return (
    <Pressable key={disease.id} style={styles.item} onPress={() => onSelect({ ...disease, displayName })}>
      <View style={styles.itemIcon}>
        <Feather name={diagnosisIcon} size={16} color={Theme.colors.forest} />
      </View>
      <View style={styles.itemBody}>
        <Text style={styles.itemTitle}>{displayName}</Text>
        <Text style={styles.itemMeta}>{getDiagnosisMeta(disease)}</Text>
      </View>
    </Pressable>
    );
  };
  const renderSurgicalGroups = () => (
    <>
      {surgicalGroups.map((group) => (
        <View key={group.title} style={styles.section}>
          <Text style={styles.surgicalSectionTitle}>{group.title}</Text>
          {group.items.map(renderDiseaseItem)}
        </View>
      ))}
      {surgicalGroups.length === 0 ? (
        <Text style={styles.emptyText}>
          {query.length > 0 ? `No surgical prophylaxis results found for "${query}"` : 'No surgical prophylaxis procedures found.'}
        </Text>
      ) : null}
    </>
  );
  const renderNonSurgicalProphylaxisGroups = () => (
    <>
      {nonSurgicalProphylaxisGroups.map((group) => (
        <View key={group.title} style={styles.section}>
          <Text style={styles.surgicalSectionTitle}>{group.title}</Text>
          {group.items.map(renderDiseaseItem)}
        </View>
      ))}
      {nonSurgicalProphylaxisGroups.length === 0 ? (
        <Text style={styles.emptyText}>
          {query.length > 0
            ? `No non-surgical prophylaxis results found for "${query}"`
            : 'No non-surgical antimicrobial prophylaxis conditions found.'}
        </Text>
      ) : null}
    </>
  );

  useEffect(() => {
    if (visible) {
      setRenderPanel(true);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 400,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        setRenderPanel(false);
      });
    }
  }, [visible, slideAnim]);

  if (!renderPanel) {
    return null;
  }

  return (
    <Animated.View style={[styles.panel, { transform: [{ translateX: slideAnim }] }]}>
      <View style={styles.header}>
        <View style={{ width: 44 }} />
        <Text style={styles.headerTitle}>Select Diagnosis</Text>
        <Pressable onPress={onClose} style={styles.backButton}>
          <Feather name="arrow-right" size={20} color={Theme.colors.text.main} />
        </Pressable>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Feather name="search" size={18} color={Theme.colors.text.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
            placeholder="Search for a diagnosis..."
            placeholderTextColor={Theme.colors.text.muted}
            autoFocus={visible}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} style={styles.clearSearch}>
              <Feather name="x" size={16} color={Theme.colors.text.muted} />
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.tabs}>
        <Pressable 
          style={[styles.tab, tab === 'recommended' && styles.tabActive]} 
          onPress={() => setTab('recommended')}
        >
          <Text style={[styles.tabText, tab === 'recommended' && styles.tabTextActive]}>
            Recommended
          </Text>
        </Pressable>
        <Pressable 
          style={[styles.tab, tab === 'all' && styles.tabActive]} 
          onPress={() => setTab('all')}
        >
          <Text style={[styles.tabText, tab === 'all' && styles.tabTextActive]}>
            All Diagnoses
          </Text>
        </Pressable>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading && !surgicalOnly && !nonSurgicalProphylaxisOnly ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Theme.colors.forest} />
          </View>
        ) : query.length > 0 ? (
          surgicalOnly ? (
            renderSurgicalGroups()
          ) : nonSurgicalProphylaxisOnly ? (
            renderNonSurgicalProphylaxisGroups()
          ) : (
          // Search results view
          <View style={styles.section}>
             {visibleDiseases.length > 0 ? (
                visibleDiseases.map(renderDiseaseItem)
             ) : (
                <Text style={styles.emptyText}>No results found for "{query}"</Text>
             )}
          </View>
          )
        ) : surgicalOnly ? (
          renderSurgicalGroups()
        ) : nonSurgicalProphylaxisOnly ? (
          renderNonSurgicalProphylaxisGroups()
        ) : tab === 'recommended' ? (
          // Recommended View
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                <Feather name="zap" size={14} color={Theme.colors.text.secondary} /> Quick Diagnoses
              </Text>
              <Pressable style={styles.item} onPress={() => onSelect({ id: '1', code: 'CAP', displayName: 'Community-Acquired Pneumonia', specialty: 'Pulmonology', isActive: true, aliases: [] })}>
                <View style={styles.itemIcon}><Text style={{fontSize:16}}>🫁</Text></View>
                <View style={styles.itemBody}>
                  <Text style={styles.itemTitle}>Community-Acquired Pneumonia</Text>
                  <Text style={styles.itemMeta}>CAP</Text>
                </View>
                <Text style={styles.badgeText}>Common</Text>
                <View style={styles.signalBars}>
                   <View style={[styles.signalBar, styles.signalBarActive]} />
                   <View style={[styles.signalBar, styles.signalBarActive]} />
                   <View style={[styles.signalBar, styles.signalBarActive]} />
                </View>
              </Pressable>
              <Pressable style={styles.item} onPress={() => onSelect({ id: '2', code: 'UTI', displayName: 'Urinary Tract Infection', specialty: 'Urology', isActive: true, aliases: [] })}>
                <View style={styles.itemIcon}><Text style={{fontSize:16}}>🦠</Text></View>
                <View style={styles.itemBody}>
                  <Text style={styles.itemTitle}>Urinary Tract Infection</Text>
                  <Text style={styles.itemMeta}>UTI</Text>
                </View>
                <Text style={styles.badgeText}>Common</Text>
                <View style={styles.signalBars}>
                   <View style={[styles.signalBar, styles.signalBarActive]} />
                   <View style={[styles.signalBar, styles.signalBarActive]} />
                   <View style={[styles.signalBar, styles.signalBarActive]} />
                </View>
              </Pressable>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                <Feather name="star" size={14} color={Theme.colors.text.secondary} /> Favorites (0/10)
              </Text>
              <Text style={styles.emptyText}>Click the star next to a diagnosis to add it to your favorites.</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                <Feather name="clock" size={14} color={Theme.colors.text.secondary} /> Recent Diagnoses
              </Text>
              <Pressable style={styles.item} onPress={() => onSelect({ id: '3', code: 'HAP', displayName: 'Hospital-Acquired Pneumonia', specialty: 'Pulmonology', isActive: true, aliases: [] })}>
                <View style={styles.itemIcon}><Text style={{fontSize:16}}>🏥</Text></View>
                <View style={styles.itemBody}>
                  <Text style={styles.itemTitle}>Hospital-Acquired Pneumonia</Text>
                </View>
                <Text style={styles.badgeText}>Yesterday</Text>
              </Pressable>
            </View>
          </>
        ) : (
          // All Diagnoses View
          <View style={styles.section}>
            {visibleDiseases.map(renderDiseaseItem)}
          </View>
        )}
        <View style={{height: 40}} />
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 400,
    backgroundColor: Theme.colors.surfaceWarm,
    borderLeftWidth: 1,
    borderLeftColor: Theme.colors.border,
    zIndex: 100,
    ...Theme.shadows.strong,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text.main,
    fontFamily: Theme.fonts.heading,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: Theme.colors.text.main,
    outlineStyle: 'none' as any,
  },
  clearSearch: {
    padding: 8,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    paddingHorizontal: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: Theme.colors.forest,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text.secondary,
  },
  tabTextActive: {
    color: Theme.colors.forest,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.text.main,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    fontFamily: Theme.fonts.main,
  },
  surgicalSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.text.main,
    marginBottom: 10,
    fontFamily: Theme.fonts.heading,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.borderLight,
  },
  itemIcon: {
    width: 32,
    alignItems: 'center',
    paddingTop: 1,
  },
  itemBody: {
    flex: 1,
    marginLeft: 8,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text.main,
  },
  itemMeta: {
    fontSize: 12,
    color: Theme.colors.text.muted,
    marginTop: 2,
    lineHeight: 17,
  },
  badgeText: {
    fontSize: 12,
    color: Theme.colors.forest,
    marginRight: 8,
  },
  signalBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 12,
  },
  signalBar: {
    width: 3,
    height: 6,
    backgroundColor: Theme.colors.border,
    borderRadius: 1,
  },
  signalBarActive: {
    backgroundColor: Theme.colors.forest,
    height: 10,
  },
  emptyText: {
    fontSize: 13,
    color: Theme.colors.text.muted,
    paddingVertical: 12,
  },
  center: {
    paddingTop: 40,
    alignItems: 'center',
  }
});
