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
  treatmentIntent?: string;
  surgicalPopulation?: 'adultPediatric' | 'neonate' | null;
  hasRenalImpairment?: boolean;
  age?: string;
  ageUnit?: string;
  weight?: string;
  gender?: string;
  scrollable?: boolean;
}

function isMeaningfulClinicalScore(score: ClinicalScore) {
  return !(score.name.toLowerCase() === 'crcl' && score.riskLevel.toLowerCase() === 'unknown');
}

export function EvaluationResultView({
  result,
  onSwitchGuideline,
  switchingGuideline,
  onRunAgain,
  treatmentIntent,
  surgicalPopulation,
  hasRenalImpairment,
  age,
  ageUnit,
  weight,
  gender,
  scrollable = true,
}: EvaluationResultViewProps) {
  const otherGuidelines = result.availableGuidelines?.filter((g) => !g.isCurrentlySelected) ?? [];
  const visibleClinicalScores = result.clinicalScores.filter(isMeaningfulClinicalScore);

  const Container = scrollable ? ScrollView : View;
  const containerProps = scrollable
    ? { showsVerticalScrollIndicator: false, contentContainerStyle: styles.container }
    : { style: styles.container };

  return (
    <Container {...containerProps}>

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
            const isSurgical = treatmentIntent === 'surgicalProphylaxis';
            const SURGICAL_PROPHYLAXIS_FOOTER_NOTE =
              'IF patient already receiving antimicrobial\nAND current antimicrobial is appropriate for planned surgical prophylaxis\nTHEN give extra pre-op dose within 60 min before incision';
            const SURGICAL_PROPHYLAXIS_RENAL_REDOSING_NOTE =
              '*IF patient has renal insufficiency/failure\nTHEN redosing may not be warranted or should be reassessed';

            return (
              <TherapyCard
                key={i}
                therapyLine={first.therapyLine}
                therapyLineOrder={first.therapyLineOrder}
                therapyLineRationale={first.therapyLineRationale}
                sourceGuidelineTitle={first.sourceGuideline.title}
                sourceGuidelineSectionTitle={first.sourceGuideline.sectionTitle}
                sourceFooterNote={isSurgical ? SURGICAL_PROPHYLAXIS_FOOTER_NOTE : undefined}
                redosingIntervalOverride={isSurgical && hasRenalImpairment ? SURGICAL_PROPHYLAXIS_RENAL_REDOSING_NOTE : undefined}
                doseAudience={isSurgical ? surgicalPopulation : null}
                patientContext={
                  isSurgical && age && ageUnit && weight && gender
                    ? {
                        age,
                        ageUnit: ageUnit as any,
                        weight,
                        gender: gender as any,
                        surgicalPopulation: surgicalPopulation as any,
                      }
                    : undefined
                }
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
    </Container>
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
