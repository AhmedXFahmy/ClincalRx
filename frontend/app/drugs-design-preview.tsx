import { createElement, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { apiClient } from '@/shared/api/client';
import type { DrugClass, DrugDetail, DrugDetailSection, DrugSearchResult, DrugSummary } from '@/shared/api/types';
import { AppShell } from '@/shared/components/AppShell';
import { Theme } from '@/shared/theme';
import { DesignPreviewTheme } from '@/shared/designPreviewTheme';
import { LinearGradient } from 'expo-linear-gradient';

type SearchMode = 'name' | 'class';
type DrugListRow = {
  drugId: number;
  title: string;
  meta: string;
};

export default function DrugsScreen() {
  const [summary, setSummary] = useState<DrugSummary | null>(null);
  const [classes, setClasses] = useState<DrugClass[]>([]);
  const [mode, setMode] = useState<SearchMode>('name');
  const [query, setQuery] = useState('');
  const [nameResults, setNameResults] = useState<DrugSearchResult[]>([]);
  const [selectedClass, setSelectedClass] = useState<DrugClass | null>(null);
  const [selectedDrugId, setSelectedDrugId] = useState<number | null>(null);
  const [detail, setDetail] = useState<DrugDetail | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<number, boolean>>({});
  const [expandedSubSections, setExpandedSubSections] = useState<Record<number, boolean>>({});
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const detailCache = useRef(new Map<number, DrugDetail>());

  useEffect(() => {
    apiClient.getDrugSummary()
      .then(setSummary)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unable to load drug summary'));

    apiClient.getDrugClasses()
      .then(setClasses)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unable to load drug classes'));
  }, []);

  useEffect(() => {
    setQuery('');
    setSelectedClass(null);
    setSelectedDrugId(null);
    setDetail(null);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'name') return;

    let alive = true;
    const timer = setTimeout(() => {
      setLoadingSearch(true);
      setError(null);
      const limit = query.trim() ? 100 : summary?.distinctDrugCount ?? 2000;
      apiClient.searchDrugs(query, limit)
        .then((items) => {
          if (!alive) return;
          setNameResults(items);
          setSelectedDrugId(null);
          setDetail(null);
        })
        .catch((err: unknown) => {
          if (alive) {
            setError(err instanceof Error ? err.message : 'Unable to search drugs');
          }
        })
        .finally(() => {
          if (alive) {
            setLoadingSearch(false);
          }
        });
    }, 220);

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [mode, query, summary?.distinctDrugCount]);

  useEffect(() => {
    if (!selectedDrugId) {
      setDetail(null);
      return;
    }

    const cachedDetail = detailCache.current.get(selectedDrugId);
    if (cachedDetail) {
      setDetail(cachedDetail);
      setLoadingDetail(false);
      return;
    }

    let alive = true;
    setLoadingDetail(true);
    setError(null);
    apiClient.getDrugDetail(selectedDrugId)
      .then((item) => {
        if (alive) {
          detailCache.current.set(selectedDrugId, item);
          setDetail(item);
        }
      })
      .catch((err: unknown) => {
        if (alive) {
          setError(err instanceof Error ? err.message : 'Unable to load drug details');
        }
      })
      .finally(() => {
        if (alive) {
          setLoadingDetail(false);
        }
      });

    return () => {
      alive = false;
    };
  }, [selectedDrugId]);

  useEffect(() => {
    if (!detail) {
      setExpandedSections({});
      setExpandedSubSections({});
      return;
    }

    const sections = visibleSectionsFor(detail);
    const defaultSection = sections.find((section) => section.sectionId === 1) ?? sections[0];
    if (!defaultSection) return;

    const nextSections: Record<number, boolean> = { [defaultSection.sectionId]: true };
    const nextSubSections: Record<number, boolean> = {};
    defaultSection.subSections
      .filter((subSection) => subSection.monograph.trim().length > 0)
      .forEach((subSection) => {
        nextSubSections[subSection.subSectionId] = true;
      });

    setExpandedSections(nextSections);
    setExpandedSubSections(nextSubSections);
  }, [detail]);

  const filteredClasses = useMemo(() => {
    const normalized = normalize(query);
    if (!normalized) return classes;

    return classes.filter((item) =>
      normalize(item.title).includes(normalized) ||
      item.drugs.some((drug) => normalize(drug.title).includes(normalized)),
    );
  }, [classes, query]);

  const classDrugRows = useMemo(() => {
    if (!selectedClass) return [];
    const seen = new Set<number>();
    const unique = [];
    const normalized = normalize(query);

    for (const drug of selectedClass.drugs) {
      if (seen.has(drug.drugId)) continue;
      if (normalized && !normalize(drug.title).includes(normalized)) continue;
      seen.add(drug.drugId);
      unique.push(drug);
    }

    return unique.sort((left, right) => left.title.localeCompare(right.title));
  }, [selectedClass, query]);

  const selectedTitle = detail?.title ?? selectedLabel(selectedDrugId, nameResults, classDrugRows);
  const visibleSections = detail ? visibleSectionsFor(detail) : [];

  const drugRows = useMemo<DrugListRow[]>(() => {
    if (mode === 'name') {
      return nameResults.map((drug) => ({
        drugId: drug.drugId,
        title: drug.title,
        meta: drug.classes.slice(0, 2).join(' | ') || `${drug.monographCount} sections`,
      }));
    }

    if (!selectedClass) return [];

    return classDrugRows.map((drug) => ({
      drugId: drug.drugId,
      title: drug.title,
      meta: selectedClass.title,
    }));
  }, [classDrugRows, mode, nameResults, selectedClass]);

  const selectDrug = useCallback((drugId: number) => {
    setSelectedDrugId((current) => current === drugId ? current : drugId);
  }, []);

  const renderDrugRow = useCallback(({ item }: { item: DrugListRow }) => (
    <DrugRow
      drugId={item.drugId}
      title={item.title}
      meta={item.meta}
      isSelected={selectedDrugId === item.drugId}
      onSelect={selectDrug}
    />
  ), [selectDrug, selectedDrugId]);

  function toggleSection(section: DrugDetailSection) {
    const subSections = section.subSections.filter((subSection) => subSection.monograph.trim().length > 0);
    const isOpen = expandedSections[section.sectionId];

    setExpandedSections((current) => ({
      ...current,
      [section.sectionId]: !isOpen,
    }));

    if (!isOpen) {
      setExpandedSubSections((current) => {
        const next = { ...current };
        subSections.forEach((subSection) => {
          next[subSection.subSectionId] = true;
        });
        return next;
      });
    }
  }

  function toggleSubSection(subSectionId: number) {
    setExpandedSubSections((current) => ({
      ...current,
      [subSectionId]: !current[subSectionId],
    }));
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
                  <Feather name="database" size={20} color={Theme.colors.surface} />
                  <Text style={styles.heroTitle}>Drug Library</Text>
                </View>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusBadgeText}>
                    {summary ? `${summary.count.toLocaleString()} names | ${summary.version}` : 'Loading reference...'}
                  </Text>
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

        {error ? (
          <View style={styles.errorBox}>
            <Feather name="alert-circle" size={14} color="#FF4C51" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.workspace}>
          <View style={styles.browserPanel}>
            <View style={styles.searchContainer}>
              <View style={styles.searchBox}>
                <Feather name="search" size={18} color={Theme.colors.text.muted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={mode === 'name' ? 'Search generic or brand name' : selectedClass ? 'Filter drugs in selected class' : 'Search class or drug in class'}
                  placeholderTextColor={Theme.colors.text.muted}
                  style={styles.searchInput}
                />
                {loadingSearch ? (
                  <ActivityIndicator size="small" color={DesignPreviewTheme.colors.green} />
                ) : query.length > 0 ? (
                  <Pressable onPress={() => setQuery('')} style={styles.clearSearch}>
                    <Feather name="x" size={16} color={Theme.colors.text.muted} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            <View style={styles.tabs}>
              <Pressable
                style={[styles.tab, mode === 'name' && styles.tabActive]}
                onPress={() => setMode('name')}
              >
                <Text style={[styles.tabText, mode === 'name' && styles.tabTextActive]}>
                  By Name
                </Text>
              </Pressable>
              <Pressable
                style={[styles.tab, mode === 'class' && styles.tabActive]}
                onPress={() => setMode('class')}
              >
                <Text style={[styles.tabText, mode === 'class' && styles.tabTextActive]}>
                  By Class
                </Text>
              </Pressable>
            </View>

            <View style={styles.browserHeader}>
              <View>
                <Text style={styles.browserTitle}>
                  {mode === 'name'
                    ? (query.trim() ? 'Drug Search Results' : 'All Drugs')
                    : selectedClass ? selectedClass.title : 'Drug Classes'}
                </Text>
                <Text style={styles.browserMeta}>
                  {mode === 'name'
                    ? `${nameResults.length.toLocaleString()} shown`
                    : selectedClass ? `${classDrugRows.length.toLocaleString()} drugs in class` : `${filteredClasses.length.toLocaleString()} classes shown`}
                </Text>
              </View>
              {mode === 'class' && selectedClass ? (
                <Pressable
                  onPress={() => {
                    setSelectedClass(null);
                    setSelectedDrugId(null);
                    setDetail(null);
                  }}
                  style={styles.smallButton}
                >
                  <Text style={styles.smallButtonText}>Classes</Text>
                </Pressable>
              ) : null}
            </View>

            {mode === 'name' || selectedClass ? (
              <FlatList
                data={drugRows}
                extraData={selectedDrugId}
                keyExtractor={(item) => String(item.drugId)}
                renderItem={renderDrugRow}
                style={styles.resultsPane}
                contentContainerStyle={styles.resultsContent}
                keyboardShouldPersistTaps="handled"
                initialNumToRender={18}
                maxToRenderPerBatch={18}
                removeClippedSubviews
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  !loadingSearch && mode === 'name' ? (
                    <Text style={styles.emptyText}>No matching drugs found.</Text>
                  ) : null
                }
              />
            ) : (
              <ScrollView style={styles.resultsPane} contentContainerStyle={styles.resultsContent}>
                {filteredClasses.map((drugClass) => (
                  <Pressable
                    key={drugClass.classId}
                    onPress={() => {
                      setSelectedClass(drugClass);
                      setSelectedDrugId(null);
                      setDetail(null);
                    }}
                    style={({ pressed }) => [styles.item, pressed && styles.rowPressed]}
                  >
                    <View style={styles.itemIcon}>
                      <Feather name="folder" size={16} color={DesignPreviewTheme.colors.green} />
                    </View>
                    <View style={styles.itemBody}>
                      <Text style={styles.itemTitle}>{drugClass.title}</Text>
                      <Text style={styles.itemMeta}>{uniqueDrugCount(drugClass).toLocaleString()} drugs</Text>
                    </View>
                    <Feather name="chevron-right" size={17} color="#807D8B" />
                  </Pressable>
                ))}
                {!loadingSearch && filteredClasses.length === 0 ? (
                  <Text style={styles.emptyText}>No matching classes found.</Text>
                ) : null}
              </ScrollView>
            )}
          </View>

          <View style={styles.detailPane}>
            {loadingDetail ? (
              <View style={styles.loadingDetail}>
                <ActivityIndicator color={DesignPreviewTheme.colors.green} />
                <Text style={styles.emptyText}>Loading drug monograph...</Text>
              </View>
            ) : detail ? (
              <ScrollView contentContainerStyle={styles.detailContent}>
                <View style={styles.detailHeader}>
                  <Text style={styles.detailTitle}>{detail.title}</Text>
                  {detail.genericName ? <Text style={styles.detailMeta}>Generic: {detail.genericName}</Text> : null}
                  <Text style={styles.detailMeta}>
                    {detail.names.length.toLocaleString()} names | {detail.classes.length.toLocaleString()} classes | {visibleSections.length.toLocaleString()} available sections
                  </Text>
                </View>

                {detail.classes.length > 0 ? (
                  <View style={styles.tagWrap}>
                    {detail.classes.slice(0, 10).map((item) => (
                      <View key={item.classId} style={styles.tag}>
                        <Text style={styles.tagText}>{item.title}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View style={styles.outlinePanel}>
                  <Text style={styles.outlineTitle}>Drug Outline</Text>
                  <Text style={styles.outlineMeta}>Tap a section to expand or collapse the same monograph structure used by the source app.</Text>
                  {visibleSections.map((section) => {
                    const isOpen = Boolean(expandedSections[section.sectionId]);
                    const isBlackBox = section.sectionId === 2;
                    const sectionSubSections = section.subSections.filter((subSection) => subSection.monograph.trim().length > 0);

                    return (
                      <View key={section.sectionId} style={styles.sectionBlock}>
                        <Pressable
                          onPress={() => toggleSection(section)}
                          style={[
                            styles.sectionAccordionHeaderWrap,
                            isBlackBox && styles.blackBoxHeaderWrap,
                          ]}
                        >
                          {isBlackBox ? (
                            <View style={[styles.sectionAccordionHeader, styles.blackBoxHeader]}>
                              <Text style={styles.sectionNumber}>{section.sectionId + 1}</Text>
                              <Text style={styles.sectionTitle}>{section.title}</Text>
                              <Text style={styles.warningMark}>âš </Text>
                              <Feather name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color="#FFFFFF" />
                            </View>
                          ) : (
                            <LinearGradient
                              colors={['#3D4E5E', '#2F4858']}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                              style={styles.sectionAccordionHeader}
                            >
                              <Text style={styles.sectionNumber}>{section.sectionId + 1}</Text>
                              <Text style={styles.sectionTitle}>{section.title}</Text>
                              <Feather name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color="#FFFFFF" />
                            </LinearGradient>
                          )}
                        </Pressable>

                        {isOpen ? (
                          <View style={styles.subSectionList}>
                            {sectionSubSections.map((subSection) => {
                              const subOpen = Boolean(expandedSubSections[subSection.subSectionId]);
                              return (
                                <View key={subSection.subSectionId} style={styles.subSectionBlock}>
                                  <Pressable
                                    onPress={() => toggleSubSection(subSection.subSectionId)}
                                    style={styles.subSectionHeader}
                                  >
                                    <Feather name={subOpen ? 'chevron-down' : 'chevron-right'} size={15} color={DesignPreviewTheme.colors.green} />
                                    <Text style={styles.subSectionTitle}>{subSection.title}</Text>
                                  </Pressable>
                                  {subOpen ? <MonographContent html={subSection.monograph} /> : null}
                                </View>
                              );
                            })}
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            ) : (
              <View style={styles.emptyDetail}>
                <Text style={styles.emptyTitle}>{selectedTitle ?? 'Choose a drug'}</Text>
                <Text style={styles.emptyText}>
                  {mode === 'class' && selectedClass
                    ? 'Choose a drug from this class to open its monograph outline.'
                    : 'Choose a drug from the list to view its structured outline and content.'}
                </Text>
              </View>
            )}
          </View>
        </View>
        </View>
      </ScrollView>
    </AppShell>
  );
}

const DrugRow = memo(function DrugRow({
  drugId,
  title,
  meta,
  isSelected,
  onSelect,
}: {
  drugId: number;
  title: string;
  meta: string;
  isSelected: boolean;
  onSelect: (drugId: number) => void;
}) {
  return (
    <Pressable
      onPress={() => onSelect(drugId)}
      style={({ pressed }) => [
        styles.item,
        isSelected && styles.itemActive,
        pressed && styles.rowPressed,
      ]}
    >
      <View style={styles.itemBody}>
        <Text style={[styles.itemTitle, isSelected && styles.itemTitleActive]}>{title}</Text>
        <Text style={styles.itemMeta} numberOfLines={2}>{meta}</Text>
      </View>
    </Pressable>
  );
});

function MonographContent({ html }: { html: string }) {
  if (Platform.OS === 'web') {
    return createElement('div' as any, {
      dangerouslySetInnerHTML: { __html: html },
      style: webMonographStyle,
    } as any);
  }

  return <Text style={styles.monographText}>{toPlainText(html)}</Text>;
}

function visibleSectionsFor(detail: DrugDetail) {
  return detail.sections.filter((section) =>
    section.subSections.some((subSection) => subSection.monograph.trim().length > 0),
  );
}

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/[-_]/g, ' ');
}

function selectedLabel(
  drugId: number | null,
  nameResults: DrugSearchResult[],
  classRows: Array<{ drugId: number; title: string }>,
) {
  if (!drugId) return null;
  return nameResults.find((drug) => drug.drugId === drugId)?.title ??
    classRows.find((drug) => drug.drugId === drugId)?.title ??
    null;
}

function uniqueDrugCount(drugClass: DrugClass) {
  return new Set(drugClass.drugs.map((drug) => drug.drugId)).size;
}

function toPlainText(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const webMonographStyle = {
  color: '#444050',
  fontFamily: 'Arial, sans-serif',
  fontSize: 13,
  lineHeight: '20px',
  overflowWrap: 'anywhere',
} as const;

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
    fontWeight: '900',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadgeText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '600',
  },
  compactRunButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    gap: 8,
    ...DesignPreviewTheme.shadows.quiet,
  },
  compactRunButtonText: {
    color: DesignPreviewTheme.colors.green,
    fontSize: 14,
    fontWeight: '800',
  },
  errorBox: {
    alignItems: 'center',
    backgroundColor: Theme.colors.errorLight,
    borderColor: Theme.colors.error,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  errorText: {
    color: Theme.colors.errorDark,
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  workspace: {
    gap: 14,
  },
  browserPanel: {
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    flexGrow: 1,
    gap: 12,
    minWidth: 260,
    padding: 24,
    width: '100%',
    ...DesignPreviewTheme.shadows.quiet,
  },
  detailPane: {
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    flexBasis: 0,
    flexGrow: 2,
    minHeight: 560,
    minWidth: 260,
    overflow: 'hidden',
    width: '100%',
    ...DesignPreviewTheme.shadows.quiet,
  },
  searchContainer: {
    paddingBottom: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: DesignPreviewTheme.colors.charcoal,
    outlineStyle: 'none' as any,
  },
  clearSearch: {
    padding: 8,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: DesignPreviewTheme.colors.borderSoft,
    marginBottom: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: DesignPreviewTheme.colors.green,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: DesignPreviewTheme.colors.graphite,
  },
  tabTextActive: {
    color: DesignPreviewTheme.colors.green,
  },
  browserHeader: {
    alignItems: 'center',
    borderBottomColor: DesignPreviewTheme.colors.borderSoft,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },
  browserTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontSize: 14,
    fontWeight: '900',
  },
  browserMeta: {
    color: Theme.colors.text.muted,
    fontSize: 12,
    marginTop: 2,
  },
  smallButton: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  smallButtonText: {
    color: DesignPreviewTheme.colors.green,
    fontSize: 12,
    fontWeight: '800',
  },
  resultsPane: {
    maxHeight: 720,
  },
  resultsContent: {
    gap: 0,
    paddingBottom: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: DesignPreviewTheme.colors.borderSoft,
  },
  itemActive: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
  },
  itemIcon: {
    width: 32,
    alignItems: 'center',
  },
  itemBody: {
    flex: 1,
    marginLeft: 8,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: DesignPreviewTheme.colors.charcoal,
  },
  itemTitleActive: {
    color: DesignPreviewTheme.colors.green,
  },
  itemMeta: {
    fontSize: 12,
    color: Theme.colors.text.muted,
    marginTop: 2,
  },
  rowPressed: {
    backgroundColor: DesignPreviewTheme.colors.mist,
  },
  detailContent: {
    gap: 14,
    padding: 20,
  },
  loadingDetail: {
    alignItems: 'center',
    gap: 10,
    minHeight: 240,
    justifyContent: 'center',
  },
  detailHeader: {
    borderBottomColor: DesignPreviewTheme.colors.borderSoft,
    borderBottomWidth: 1,
    gap: 4,
    paddingBottom: 16,
  },
  detailTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontSize: 22,
    fontWeight: '900',
  },
  detailMeta: {
    color: Theme.colors.text.muted,
    fontSize: 12,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: DesignPreviewTheme.colors.azureSoft,
    borderColor: DesignPreviewTheme.colors.azure,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  tagText: {
    color: DesignPreviewTheme.colors.azure,
    fontSize: 11,
    fontWeight: '800',
  },
  outlinePanel: {
    gap: 9,
  },
  outlineTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontSize: 16,
    fontWeight: '900',
  },
  outlineMeta: {
    color: Theme.colors.text.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: -5,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionAccordionHeaderWrap: {
    overflow: 'hidden',
    borderRadius: 8,
  },
  blackBoxHeaderWrap: {
    borderRadius: 8,
  },
  sectionAccordionHeader: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  blackBoxHeader: {
    backgroundColor: Theme.colors.error,
    borderRadius: 8,
  },
  sectionNumber: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 10,
    color: Theme.colors.surface,
    fontSize: 10,
    fontWeight: '900',
    height: 20,
    lineHeight: 20,
    textAlign: 'center',
    width: 20,
  },
  sectionTitle: {
    color: Theme.colors.surface,
    flex: 1,
    fontSize: 15,
    fontWeight: '900',
  },
  warningMark: {
    color: Theme.colors.surface,
    fontSize: 17,
    fontWeight: '900',
  },
  subSectionList: {
    gap: 8,
  },
  subSectionBlock: {
    backgroundColor: DesignPreviewTheme.colors.mist,
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  subSectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  subSectionTitle: {
    color: DesignPreviewTheme.colors.green,
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  monographText: {
    color: DesignPreviewTheme.colors.charcoal,
    fontSize: 14,
    lineHeight: 22,
  },
  emptyDetail: {
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
    minHeight: 360,
    padding: 24,
  },
  emptyTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  emptyText: {
    color: Theme.colors.text.muted,
    fontSize: 13,
    lineHeight: 19,
    padding: 8,
    textAlign: 'center',
  },
});
