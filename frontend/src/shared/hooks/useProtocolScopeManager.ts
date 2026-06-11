/**
 * useProtocolScopeManager.ts
 *
 * SRP: Manages protocol scope lifecycle only — subscribe, update, compute.
 * DIP: Depends on guidelineUtils abstractions, not concrete implementations.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  getProtocolScope,
  setProtocolScope,
  subscribeToProtocolScope,
  type ProtocolScope,
} from '@/shared/store/protocolScopeStore';
import type { Guideline } from '@/shared/api/types';
import {
  EGYPTIAN_SURGICAL_PROPHYLAXIS_GUIDELINE_REF,
  NON_SURGICAL_PROPHYLAXIS_GUIDELINE_REF,
  SURGICAL_PROPHYLAXIS_GUIDELINE_REF,
  buildSingleProtocolScope,
  findKnownProtocolGuideline,
  getScopeNonSurgicalProphylaxisProtocolCodes,
  getScopeSurgicalProtocolCodes,
  getSingleSelectedProtocolRef,
  protocolScopeRefFromGuideline,
} from '@/shared/utils/guidelineUtils';
import { getKnownNonSurgicalProphylaxisProtocolCode } from '@/shared/data/nonSurgicalProphylaxisCatalog';
import { getKnownSurgicalProtocolCode } from '@/shared/data/surgicalProphylaxisCatalog';
import type { PatientFormData } from '@/shared/store/evaluationStore';

export function useProtocolScopeManager(guidelines: Guideline[]) {
  const [protocolScope, setProtocolScopeState] = useState<ProtocolScope>(() =>
    getProtocolScope(),
  );

  // Subscribe to external scope changes
  useEffect(() => {
    setProtocolScopeState(getProtocolScope());
    return subscribeToProtocolScope(setProtocolScopeState);
  }, []);

  // Computed derived values
  const surgicalProtocolCodes = useMemo(
    () => getScopeSurgicalProtocolCodes(protocolScope, guidelines),
    [guidelines, protocolScope],
  );

  const nonSurgicalProphylaxisProtocolCodes = useMemo(
    () => getScopeNonSurgicalProphylaxisProtocolCodes(protocolScope, guidelines),
    [guidelines, protocolScope],
  );

  const includeLocalSurgicalDiseases =
    surgicalProtocolCodes === null || surgicalProtocolCodes.length > 0;

  // Actions
  function applySingleKnownScope(fallback: { id: string; code: string; title: string }) {
    const guideline = findKnownProtocolGuideline(guidelines, fallback);
    const ref = guideline ? protocolScopeRefFromGuideline(guideline) : fallback;
    const nextScope = buildSingleProtocolScope(ref);
    setProtocolScope(nextScope);
    setProtocolScopeState(nextScope);
  }

  function applyProtocolScopeForIntent(value: PatientFormData['treatmentIntent']) {
    if (value === 'surgicalProphylaxis') {
      const existingRef = getSingleSelectedProtocolRef(protocolScope, guidelines);
      const existingCode = existingRef ? getKnownSurgicalProtocolCode(existingRef) : null;
      if (existingRef && existingCode) {
        const nextScope = buildSingleProtocolScope(existingRef);
        setProtocolScope(nextScope);
        setProtocolScopeState(nextScope);
        return;
      }
      const guideline = findKnownProtocolGuideline(
        guidelines,
        SURGICAL_PROPHYLAXIS_GUIDELINE_REF,
      );
      const ref = guideline
        ? protocolScopeRefFromGuideline(guideline)
        : SURGICAL_PROPHYLAXIS_GUIDELINE_REF;
      const nextScope = buildSingleProtocolScope(ref);
      setProtocolScope(nextScope);
      setProtocolScopeState(nextScope);
      return;
    }

    if (value === 'nonSurgicalProphylaxis') {
      const existingRef = getSingleSelectedProtocolRef(protocolScope, guidelines);
      const existingCode = existingRef
        ? getKnownNonSurgicalProphylaxisProtocolCode(existingRef)
        : null;
      if (existingRef && existingCode) {
        const nextScope = buildSingleProtocolScope(existingRef);
        setProtocolScope(nextScope);
        setProtocolScopeState(nextScope);
        return;
      }
      const guideline = findKnownProtocolGuideline(
        guidelines,
        NON_SURGICAL_PROPHYLAXIS_GUIDELINE_REF,
      );
      const ref = guideline
        ? protocolScopeRefFromGuideline(guideline)
        : NON_SURGICAL_PROPHYLAXIS_GUIDELINE_REF;
      const nextScope = buildSingleProtocolScope(ref);
      setProtocolScope(nextScope);
      setProtocolScopeState(nextScope);
    }
  }

  function applySingleKnownEgyptianScope() {
    applySingleKnownScope(EGYPTIAN_SURGICAL_PROPHYLAXIS_GUIDELINE_REF);
  }

  return {
    protocolScope,
    setProtocolScopeState,
    surgicalProtocolCodes,
    nonSurgicalProphylaxisProtocolCodes,
    includeLocalSurgicalDiseases,
    applySingleKnownScope,
    applySingleKnownEgyptianScope,
    applyProtocolScopeForIntent,
  };
}
