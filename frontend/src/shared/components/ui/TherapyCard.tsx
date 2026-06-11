/**
 * TherapyCard.tsx
 * Supports single or combination therapies (multiple drugs in one card).
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { SafetyAlert } from './SafetyAlert';
import { Theme } from '@/shared/theme';
import {
  calculateMgPerKgDose,
  getSurgicalAgeGroup,
  getWeightForDose,
  type SurgicalDosePatientContext,
} from '@/shared/clinical/surgicalDoseDisplay';

export interface TherapyDrugData {
  drugName: string;
  dose: string;
  frequency: string;
  duration?: string;
  route?: string;
  originalDose?: string;
  doseAdjustmentReason?: string;
  hepaticAdjustmentReason?: string;
  doseProfiles?: TherapyDoseProfileData[];
  crossReactivityAlerts?: string[];
}

export interface TherapyDoseProfileData {
  antimicrobialName: string;
  adultDose: string;
  pediatricDose: string;
  redosingInterval: string;
  preoperativeDoseTime: string;
  postoperativeRegimen: string;
  sourceTable?: string;
}

export interface TherapyCardProps {
  therapyLine: string;
  therapyLineOrder: number;
  therapyLineRationale?: string;
  sourceGuidelineTitle: string;
  sourceGuidelineSectionTitle?: string;
  sourceFooterNote?: string;
  redosingIntervalOverride?: string;
  doseAudience?: 'adultPediatric' | 'neonate' | null;
  patientContext?: SurgicalDosePatientContext;
  drugs: TherapyDrugData[];
}

const LINE_CONFIG: Record<number, { color: string; bg: string; label: string }> = {
  1: { color: Theme.colors.success, bg: Theme.colors.successLight, label: '1st Line' },
  2: { color: Theme.colors.warning, bg: Theme.colors.warningLight, label: '2nd Line' },
};

function getLineConfig(order: number, line: string) {
  const normalizedLine = line.toLowerCase();
  if (normalizedLine.includes('recommended')) {
    return { color: Theme.colors.success, bg: Theme.colors.successLight, label: 'Recommended' };
  }
  if (normalizedLine.includes('alternative')) {
    return { color: Theme.colors.primary, bg: Theme.colors.primaryLight, label: 'Alternative' };
  }
  if (LINE_CONFIG[order]) return LINE_CONFIG[order];
  return { color: Theme.colors.text.muted, bg: Theme.colors.background, label: line };
}

function getRegimenKind(drugs: TherapyDrugData[]) {
  if (drugs.length > 1) return 'Combination Therapy';

  const regimen = drugs[0]?.drugName ?? '';
  if (/\bOR\b/i.test(regimen)) return 'Regimen Options';
  if (regimen.includes('+')) return 'Combination Regimen';
  return 'Single Agent';
}

function isStructuredRegimen(drugs: TherapyDrugData[]) {
  const only = drugs[0];
  if (!only) return false;
  return drugs.length === 1 && (
    only.dose === 'See regimen' || 
    only.dose.includes('adult') || 
    /\bOR\b/.test(only.drugName)
  );
}

function parseRegimenOptions(regimen: string) {
  return regimen
    .split(/\s+OR\s+/i)
    .map((option) => option.trim())
    .filter(Boolean)
    .map((option) => option.split(/\s+\+\s+/).map((part) => part.trim()).filter(Boolean));
}

function extractEdaDosingTable(rationale?: string) {
  if (!rationale) return { mainRationale: '', edaProfile: '' };
  const marker = "Dose profile from EDA table:";
  const idx = rationale.indexOf(marker);
  if (idx === -1) return { mainRationale: rationale, edaProfile: '' };
  
  return {
    mainRationale: rationale.substring(0, idx).trim(),
    edaProfile: rationale.substring(idx).trim()
  };
}

function parseEdaProfile(text: string) {
  const cleanText = text.replace('Dose profile from EDA table: Recommended Doses and Re-Dosing Intervals for Commonly Used Antimicrobials for Surgical Prophylaxis.', '').trim();
  
  const profiles = [];
  let currentProfile: any = null;

  for (const line of cleanText.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('- ')) {
      if (currentProfile) {
        if (trimmed.startsWith('- Adult Dose:')) currentProfile.adultDose = trimmed.replace('- Adult Dose:', '').trim();
        else if (trimmed.startsWith('- Pediatric Dose:')) currentProfile.pediatricDose = trimmed.replace('- Pediatric Dose:', '').trim();
        else if (trimmed.startsWith('- Re-dosing Interval')) currentProfile.redosingInterval = trimmed.split(':')[1]?.trim() || '-';
        else if (trimmed.startsWith('- Preoperative dose time:')) currentProfile.preopDoseTime = trimmed.replace('- Preoperative dose time:', '').trim();
        else if (trimmed.startsWith('- Dosage regimen if continued after surgery:')) currentProfile.postopRegimen = trimmed.replace('- Dosage regimen if continued after surgery:', '').trim();
      }
    } else {
      currentProfile = {
        name: trimmed.replace(':', ''),
        adultDose: '-',
        pediatricDose: '-',
        redosingInterval: '-',
        preopDoseTime: '-',
        postopRegimen: '-',
      };
      profiles.push(currentProfile);
    }
  }

  return profiles;
}

function getDoseProfiles(drugs: TherapyDrugData[]) {
  const seen = new Set<string>();
  const profiles: TherapyDoseProfileData[] = [];

  for (const drug of drugs) {
    for (const profile of drug.doseProfiles ?? []) {
      const key = [
        profile.antimicrobialName,
        profile.adultDose,
        profile.pediatricDose,
        profile.redosingInterval,
        profile.preoperativeDoseTime,
        profile.postoperativeRegimen,
      ].join('|');

      if (!seen.has(key)) {
        seen.add(key);
        profiles.push(profile);
      }
    }
  }

  return profiles;
}

function profileValue(value?: string) {
  return value && value.trim().length > 0 ? value : 'Not listed in the extracted EDA dose table';
}

function isNeonateDoseAudience(doseAudience: TherapyCardProps['doseAudience'], sectionTitle?: string) {
  if (doseAudience === 'neonate') return true;
  const normalizedSection = sectionTitle?.toLowerCase() ?? '';
  return normalizedSection.includes('neonate') || normalizedSection.includes('neonatal');
}

export function TherapyCard({ therapyLine, therapyLineOrder, therapyLineRationale, sourceGuidelineTitle, sourceGuidelineSectionTitle, sourceFooterNote, redosingIntervalOverride, doseAudience, patientContext, drugs }: TherapyCardProps) {
  const [expanded, setExpanded] = useState(false);
  const cfg = getLineConfig(therapyLineOrder, therapyLine);
  const regimenKind = getRegimenKind(drugs);
  const structuredRegimen = isStructuredRegimen(drugs);
  const regimenOptions = structuredRegimen ? parseRegimenOptions(drugs[0].drugName) : [];
  const neonateDoseAudience = isNeonateDoseAudience(doseAudience, sourceGuidelineSectionTitle);
  const surgicalAgeGroup = patientContext ? getSurgicalAgeGroup(patientContext) : 'unknown';
  const weightForDose = patientContext ? getWeightForDose(patientContext) : undefined;

  const { mainRationale, edaProfile } = extractEdaDosingTable(therapyLineRationale);
  const structuredDoseProfiles = getDoseProfiles(drugs);
  const displayDoseProfiles = structuredDoseProfiles.length > 0 ? structuredDoseProfiles : parseEdaProfile(edaProfile).map((profile) => ({
    antimicrobialName: profile.name,
    adultDose: profile.adultDose,
    pediatricDose: profile.pediatricDose,
    redosingInterval: profile.redosingInterval,
    preoperativeDoseTime: profile.preopDoseTime,
    postoperativeRegimen: profile.postopRegimen,
  }));

  if (!drugs || drugs.length === 0) return null;

  return (
    <View style={[styles.card, { borderLeftColor: cfg.color }]}>
      <Pressable onPress={() => setExpanded((v) => !v)} style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.metaRow}>
            <View style={[styles.lineBadge, { backgroundColor: cfg.bg }]}>
              <Text style={[styles.lineBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
            </View>
            {!structuredRegimen ? <Text style={styles.comboText}>{regimenKind}</Text> : null}
          </View>
          
          {structuredRegimen ? (
            <View style={styles.surgicalRegimenBody}>
              {regimenOptions.map((option, optionIndex) => (
                <View key={`${option.join('-')}-${optionIndex}`} style={styles.surgicalOption}>
                  <View style={styles.optionParts}>
                    {option.map((part, partIndex) => (
                      <View key={`${part}-${partIndex}`} style={styles.optionPartRow}>
                        <Text style={styles.optionDrug}>{part}</Text>
                        {partIndex < option.length - 1 ? <Text style={styles.optionPlus}>+</Text> : null}
                      </View>
                    ))}
                  </View>
                  {optionIndex < regimenOptions.length - 1 ? <Text style={styles.orDivider}>OR</Text> : null}
                </View>
              ))}
              {drugs[0].duration && drugs[0].duration !== 'As listed' ? (
                 <Text style={styles.surgicalDuration}>{drugs[0].duration}</Text>
              ) : null}
            </View>
          ) : (
            <View style={styles.drugsTitleContainer}>
               {drugs.map((d, i) => (
                  <View key={i} style={styles.drugTitleRow}>
                     <Text style={styles.drugName}>{d.drugName}</Text>
                     {i < drugs.length - 1 && <Text style={styles.plusSign}> + </Text>}
                  </View>
               ))}
            </View>
          )}
        </View>
        <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={Theme.colors.text.light} />
      </Pressable>

      {expanded && (
        <View style={styles.detailsContainer}>
           {!structuredRegimen ? drugs.map((d, idx) => (
              <View key={idx} style={[styles.drugDetails, idx > 0 && styles.drugDetailsDivider]}>
                 {drugs.length > 1 && <Text style={styles.detailDrugName}>{d.drugName}</Text>}
                 <View style={styles.detailRow}>
                    <DetailItem label="Dose" value={d.dose} highlight />
                    <DetailItem label="Route" value={d.route ?? 'N/A'} />
                    <DetailItem label="Frequency" value={d.frequency} />
                    <DetailItem label="Duration" value={d.duration ?? '—'} />
                 </View>

                 {d.doseAdjustmentReason ? <SafetyAlert type="renal" message={d.doseAdjustmentReason} /> : null}
                 {d.hepaticAdjustmentReason ? <SafetyAlert type="hepatic" message={d.hepaticAdjustmentReason} /> : null}
                 {d.crossReactivityAlerts?.length ? <SafetyAlert type="crossReactivity" message={d.crossReactivityAlerts} /> : null}
              </View>
           )) : null}

           {mainRationale ? (
             <View style={styles.rationale}>
               <Feather name="info" size={14} color={Theme.colors.text.muted} />
               <Text style={styles.rationaleText}>{mainRationale}</Text>
             </View>
           ) : null}

           {displayDoseProfiles.length > 0 ? (
             <View style={styles.edaProfileBox}>
                <View style={styles.edaProfileHeader}>
                   <Feather name="list" size={14} color={Theme.colors.primary} />
                   <Text style={styles.edaProfileTitle}>EDA Surgical Dosing Table</Text>
                </View>
                <View style={styles.edaProfileTableContainer}>
                   {displayDoseProfiles.map((profile, i) => (
                      <View key={i} style={[styles.edaDrugSection, i > 0 && styles.edaDrugSectionDivider]}>
                         <Text style={styles.edaDrugName}>{profile.antimicrobialName}</Text>
                         {surgicalAgeGroup !== 'neonate' && surgicalAgeGroup !== 'infant' && surgicalAgeGroup !== 'pediatric' ? (
                           <View style={styles.edaTableRow}>
                              <Text style={styles.edaTableCellLabel}>Adult Dose</Text>
                              <Text style={styles.edaTableCellValue}>{profileValue(profile.adultDose)}</Text>
                           </View>
                         ) : null}
                         {surgicalAgeGroup !== 'adult' || neonateDoseAudience ? (
                           <View style={styles.edaTableRow}>
                              <Text style={styles.edaTableCellLabel}>Pediatric Dose</Text>
                              <Text style={styles.edaTableCellValue}>{calculateMgPerKgDose(profile.pediatricDose, weightForDose) ?? profileValue(profile.pediatricDose)}</Text>
                           </View>
                         ) : null}
                         <View style={styles.edaTableRow}>
                            <Text style={styles.edaTableCellLabel}>Re-dosing Interval</Text>
                            <Text style={styles.edaTableCellValue}>{redosingIntervalOverride ?? profileValue(profile.redosingInterval)}</Text>
                         </View>
                         <View style={styles.edaTableRow}>
                            <Text style={styles.edaTableCellLabel}>Preoperative Dose</Text>
                            <Text style={styles.edaTableCellValue}>{profileValue(profile.preoperativeDoseTime)}</Text>
                         </View>
                         <View style={styles.edaTableRow}>
                            <Text style={styles.edaTableCellLabel}>Continued Regimen</Text>
                            <Text style={styles.edaTableCellValue}>{profileValue(profile.postoperativeRegimen)}</Text>
                         </View>
                      </View>
                   ))}
                </View>
             </View>
           ) : null}

           <View style={styles.sourceFooter}>
             {sourceFooterNote ? null : <Feather name="book-open" size={12} color={Theme.colors.text.light} />}
             <Text style={styles.sourceLink}>{sourceFooterNote ?? `Source: ${sourceGuidelineTitle}${sourceGuidelineSectionTitle ? ` - ${sourceGuidelineSectionTitle}` : ''}`}</Text>
           </View>
        </View>
      )}
    </View>
  );
}

function DetailItem({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  const isLong = value && value.length > 25;
  return (
    <View style={[styles.detailItem, isLong && styles.detailItemLong]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, highlight && styles.detailValueHighlight, isLong && styles.detailValueLong]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { 
    backgroundColor: Theme.colors.surface, 
    borderRadius: 16, 
    borderLeftWidth: 4, 
    ...Theme.shadows.soft
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  headerLeft: { flex: 1, gap: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  lineBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  lineBadgeText: { fontSize: 12, fontWeight: '600', fontFamily: Theme.fonts.main },
  comboText: { fontSize: 12, color: Theme.colors.text.muted, fontWeight: '400', fontFamily: Theme.fonts.main },
  
  drugsTitleContainer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', width: '100%' },
  drugTitleRow: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  drugName: { fontSize: 17, fontWeight: '600', color: Theme.colors.text.main, fontFamily: Theme.fonts.heading, flexShrink: 1 },
  plusSign: { fontSize: 17, fontWeight: '600', color: Theme.colors.text.light, marginHorizontal: 6 },
  surgicalRegimenBody: { gap: 10 },
  surgicalOption: { gap: 6 },
  surgicalDuration: { fontSize: 13, color: Theme.colors.text.secondary, fontWeight: '600', fontFamily: Theme.fonts.main },

  detailsContainer: { paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: 1, borderTopColor: Theme.colors.borderLight },
  drugDetails: { paddingTop: 16, gap: 8 },
  drugDetailsDivider: { marginTop: 12, borderTopWidth: 1, borderTopColor: Theme.colors.borderLight, borderStyle: 'dashed' },
  detailDrugName: { fontSize: 14, fontWeight: '700', color: Theme.colors.text.secondary, marginBottom: 4 },
  regimenOptions: { paddingTop: 16, gap: 12 },
  regimenOption: { gap: 8 },
  optionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  optionLabel: { fontSize: 12, color: Theme.colors.text.muted, fontWeight: '700', textTransform: 'uppercase', fontFamily: Theme.fonts.main },
  optionKind: {
    fontSize: 11,
    color: Theme.colors.text.secondary,
    backgroundColor: Theme.colors.background,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontWeight: '600',
    fontFamily: Theme.fonts.main,
  },
  optionParts: { gap: 6 },
  optionPartRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  optionDrug: { fontSize: 15, color: Theme.colors.text.main, fontWeight: '700', lineHeight: 22, fontFamily: Theme.fonts.heading },
  optionPlus: { fontSize: 14, color: Theme.colors.text.light, fontWeight: '800', fontFamily: Theme.fonts.main },
  orDivider: { fontSize: 11, color: Theme.colors.text.muted, fontWeight: '800', letterSpacing: 0, fontFamily: Theme.fonts.main },
  
  detailRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  detailItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: Theme.colors.background, 
    paddingHorizontal: 10, 
    paddingVertical: 6, 
    borderRadius: 8, 
    gap: 6,
    flexShrink: 1,
    maxWidth: '100%'
  },
  detailItemLong: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    width: '100%',
    maxWidth: '100%',
    gap: 4,
    paddingVertical: 8,
  },
  detailLabel: { fontSize: 11, color: Theme.colors.text.muted, fontWeight: '500', textTransform: 'uppercase', fontFamily: Theme.fonts.main },
  detailValue: { 
    fontSize: 13, 
    color: Theme.colors.text.main, 
    fontWeight: '600', 
    fontFamily: Theme.fonts.main,
    flexShrink: 1,
  },
  detailValueHighlight: { color: Theme.colors.info, fontWeight: '700' },
  detailValueLong: {
    lineHeight: 18,
    flexShrink: 1,
    width: '100%',
    maxWidth: '100%',
  },
  
  rationale: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: Theme.colors.background, borderRadius: 8, padding: 12, marginTop: 12 },
  rationaleText: { fontSize: 13, color: Theme.colors.text.secondary, flex: 1, lineHeight: 20 },
  sourceFooter: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: Theme.colors.borderLight },
  sourceLink: { fontSize: 12, color: Theme.colors.text.light, fontWeight: '500', lineHeight: 18, flex: 1 },

  edaProfileBox: {
    marginTop: 12,
    backgroundColor: Theme.colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    overflow: 'hidden',
  },
  edaProfileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.borderLight,
  },
  edaProfileTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primary,
    fontFamily: Theme.fonts.heading,
  },
  edaProfileContent: {
    fontSize: 13,
    color: Theme.colors.text.main,
    lineHeight: 20,
    padding: 12,
    fontFamily: Theme.fonts.mono,
  },
  edaProfileTableContainer: {
    padding: 12,
    backgroundColor: Theme.colors.background,
  },
  edaDrugSection: {
    paddingVertical: 12,
  },
  edaDrugSectionDivider: {
    borderTopWidth: 1,
    borderTopColor: Theme.colors.borderLight,
    borderStyle: 'dashed',
  },
  edaDrugName: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.text.secondary,
    marginBottom: 8,
    fontFamily: Theme.fonts.heading,
  },
  edaTableRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.03)',
  },
  edaTableCellLabel: {
    flex: 1,
    fontSize: 12,
    color: Theme.colors.text.muted,
    fontWeight: '600',
    fontFamily: Theme.fonts.main,
    marginRight: 8,
  },
  edaTableCellValue: {
    flex: 2,
    fontSize: 13,
    color: Theme.colors.text.main,
    fontWeight: '500',
    fontFamily: Theme.fonts.main,
  },
});
