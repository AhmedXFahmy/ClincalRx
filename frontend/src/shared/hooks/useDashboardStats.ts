/**
 * useDashboardStats.ts
 * Single Responsibility: fetches dashboard stats (drug summary + guidelines count) only.
 */
import { useEffect, useState } from 'react';
import { apiClient } from '@/shared/api/client';
import type { DrugSummary } from '@/shared/api/types';

export interface DashboardStats {
  drugSummary: DrugSummary | null;
  guidelinesCount: number | null;
  loading: boolean;
}

export function useDashboardStats(): DashboardStats {
  const [drugSummary, setDrugSummary] = useState<DrugSummary | null>(null);
  const [guidelinesCount, setGuidelinesCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    Promise.all([
      apiClient.getDrugSummary().catch(() => null),
      apiClient.listGuidelines().catch(() => []),
    ]).then(([summary, guidelines]) => {
      if (!alive) return;
      setDrugSummary(summary);
      setGuidelinesCount(Array.isArray(guidelines) ? guidelines.length : 0);
      setLoading(false);
    });

    return () => { alive = false; };
  }, []);

  return { drugSummary, guidelinesCount, loading };
}
