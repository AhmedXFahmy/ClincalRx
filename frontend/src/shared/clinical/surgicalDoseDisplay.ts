import type { AgeUnit, Gender } from '@/shared/store/evaluationStore';

export type SurgicalAgeGroup = 'neonate' | 'infant' | 'pediatric' | 'adult' | 'unknown';

export type SurgicalDosePatientContext = {
  age?: string;
  ageUnit?: AgeUnit;
  weight?: string;
  gender?: Gender;
  surgicalPopulation?: 'adultPediatric' | 'neonate' | null;
};

export type WeightForDose = {
  weightKg: number;
  source: 'entered' | 'estimated';
};

const DAYS_IN_MONTH = 30.44;
const DAYS_IN_YEAR = 365.25;

// Neutral median-style references derived from WHO birth-24 months and CDC 2-18 years curves.
// Used only as UI fallback when no measured weight is entered.
const NEUTRAL_WEIGHT_BY_AGE_MONTHS: Array<[number, number]> = [
  [0, 3.3],
  [1, 4.4],
  [2, 5.4],
  [3, 6.1],
  [4, 6.7],
  [5, 7.2],
  [6, 7.6],
  [9, 8.7],
  [12, 9.6],
  [18, 11.0],
  [24, 12.2],
  [36, 14.3],
  [48, 16.3],
  [60, 18.3],
  [72, 20.5],
  [84, 23.0],
  [96, 25.6],
  [108, 28.6],
  [120, 32.0],
  [132, 36.0],
  [144, 41.0],
  [156, 46.0],
  [168, 51.0],
  [180, 56.0],
  [192, 60.0],
  [204, 63.0],
  [216, 65.0],
];

export function parsePositiveNumber(value?: string) {
  if (!value) return undefined;
  const parsed = Number.parseFloat(value.replace(',', '.'));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function ageToDays(age?: string, unit?: AgeUnit) {
  const value = parsePositiveNumber(age);
  if (!value || !unit) return undefined;
  if (unit === 'days') return value;
  if (unit === 'months') return value * DAYS_IN_MONTH;
  return value * DAYS_IN_YEAR;
}

export function getSurgicalAgeGroup(context: SurgicalDosePatientContext): SurgicalAgeGroup {
  if (context.surgicalPopulation === 'neonate') return 'neonate';

  const days = ageToDays(context.age, context.ageUnit);
  if (days === undefined) return 'unknown';
  if (days < 28) return 'neonate';
  if (days <= DAYS_IN_YEAR) return 'infant';
  if (days <= 18 * DAYS_IN_YEAR) return 'pediatric';
  return 'adult';
}

export function estimateWeightKg(context: SurgicalDosePatientContext) {
  const days = ageToDays(context.age, context.ageUnit);
  if (days === undefined) return undefined;
  if (days > 18 * DAYS_IN_YEAR) return undefined;

  const months = Math.min(Math.max(days / DAYS_IN_MONTH, 0), 216);
  for (let i = 1; i < NEUTRAL_WEIGHT_BY_AGE_MONTHS.length; i += 1) {
    const [leftMonth, leftWeight] = NEUTRAL_WEIGHT_BY_AGE_MONTHS[i - 1];
    const [rightMonth, rightWeight] = NEUTRAL_WEIGHT_BY_AGE_MONTHS[i];
    if (months <= rightMonth) {
      const span = rightMonth - leftMonth || 1;
      const ratio = (months - leftMonth) / span;
      return roundDose(leftWeight + (rightWeight - leftWeight) * ratio);
    }
  }

  return NEUTRAL_WEIGHT_BY_AGE_MONTHS[NEUTRAL_WEIGHT_BY_AGE_MONTHS.length - 1][1];
}

export function estimateWeightKgUpTo80(context: SurgicalDosePatientContext): number | undefined {
  const days = ageToDays(context.age, context.ageUnit);
  if (days === undefined) return undefined;

  // Pediatric growth curve (up to 18 years)
  if (days <= 18 * DAYS_IN_YEAR) {
    return estimateWeightKg(context);
  }

  // Adult default weight (up to 80 years)
  if (days <= 80 * DAYS_IN_YEAR) {
    if (context.gender === 'male') return 70;
    if (context.gender === 'female') return 60;
    return 65; // Default neutral weight for adult when gender is not selected or unknown
  }

  return undefined;
}

export function getWeightForDose(context: SurgicalDosePatientContext): WeightForDose | undefined {
  const enteredWeight = parsePositiveNumber(context.weight);
  if (enteredWeight) return { weightKg: enteredWeight, source: 'entered' };

  const estimated = estimateWeightKgUpTo80(context);
  return estimated ? { weightKg: estimated, source: 'estimated' } : undefined;
}

export function formatEstimatedWeightPlaceholder(context: SurgicalDosePatientContext) {
  if (parsePositiveNumber(context.weight)) return 'entered kg';
  if (parsePositiveNumber(context.age) && !context.ageUnit) return 'select age unit';
  
  const estimated = estimateWeightKgUpTo80(context);
  if (estimated) return `~${formatNumber(estimated)} kg estimated`;

  if (getSurgicalAgeGroup(context) === 'adult') return 'enter actual weight';
  return 'kg';
}

export function calculateMgPerKgDose(doseText: string, weight?: WeightForDose) {
  if (!weight) return undefined;

  const rangeMatch = doseText.match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*mg\s*\/?\s*kg/i);
  if (rangeMatch) {
    const low = Number.parseFloat(rangeMatch[1]) * weight.weightKg;
    const high = Number.parseFloat(rangeMatch[2]) * weight.weightKg;
    return `${formatDoseMg(low)}-${formatDoseMg(high)}${weight.source === 'estimated' ? ` (estimated ${formatNumber(weight.weightKg)} kg)` : ''}`;
  }

  const singleMatch = doseText.match(/(\d+(?:\.\d+)?)\s*mg\s*\/?\s*kg/i);
  if (!singleMatch) return undefined;

  const calculated = Number.parseFloat(singleMatch[1]) * weight.weightKg;
  return `${formatDoseMg(calculated)}${weight.source === 'estimated' ? ` (estimated ${formatNumber(weight.weightKg)} kg)` : ''}`;
}

function roundDose(value: number) {
  if (value >= 100) return Math.round(value);
  if (value >= 10) return Math.round(value * 10) / 10;
  return Math.round(value * 100) / 100;
}

function formatDoseMg(value: number) {
  return `${formatNumber(roundDose(value))} mg`;
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '');
}
