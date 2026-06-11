/**
 * EvaluationResultView.tsx
 * Single Responsibility: displays evaluation results only.
 * Interface Segregation: receives EvaluationResult, not the full component state.
 * Open/Closed: new score types or alert types handled by child components (TherapyCard, SafetyAlert).
 */
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { ClinicalScore, EvaluationResult } from '@/shared/api/types';
import { TherapyCard } from '@/shared/components/ui/TherapyCard';
import { GuidelineSelector } from '@/shared/components/ui/GuidelineSelector';
import { SafetyAlert } from '@/shared/components/ui/SafetyAlert';

interface EvaluationResultViewProps {
  result: EvaluationResult;
  onSwitchGuideline: (id: string) => void;
  switchingGuideline?: boolean;
  onRunAgain?: () => void;
}

function isMeaningfulClinicalScore(score: ClinicalScore) {
  return !(score.name.toLowerCase() === 'crcl' && score.riskLevel.toLowerCase() === 'unknown');
}

export function EvaluationResultView({
  result,
  onSwitchGuideline,
  switchingGuideline,
  onRunAgain,
}: EvaluationResultViewProps) {
  const otherGuidelines = result.availableGuidelines?.filter((g) => !g.isCurrentlySelected) ?? [];
  const visibleClinicalScores = result.clinicalScores.filter(isMeaningfulClinicalScore);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>

      {/* Result Header */}
      <View style={styles.resultHeader}>
        <View style={styles.resultHeaderLeft}>
          <Text style={styles.resultTitle}>{result.diseaseName}</Text>
          <Text style={styles.resultSub}>Evaluation ID: {result.evaluationId.slice(0, 8)}</Text>
        </View>
        {onRunAgain && (
          <Pressable onPress={onRunAgain} style={styles.rerunBtn}>
            <Feather name="refresh-cw" size={14} color="#2563EB" />
            <Text style={styles.rerunBtnText}>New Eval</Text>
          </Pressable>
        )}
      </View>

      {/* Guideline Selector */}
      <View style={styles.guidelineRow}>
        <GuidelineSelector
          currentTitle={switchingGuideline ? 'Switching…' : result.guidelineName}
          options={otherGuidelines.map((g) => ({ id: g.id, title: g.title, organization: g.organization }))}
          onSelect={onSwitchGuideline}
          loading={switchingGuideline}
        />
        {switchingGuideline && <ActivityIndicator size="small" color="#2563EB" />}
      </View>

      {/* Clinical Scores */}
      {visibleClinicalScores.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Clinical Scores</Text>
          <View style={styles.scoresRow}>
            {visibleClinicalScores.map((score) => (
              <View key={score.name} style={[styles.scoreCard, getRiskStyle(score.riskLevel)]}>
                <Text style={styles.scoreName}>{score.name}</Text>
                <Text style={styles.scoreValue}>{score.score}</Text>
                <Text style={styles.scoreRisk}>{score.riskLevel}</Text>
                <Text style={styles.scoreInterp}>{score.interpretation}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Safety Alerts */}
      {result.safetyAlerts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Safety Alerts</Text>
          {result.safetyAlerts.map((alert, i) => (
            <SafetyAlert
              key={i}
              type={getSafetyAlertType(alert.severity)}
              message={alert.message}
            />
          ))}
        </View>
      )}

      {/* Recommendations */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          Therapy Recommendations ({result.recommendations.length})
        </Text>
        <View style={styles.cardsList}>
          {Object.values(
            result.recommendations.reduce((acc, rec) => {
              const key = rec.therapyLineOrder;
              if (!acc[key]) acc[key] = [];
              acc[key].push(rec);
              return acc;
            }, {} as Record<number, any[]>)
          ).map((group: any[], i: number) => {
            const first = group[0];
            return (
              <TherapyCard
                key={i}
                therapyLine={first.therapyLine}
                therapyLineOrder={first.therapyLineOrder}
                therapyLineRationale={first.therapyLineRationale}
                sourceGuidelineTitle={first.sourceGuideline.title}
                sourceGuidelineSectionTitle={first.sourceGuideline.sectionTitle}
                drugs={group}
              />
            );
          })}
        </View>
      </View>

      {/* Fallback warnings */}
      {result.fallbackWarnings?.length > 0 && (
        <View style={styles.section}>
          {result.fallbackWarnings.map((w, i) => (
            <SafetyAlert key={i} type="info" message={w} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function getRiskStyle(riskLevel: string) {
  const level = riskLevel.toLowerCase();
  if (level.includes('high') || level.includes('severe')) return { borderColor: '#FCA5A5', backgroundColor: '#FEF2F2' };
  if (level.includes('moderate') || level.includes('medium')) return { borderColor: '#FCD34D', backgroundColor: '#FEF3C7' };
  return { borderColor: '#BBF7D0', backgroundColor: '#F0FDF4' };
}

function getSafetyAlertType(severity: string): 'renal' | 'hepatic' | 'allergy' | 'info' {
  const s = severity.toLowerCase();
  if (s.includes('renal')) return 'renal';
  if (s.includes('hepatic')) return 'hepatic';
  if (s.includes('allerg')) return 'allergy';
  return 'info';
}

const styles = StyleSheet.create({
  container: { gap: 20, paddingBottom: 40 },
  resultHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  resultHeaderLeft: { flex: 1 },
  resultTitle: { fontSize: 22, fontWeight: '800', color: '#101828' },
  resultSub: { fontSize: 12, color: '#98A2B3', marginTop: 4 },
  rerunBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1.5, borderColor: '#BFDBFE', backgroundColor: '#EFF6FF' },
  rerunBtnText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  guidelineRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  section: { gap: 10 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#344054', letterSpacing: 0.3 },
  scoresRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  scoreCard: { flex: 1, minWidth: 120, borderRadius: 12, borderWidth: 1, padding: 14, gap: 4, alignItems: 'center' },
  scoreName: { fontSize: 12, fontWeight: '700', color: '#344054' },
  scoreValue: { fontSize: 28, fontWeight: '800', color: '#101828' },
  scoreRisk: { fontSize: 12, fontWeight: '700', color: '#667085' },
  scoreInterp: { fontSize: 11, color: '#98A2B3', textAlign: 'center' },
  cardsList: { gap: 12 },
});
