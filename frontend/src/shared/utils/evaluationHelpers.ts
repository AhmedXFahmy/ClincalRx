/**
 * evaluationHelpers.ts
 *
 * SRP: Pure functions for formatting and parsing clinical evaluation data.
 * DIP: No React or UI dependencies — pure TypeScript.
 */

import type { ClinicalScore } from '@/shared/api/types';

// ─── Types ────────────────────────────────────────────────────────────────────

export type EligibilitySection = {
  title: string;
  items: string[];
};

// ─── Pure Functions ───────────────────────────────────────────────────────────

/**
 * Filters out meaningless clinical scores (e.g. CrCl = Unknown)
 */
export function isMeaningfulClinicalScore(score: ClinicalScore): boolean {
  return !(
    score.name.toLowerCase() === 'crcl' && score.riskLevel.toLowerCase() === 'unknown'
  );
}

/**
 * Trims whitespace and trailing punctuation from eligibility text items
 */
export function cleanEligibilityItem(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/[.;]\s*$/, '')
    .trim();
}

/**
 * Splits meningitis eligibility text into Hib / Neisseria sections.
 * Returns null if the text is not meningitis-related.
 */
export function splitMeningitisEligibility(
  evidenceText: string,
): EligibilitySection[] | null {
  const normalized = evidenceText.replace(/\s+/g, ' ').trim();
  const neisseriaMatch = normalized.match(/\bIf\s+Neisseria\s+meningitid(?:is|es):/i);

  if (
    !/Haemophilus\s+influenzae?\s+type\s+B/i.test(normalized) ||
    !neisseriaMatch?.index
  ) {
    return null;
  }

  const hibText = normalized
    .slice(0, neisseriaMatch.index)
    .replace(/^If\s+Haemophilus\s+influenzae?\s+type\s+B\s+\(Hib\):\s*/i, '');
  const neisseriaText = normalized.slice(
    neisseriaMatch.index + neisseriaMatch[0].length,
  );

  const hibCloseContact = cleanEligibilityItem(
    hibText.match(/Close contact group:\s*(.*?)(?=\s+Daycare contact:|$)/i)?.[1] ?? '',
  );
  let hibDaycare = cleanEligibilityItem(
    hibText.match(/Daycare contact:\s*(.*)$/i)?.[1] ?? '',
  );
  if (
    hibDaycare &&
    !/under-immunized/i.test(hibDaycare) &&
    /within 60 days/i.test(hibDaycare)
  ) {
    hibDaycare = `${hibDaycare} and unimmunized or under-immunized persons attend the facility`;
  }

  const neisseriaParts = neisseriaText
    .split(';')
    .map(cleanEligibilityItem)
    .filter(Boolean)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1));

  return [
    {
      title: 'Haemophilus influenzae type B (Hib)',
      items: [
        hibCloseContact ? `Close contact group: ${hibCloseContact}` : '',
        hibDaycare ? `Daycare contact: ${hibDaycare}` : '',
      ].filter(Boolean),
    },
    {
      title: 'Neisseria meningitidis',
      items: neisseriaParts,
    },
  ].filter((section) => section.items.length > 0);
}

/**
 * Builds structured eligibility sections from raw evidence text
 */
export function buildEligibilitySections(evidenceText?: string): EligibilitySection[] {
  if (!evidenceText?.trim()) return [];
  if (evidenceText.trim().startsWith('Source:')) return [];

  const meningitisSections = splitMeningitisEligibility(evidenceText);
  if (meningitisSections) return meningitisSections;

  const normalized = evidenceText.replace(/\s+/g, ' ').trim();
  const vulnerableMatch = normalized.match(/Vulnerable people:\s*(.*)$/i);
  const textToSplit = vulnerableMatch?.[1] ?? normalized;
  const items = textToSplit
    .split(/;\s+|\.\s+(?=[A-Z])/)
    .map(cleanEligibilityItem)
    .filter(Boolean);

  return [
    {
      title: vulnerableMatch ? 'Vulnerable people' : 'Criteria',
      items: items.length > 0 ? items : [normalized],
    },
  ];
}
