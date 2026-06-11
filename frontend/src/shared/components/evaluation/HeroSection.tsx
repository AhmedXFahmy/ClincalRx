/**
 * HeroSection.tsx
 *
 * SRP: Renders the gradient hero header with app title, status badge, and evaluate button.
 * ISP: Takes only the props it needs — not the full form or result objects.
 */

import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import { StyleSheet } from 'react-native';
import { Theme } from '@/shared/theme';

const PT = {
  colors: {
    charcoal: '#0E0F12',
    green: '#10A37F',
    greenSoft: '#E8F7F2',
  },
  gradients: {
    header: ['#0E0F12', '#10A37F'] as [string, string],
  },
  shadows: {
    button: {
      shadowColor: '#10A37F',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 3,
    },
  },
};

type HeroSectionProps = {
  statusLabel: string;
  hasResult: boolean;
  canRun: boolean;
  loading: boolean;
  onEvaluate: () => void;
};

/**
 * Top hero panel with gradient background, app title, status indicator,
 * and the main Evaluate / Restart button.
 */
export function HeroSection({
  statusLabel,
  hasResult,
  canRun,
  loading,
  onEvaluate,
}: HeroSectionProps) {
  return (
    <LinearGradient
      colors={PT.gradients.header}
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
            <Feather
              name={hasResult ? 'shield' : 'unlock'}
              size={14}
              color={Theme.colors.surface}
            />
            <Text style={s.statusBadgeText}>{statusLabel}</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onEvaluate}
          disabled={!canRun || loading}
          style={({ pressed }) => [
            s.compactRunButton,
            (!canRun || loading) && s.pillButtonDisabled,
            pressed && s.pillButtonPressed,
            hasResult && s.compactRunButtonSuccess,
          ]}
        >
          {loading ? (
            <ActivityIndicator color={PT.colors.green} size="small" />
          ) : (
            <Feather
              name={hasResult ? 'refresh-cw' : 'play'}
              size={16}
              color={hasResult ? Theme.colors.surface : PT.colors.green}
            />
          )}
          <Text style={[s.compactRunButtonText, hasResult && { color: Theme.colors.surface }]}>
            {hasResult ? 'Restart' : 'Evaluate'}
          </Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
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
    ...PT.shadows.button,
  },
  compactRunButtonSuccess: {
    backgroundColor: PT.colors.green,
  },
  compactRunButtonText: {
    color: PT.colors.green,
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
});
