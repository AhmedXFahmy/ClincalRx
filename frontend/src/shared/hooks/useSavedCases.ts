/**
 * useSavedCases.ts
 * Single Responsibility: manages saved patient cases only.
 */
import { useCallback, useState } from 'react';
import { apiClient } from '@/shared/api/client';
import type { PatientCase } from '@/shared/api/types';

export function useSavedCases() {
  const [cases, setCases] = useState<PatientCase[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [savingFollowUpId, setSavingFollowUpId] = useState<string | null>(null);
  const [followUpDrafts, setFollowUpDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const items = await apiClient.listCases();
      setCases(items);
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to load saved cases');
    } finally {
      setLoading(false);
    }
  }, []);

  const addFollowUp = useCallback(async (caseId: string) => {
    const note = followUpDrafts[caseId]?.trim();
    if (!note) return;

    setSavingFollowUpId(caseId);
    setMessage(null);
    try {
      const updated = await apiClient.addCaseTimelineEvent(caseId, {
        eventType: 'FollowUp',
        title: 'Follow-up note',
        detail: note,
        createdBy: 'local-pharmacist',
      });
      setCases((prev) => prev.map((c) => (c.id === caseId ? updated : c)));
      setFollowUpDrafts((prev) => ({ ...prev, [caseId]: '' }));
      setMessage(`Follow-up added to ${updated.caseNumber}.`);
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to add follow-up');
    } finally {
      setSavingFollowUpId(null);
    }
  }, [followUpDrafts]);

  const setDraft = useCallback((caseId: string, text: string) => {
    setFollowUpDrafts((prev) => ({ ...prev, [caseId]: text }));
  }, []);

  return { cases, loading, message, savingFollowUpId, followUpDrafts, load, addFollowUp, setDraft };
}
