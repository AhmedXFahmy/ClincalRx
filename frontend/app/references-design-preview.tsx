import { useState, useMemo } from 'react';
import { StyleSheet, Text, TextInput, View, Pressable, Linking } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { AppShell } from '@/shared/components/AppShell';
import { referenceSources, type ReferenceSource } from '@/shared/data/referenceSources';
import { Theme } from '@/shared/theme';

export default function ReferencesScreen() {
  const [query, setQuery] = useState('');

  const filteredReferences = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return referenceSources;

    return referenceSources.filter((reference) => {
      const searchable = [
        reference.title,
        reference.organization,
        reference.country,
        reference.clinicalCategory,
        reference.referenceType,
        reference.sourceYear.toString(),
      ].join(' ').toLowerCase();

      return normalized.split(/\s+/).every((word) => searchable.includes(word));
    });
  }, [query]);

  return (
    <AppShell>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Medical References</Text>
          <Text style={styles.subtitle}>
            Approved medical guidelines and clinical protocols configured in the system
          </Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBox}>
          <Feather name="search" size={18} color={Theme.colors.text.secondary} style={styles.searchIcon} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
            placeholder="Search by title, organization, category..."
            placeholderTextColor={Theme.colors.text.muted}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} style={styles.clearButton}>
              <Feather name="x" size={16} color={Theme.colors.text.secondary} />
            </Pressable>
          )}
        </View>

        {/* References List */}
        <View style={styles.list}>
          {filteredReferences.map((ref) => (
            <ReferenceCard key={ref.id} reference={ref} />
          ))}

          {filteredReferences.length === 0 && (
            <View style={styles.emptyState}>
              <Feather name="search" size={32} color={Theme.colors.text.light} />
              <Text style={styles.emptyText}>No references match the current search query.</Text>
            </View>
          )}
        </View>
      </View>
    </AppShell>
  );
}

function ReferenceCard({ reference }: { reference: ReferenceSource }) {
  const statusColor = reference.status === 'Active'
    ? { bg: Theme.colors.successLight, text: Theme.colors.success }
    : reference.status === 'Needs review'
      ? { bg: Theme.colors.warningLight, text: Theme.colors.warning }
      : { bg: Theme.colors.borderLight, text: Theme.colors.text.muted };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          <Feather name="file-text" size={20} color={Theme.colors.forest} />
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.cardTitle}>{reference.title}</Text>
          <Text style={styles.cardOrg}>
            {reference.organization} · {reference.country}
          </Text>
        </View>
      </View>

      {/* Badges */}
      <View style={styles.badgeRow}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>{reference.clinicalCategory}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}>
          <Text style={[styles.statusBadgeText, { color: statusColor.text }]}>
            {reference.status}
          </Text>
        </View>
        <View style={styles.yearBadge}>
          <Text style={styles.yearBadgeText}>{reference.sourceYear}</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        {reference.pdfUrl ? (
          <Pressable
            onPress={() => Linking.openURL(reference.pdfUrl)}
            style={({ pressed }) => [styles.actionButton, styles.pdfButton, pressed && styles.pressed]}
          >
            <Feather name="download-cloud" size={14} color={Theme.colors.brandRed} style={styles.buttonIcon} />
            <Text style={styles.pdfButtonText}>Download PDF</Text>
          </Pressable>
        ) : null}

        {reference.sourceUrl ? (
          <Pressable
            onPress={() => Linking.openURL(reference.sourceUrl)}
            style={({ pressed }) => [styles.actionButton, styles.webButton, pressed && styles.pressed]}
          >
            <Feather name="globe" size={14} color={Theme.colors.text.secondary} style={styles.buttonIcon} />
            <Text style={styles.webButtonText}>Official Source</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
    gap: 24,
  },
  header: {
    gap: 6,
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: Theme.colors.text.main,
    fontFamily: Theme.fonts.heading,
  },
  subtitle: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    fontFamily: Theme.fonts.main,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    paddingHorizontal: 16,
    height: 48,
    ...Theme.shadows.soft,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Theme.colors.text.main,
    fontFamily: Theme.fonts.main,
    outlineStyle: 'none' as any,
  },
  clearButton: {
    padding: 4,
  },
  list: {
    gap: 16,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderColor: Theme.colors.border,
    borderWidth: 1,
    borderRadius: Theme.radius.lg,
    padding: 16,
    gap: 14,
    ...Theme.shadows.soft,
  },
  cardHeader: {
    flexDirection: 'row',
    gap: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.forestSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text.main,
    fontFamily: Theme.fonts.heading,
  },
  cardOrg: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: Theme.fonts.main,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryBadge: {
    backgroundColor: Theme.colors.forestSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.forest,
    fontFamily: Theme.fonts.main,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: Theme.fonts.main,
  },
  yearBadge: {
    backgroundColor: Theme.colors.borderLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  yearBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.text.secondary,
    fontFamily: Theme.fonts.main,
  },
  actionsRow: {
    flexDirection: 'row',
    borderTopColor: Theme.colors.borderLight,
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
  },
  buttonIcon: {
    marginRight: 2,
  },
  pdfButton: {
    backgroundColor: Theme.colors.brandRedSoft,
    borderColor: 'transparent',
  },
  pdfButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.brandRed,
    fontFamily: Theme.fonts.main,
  },
  webButton: {
    backgroundColor: Theme.colors.surfaceWarm,
    borderColor: Theme.colors.border,
  },
  webButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.text.secondary,
    fontFamily: Theme.fonts.main,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    fontFamily: Theme.fonts.main,
  },
  pressed: {
    opacity: 0.8,
  },
});
