/**
 * HomeView.tsx
 * Single Responsibility: renders the dashboard home screen only.
 * Dependency Inversion: uses useDashboardStats hook — not direct API calls.
 */
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useDashboardStats } from '@/shared/hooks/useDashboardStats';
import { StatsCard } from './StatsCard';
import { Theme } from '@/shared/theme';

interface HomeViewProps {
  onStartEvaluation: () => void;
}

export function HomeView({ onStartEvaluation }: HomeViewProps) {
  const { drugSummary, guidelinesCount, loading } = useDashboardStats();

  return (
    <View style={styles.container}>
      {/* Welcome Header */}
      <View style={styles.welcomeBox}>
        <View style={styles.welcomeTextBlock}>
          <Text style={styles.welcomeTitle}>ClinicalRx</Text>
          <Text style={styles.welcomeSub}>Evidence-based antimicrobial decision support</Text>
        </View>
        <View style={styles.badge}>
          <View style={styles.badgeDot} />
          <Text style={styles.badgeText}>System Ready</Text>
        </View>
      </View>

      {/* Stats Row */}
      {loading ? (
        <ActivityIndicator color={Theme.colors.primary} />
      ) : (
        <View style={styles.statsRow}>
          <StatsCard
            icon="package"
            label="Drug Monographs"
            value={drugSummary?.monographCount ?? '—'}
            sub={drugSummary?.dataset}
            gradientColors={Theme.colors.primaryGradient}
          />
          <StatsCard
            icon="book-open"
            label="Active Guidelines"
            value={guidelinesCount ?? '—'}
            sub="Evidence-based"
            gradientColors={[Theme.colors.success, Theme.colors.successDark]}
          />
          <StatsCard
            icon="shield"
            label="Drug Classes"
            value={drugSummary?.classCount ?? '—'}
            sub="Antimicrobials"
            gradientColors={Theme.colors.primaryGradientSoft}
          />
        </View>
      )}

      {/* Main CTA */}
      <Pressable
        onPress={onStartEvaluation}
        style={({ pressed }) => [styles.ctaButton, pressed && styles.ctaButtonPressed]}
      >
        <View style={styles.ctaIcon}>
          <Feather name="zap" size={22} color={Theme.colors.primary} />
        </View>
        <View style={styles.ctaText}>
          <Text style={styles.ctaTitle}>Start Evaluation</Text>
          <Text style={styles.ctaSub}>Select diagnosis → enter patient data → get recommendations</Text>
        </View>
        <Feather name="arrow-right" size={20} color={Theme.colors.primary} />
      </Pressable>

      {/* Quick Tips */}
      <View style={styles.tipsBox}>
        <Text style={styles.tipsTitle}>💡 Quick Tips</Text>
        <Text style={styles.tipItem}>• Enter patient age & weight for accurate dose calculation</Text>
        <Text style={styles.tipItem}>• Toggle renal/hepatic impairment to get adjusted doses</Text>
        <Text style={styles.tipItem}>• Switch guidelines after results to compare protocols</Text>
        <Text style={styles.tipItem}>• Tap any therapy card to expand full details</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 20 },
  welcomeBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Theme.colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: Theme.colors.border },
  welcomeTextBlock: { flex: 1 },
  welcomeTitle: { fontSize: 26, fontWeight: '800', color: Theme.colors.text.main },
  welcomeSub: { fontSize: 14, color: Theme.colors.text.muted, marginTop: 4 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.colors.successLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: Theme.colors.successLight },
  badgeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Theme.colors.success },
  badgeText: { fontSize: 12, fontWeight: '700', color: Theme.colors.successDark },
  statsRow: { flexDirection: 'row', gap: 12 },
  ctaButton: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: Theme.colors.surface, borderRadius: 16, padding: 20, borderWidth: 2, borderColor: Theme.colors.primaryLight, shadowColor: Theme.colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 },
  ctaButtonPressed: { backgroundColor: Theme.colors.primaryLight },
  ctaIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: Theme.colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  ctaText: { flex: 1 },
  ctaTitle: { fontSize: 18, fontWeight: '800', color: Theme.colors.text.main },
  ctaSub: { fontSize: 13, color: Theme.colors.text.muted, marginTop: 4 },
  tipsBox: { backgroundColor: Theme.colors.warningLight, borderRadius: 12, padding: 16, gap: 8, borderWidth: 1, borderColor: Theme.colors.warning },
  tipsTitle: { fontSize: 14, fontWeight: '700', color: Theme.colors.warningDark },
  tipItem: { fontSize: 13, color: Theme.colors.warningDark },
});
