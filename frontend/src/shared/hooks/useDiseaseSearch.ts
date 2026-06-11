import { useEffect, useState, useMemo } from 'react';
import { apiClient } from '@/shared/api/client';
import type { Disease } from '@/shared/api/types';
import { fuzzyMatch } from '@/shared/utils/fuzzySearch';

export function useDiseaseSearch(query: string, enabled: boolean = true) {
  const [allDiseases, setAllDiseases] = useState<Disease[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch all active diseases once when the hook is enabled
  useEffect(() => {
    if (!enabled) return;
    if (allDiseases.length > 0) return;

    let alive = true;
    setLoading(true);

    apiClient
      .searchDiseases('') // Empty query returns all active diseases from the backend database
      .then((items) => {
        if (alive) {
          setAllDiseases(items);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (alive) {
          setError(err instanceof Error ? err.message : 'Unable to load diseases');
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [enabled, allDiseases.length]);

  // Client-side fuzzy filtering
  const diseases = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return allDiseases;

    return allDiseases.filter((d) => {
      const searchableFields = [
        d.code,
        d.displayName,
        d.specialty,
        d.icd10Code || '',
        ...(d.aliases || []),
      ];
      return searchableFields.some((field) => fuzzyMatch(field, trimmed));
    });
  }, [allDiseases, query]);

  return { diseases, loading, error };
}

