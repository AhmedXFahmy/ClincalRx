import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, ScrollView, ActivityIndicator } from 'react-native';
import { Link } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { apiClient } from '@/shared/api/client';
import type { TestSuiteResult } from '@/shared/api/types';
import { AppShell } from '@/shared/components/AppShell';
import { Theme } from '@/shared/theme';
import { DesignPreviewTheme } from '@/shared/designPreviewTheme';
import { LinearGradient } from 'expo-linear-gradient';

export default function TestingScreen() {
  const [result, setResult] = useState<TestSuiteResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  async function runSuite() {
    try {
      setIsRunning(true);
      setMessage(null);
      setResult(await apiClient.runTestSuite());
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to run test suite');
    } finally {
      setIsRunning(false);
    }
  }

  const passRate = result ? Math.round((result.passed / result.total) * 100) : 0;
  const isPerfect = passRate === 100;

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
                  <Feather name="shield" size={20} color={Theme.colors.surface} />
                  <Text style={styles.heroTitle}>Validation</Text>
                </View>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusBadgeText}>Smoke Tests</Text>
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

      <View style={styles.contentColumn}>
        {/* Run Test Card */}
        <View style={styles.evalCard}>
          <View style={styles.cardHeaderSmall}>
            <Feather name="shield" size={16} color={DesignPreviewTheme.colors.green} />
            <Text style={styles.cardHeaderTitle}>Testing Dashboard</Text>
          </View>
          <View style={styles.evalDivider} />
          <View style={styles.cardBody}>
            <Text style={styles.bodyText}>
              Run automated smoke tests before activating clinical rules to ensure system reliability.
            </Text>
            <Pressable 
              onPress={runSuite} 
              disabled={isRunning}
              style={({ pressed }) => [styles.buttonCompact, pressed && styles.buttonPressed, isRunning && styles.buttonDisabled]}
            >
              {isRunning ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Feather name="play-circle" size={16} color="#ffffff" />
              )}
              <Text style={styles.buttonTextSmall}>
                {isRunning ? "Running Suite..." : "Run Test Suite"}
              </Text>
            </Pressable>
          </View>
        </View>

        {message && (
          <View style={styles.errorBox}>
            <Feather name="alert-triangle" size={14} color={Theme.colors.error} />
            <Text style={styles.errorText}>{message}</Text>
          </View>
        )}

        {/* Results Panel */}
        {result && (
          <View style={styles.evalCard}>
            <View style={styles.summaryHeader}>
              <View style={styles.headerLeft}>
                <View style={[styles.successBadge, isPerfect ? styles.successBadgePerfect : styles.successBadgeWarning]}>
                  <Feather name={isPerfect ? "check" : "alert-circle"} size={14} color={Theme.colors.surface} />
                </View>
                <View>
                  <Text style={styles.summaryTitle}>Suite Results</Text>
                  <Text style={styles.summaryMeta}>Passed {result.passed} / {result.total} scenarios</Text>
                </View>
              </View>
              <View style={[styles.rateBadge, isPerfect ? styles.rateBadgePerfect : styles.rateBadgeWarning]}>
                <Text style={[styles.rateBadgeText, isPerfect ? styles.rateBadgeTextPerfect : styles.rateBadgeTextWarning]}>
                  {passRate}% PASS RATE
                </Text>
              </View>
            </View>

            <View style={styles.evalDivider} />

            {/* Pass Rate Progress Bar */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Pass Rate</Text>
                <Text style={[styles.progressPct, isPerfect ? styles.progressPctGreen : styles.progressPctOrange]}>
                  {passRate}%
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${passRate}%` as any,
                      backgroundColor: isPerfect ? Theme.colors.success : Theme.colors.warning,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.evalDivider} />

            <ScrollView style={styles.resultsList}>
              {result.results.map((item, index) => (
                <View key={`${item.name}-${index}`} style={styles.itemRow}>
                  <View style={styles.itemHeader}>
                    <View style={[styles.miniStatus, item.passed ? styles.miniStatusPass : styles.miniStatusFail]}>
                      <Feather name={item.passed ? "check" : "x"} size={10} color={item.passed ? Theme.colors.success : Theme.colors.error} />
                    </View>
                    <Text style={styles.itemTitle}>{item.name}</Text>
                    <Text style={[styles.itemStatusText, item.passed ? styles.passText : styles.failText]}>
                      {item.passed ? 'PASS' : 'FAIL'}
                    </Text>
                  </View>
                  {item.message && (
                    <View style={styles.itemMessageContainer}>
                      <Text style={styles.itemMessage}>{item.message}</Text>
                    </View>
                  )}
                  {index < result.results.length - 1 && <View style={styles.itemDivider} />}
                </View>
              ))}
            </ScrollView>
          </View>
        )}
        </View>
        </View>
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  contentColumn: {
    gap: 24,
    width: '100%',
  },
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
  evalCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    ...DesignPreviewTheme.shadows.quiet,
    overflow: 'hidden',
  },
  cardHeaderSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 16,
  },
  cardHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DesignPreviewTheme.colors.charcoal,
  },
  evalDivider: {
    height: 1,
    backgroundColor: DesignPreviewTheme.colors.borderSoft,
  },
  cardBody: {
    padding: 20,
    gap: 16,
  },
  bodyText: {
    fontSize: 14,
    color: DesignPreviewTheme.colors.graphite,
    lineHeight: 20,
  },
  buttonCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DesignPreviewTheme.colors.green,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 24,
  },
  buttonPressed: {
    backgroundColor: DesignPreviewTheme.colors.greenDark,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonTextSmall: {
    color: Theme.colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.errorLight,
    borderRadius: 8,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: Theme.colors.error,
  },
  errorText: {
    color: Theme.colors.error,
    fontWeight: '500',
    fontSize: 14,
    flex: 1,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  successBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successBadgePerfect: {
    backgroundColor: Theme.colors.success,
  },
  successBadgeWarning: {
    backgroundColor: Theme.colors.warning,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DesignPreviewTheme.colors.charcoal,
  },
  summaryMeta: {
    fontSize: 12,
    color: Theme.colors.text.muted,
    marginTop: 2,
  },
  rateBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  rateBadgePerfect: {
    backgroundColor: Theme.colors.successLight,
  },
  rateBadgeWarning: {
    backgroundColor: Theme.colors.warningLight,
  },
  rateBadgeText: {
    fontWeight: '700',
    fontSize: 11,
  },
  rateBadgeTextPerfect: {
    color: Theme.colors.success,
  },
  rateBadgeTextWarning: {
    color: Theme.colors.warningDark,
  },
  resultsList: {
    maxHeight: 500,
  },
  itemRow: {
    paddingHorizontal: 20,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
  },
  miniStatus: {
    width: 18,
    height: 18,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniStatusPass: {
    backgroundColor: Theme.colors.successLight,
  },
  miniStatusFail: {
    backgroundColor: Theme.colors.errorLight,
  },
  itemTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontWeight: '600',
    fontSize: 14,
    flex: 1,
  },
  itemStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  passText: {
    color: Theme.colors.success,
  },
  failText: {
    color: Theme.colors.error,
  },
  itemDivider: {
    height: 1,
    backgroundColor: DesignPreviewTheme.colors.borderSoft,
  },
  itemMessageContainer: {
    marginBottom: 14,
    backgroundColor: DesignPreviewTheme.colors.mist,
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: DesignPreviewTheme.colors.green,
  },
  itemMessage: {
    color: Theme.colors.text.muted,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'monospace',
  },
  progressSection: {
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  progressPct: {
    fontSize: 14,
    fontWeight: '800',
  },
  progressPctGreen: {
    color: Theme.colors.success,
  },
  progressPctOrange: {
    color: Theme.colors.warningDark,
  },
  progressTrack: {
    height: 6,
    backgroundColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
});
