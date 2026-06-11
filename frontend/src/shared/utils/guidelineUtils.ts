/**
 * guidelineUtils.ts
 *
 * SRP: Pure functions for guideline matching and protocol scope resolution.
 * DIP: No dependency on React state or UI — safe to test in isolation.
 */

import {
  getSelectedProtocolRefs,
  type ProtocolScope,
  type ProtocolScopeRef,
} from '@/shared/store/protocolScopeStore';
import type { AvailableGuideline, Guideline } from '@/shared/api/types';
import {
  getKnownSurgicalProtocolCode,
  getKnownSurgicalProtocolCodes,
} from '@/shared/data/surgicalProphylaxisCatalog';
import {
  getKnownNonSurgicalProphylaxisProtocolCode,
  getKnownNonSurgicalProphylaxisProtocolCodes,
} from '@/shared/data/nonSurgicalProphylaxisCatalog';

// ─── Constants ────────────────────────────────────────────────────────────────

export const SURGICAL_PROPHYLAXIS_GUIDELINE_REF = {
  id: 'SAP-SG-2022-local',
  code: 'SAP-SG-2022',
  title: 'National Surgical Antibiotic Prophylaxis Guideline (Singapore)',
};

export const EGYPTIAN_SURGICAL_PROPHYLAXIS_GUIDELINE_REF = {
  id: 'SAP-EG-2022-local',
  code: 'SAP-EG-2022',
  title: 'National Guidance for Antimicrobial Prophylaxis in Surgery (Egypt)',
};

export const NON_SURGICAL_PROPHYLAXIS_GUIDELINE_REF = {
  id: 'NSAP-EDA-2023',
  code: 'NSAP-EDA-2023',
  title: 'National Guidance for Non-Surgical Antimicrobial Prophylaxis',
};

export const SURGICAL_PROPHYLAXIS_FOOTER_NOTE =
  'IF patient already receiving antimicrobial\nAND current antimicrobial is appropriate for planned surgical prophylaxis\nTHEN give extra pre-op dose within 60 min before incision';

export const SURGICAL_PROPHYLAXIS_RENAL_REDOSING_NOTE =
  '*IF patient has renal insufficiency/failure\nTHEN redosing may not be warranted or should be reassessed';

export const GUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// ─── Types ────────────────────────────────────────────────────────────────────

export type SourceGroup = {
  title: string;
  items: AvailableGuideline[];
};

// ─── Pure Functions ───────────────────────────────────────────────────────────

/** Returns true if the guideline matches by id, code, or title */
export function guidelineMatchesRef(
  guideline: Guideline,
  ref: { id: string; code?: string | null; title?: string | null },
): boolean {
  return (
    ref.id === guideline.id ||
    (Boolean(ref.code) && ref.code === guideline.code) ||
    (Boolean(ref.title) && ref.title === guideline.title)
  );
}

export function uniqueProtocolCodes(codes: string[]): string[] {
  return Array.from(new Set(codes));
}

export function protocolScopeRefFromGuideline(guideline: Guideline): ProtocolScopeRef {
  return {
    id: guideline.id,
    code: guideline.code,
    title: guideline.title,
  };
}

export function findKnownProtocolGuideline(
  guidelines: Guideline[],
  fallback: { id: string; code: string; title: string },
): Guideline | undefined {
  return guidelines.find(
    (guideline) =>
      guideline.code === fallback.code ||
      guideline.title === fallback.title ||
      guideline.id === fallback.id,
  );
}

export function buildSingleProtocolScope(ref: ProtocolScopeRef): ProtocolScope {
  return {
    guidelineId: ref.id,
    title: ref.title,
    guidelineIds: [ref.id],
    selectedProtocols: [ref],
  };
}

export function getSingleSelectedProtocolRef(
  scope: ProtocolScope,
  guidelines: Guideline[],
): ProtocolScopeRef | null {
  const refs = getSelectedProtocolRefs(scope) ?? [];
  for (const ref of refs) {
    const guideline = guidelines.find((item) => guidelineMatchesRef(item, ref));
    if (guideline) return protocolScopeRefFromGuideline(guideline);
    if (GUID_PATTERN.test(ref.id)) return ref;
  }
  return null;
}

export function isSurgicalGuidelineTitle(value: string): boolean {
  const text = value.toLowerCase();
  return text.includes('surgical') && !text.includes('non-surgical');
}

export function isNonSurgicalGuidelineTitle(value: string): boolean {
  return value.toLowerCase().includes('non-surgical');
}

export function toAvailableGuideline(
  guideline: Guideline,
  currentGuidelineId?: string,
): AvailableGuideline {
  return {
    id: guideline.id,
    code: guideline.code,
    title: guideline.title,
    organization: guideline.organization ?? guideline.clinicalCategory ?? 'Clinical guideline',
    version: guideline.localVersion,
    isCurrentlySelected:
      guideline.id === currentGuidelineId || guideline.title === currentGuidelineId,
  };
}

export function uniqueGuidelineOptions(items: AvailableGuideline[]): AvailableGuideline[] {
  const byKey = new Map<string, AvailableGuideline>();
  for (const item of items) {
    const codeKey = (item.code || '').toUpperCase().trim();
    const titleKey = (item.title || '').toUpperCase().trim();
    const primaryKey = codeKey || titleKey || item.id.toUpperCase();
    const current = byKey.get(primaryKey);
    const existingByTitle = titleKey
      ? Array.from(byKey.entries()).find(([, v]) => v.title.toUpperCase().trim() === titleKey)
      : undefined;
    if (existingByTitle) {
      if (item.isCurrentlySelected || (!existingByTitle[1].id && item.id)) {
        byKey.delete(existingByTitle[0]);
        byKey.set(primaryKey, item);
      }
      continue;
    }
    if (!current || (!current.id && item.id) || item.isCurrentlySelected) {
      byKey.set(primaryKey, item);
    }
  }
  return Array.from(byKey.values());
}

export function buildSourceGroups(
  result: {
    guidelineId: string;
    guidelineName: string;
    availableGuidelines: AvailableGuideline[];
  } | null,
  guidelines: Guideline[],
  treatmentIntent?: string,
): SourceGroup[] {
  if (!result) return [];

  const available =
    result.availableGuidelines.length > 0
      ? result.availableGuidelines
      : [
          {
            id: result.guidelineId,
            code: '',
            title: result.guidelineName,
            organization: 'Clinical guideline',
            version: '',
            isCurrentlySelected: true,
          },
        ];

  const currentGuidelineId = result.guidelineId;
  const currentTitle = result.guidelineName;

  const showSurgical =
    treatmentIntent === 'surgicalProphylaxis' ||
    (!treatmentIntent && isSurgicalGuidelineTitle(currentTitle));
  const showNonSurgical =
    treatmentIntent === 'nonSurgicalProphylaxis' ||
    (!treatmentIntent && isNonSurgicalGuidelineTitle(currentTitle));

  const groups: SourceGroup[] = [];

  if (showSurgical) {
    const surgicalGuidelines = guidelines
      .filter(
        (g) => g.clinicalCategory === 'Surgical Prophylaxis' || isSurgicalGuidelineTitle(g.title),
      )
      .map((g) => toAvailableGuideline(g, currentGuidelineId));
    const availSurgical = available.filter((item) => isSurgicalGuidelineTitle(item.title));
    const items = uniqueGuidelineOptions([...availSurgical, ...surgicalGuidelines]);
    for (const item of items) {
      item.isCurrentlySelected = item.id === currentGuidelineId || item.title === currentTitle;
    }
    if (items.length > 0) groups.push({ title: 'Surgical Prophylaxis', items });
  }

  if (showNonSurgical) {
    const nonSurgicalGuidelines = guidelines
      .filter(
        (g) =>
          g.clinicalCategory === 'Non-Surgical Antimicrobial Prophylaxis' ||
          isNonSurgicalGuidelineTitle(g.title),
      )
      .map((g) => toAvailableGuideline(g, currentGuidelineId));
    const availNonSurgical = available.filter((item) => isNonSurgicalGuidelineTitle(item.title));
    const items = uniqueGuidelineOptions([...availNonSurgical, ...nonSurgicalGuidelines]);
    for (const item of items) {
      item.isCurrentlySelected = item.id === currentGuidelineId || item.title === currentTitle;
    }
    if (items.length > 0) groups.push({ title: 'Non-Surgical Prophylaxis', items });
  }

  if (groups.length === 0) {
    groups.push({ title: 'Available Guidelines', items: uniqueGuidelineOptions(available) });
  }

  return groups.filter((group) => group.items.length > 0);
}

export function getScopeSurgicalProtocolCodes(
  scope: ProtocolScope,
  guidelines: Guideline[],
): string[] | null {
  const refs = getSelectedProtocolRefs(scope);

  if (refs === null) {
    if (guidelines.length === 0) return null;
    return uniqueProtocolCodes(
      guidelines
        .filter((guideline) => guideline.status === 'Active')
        .map(getKnownSurgicalProtocolCode)
        .filter((code): code is string => Boolean(code)),
    );
  }

  const enrichedRefs = refs.map(
    (ref) => guidelines.find((guideline) => guidelineMatchesRef(guideline, ref)) ?? ref,
  );
  return getKnownSurgicalProtocolCodes(enrichedRefs);
}

export function getScopeNonSurgicalProphylaxisProtocolCodes(
  scope: ProtocolScope,
  guidelines: Guideline[],
): string[] | null {
  const refs = getSelectedProtocolRefs(scope);

  if (refs === null) {
    if (guidelines.length === 0) return null;
    return uniqueProtocolCodes(
      guidelines
        .filter((guideline) => guideline.status === 'Active')
        .map(getKnownNonSurgicalProphylaxisProtocolCode)
        .filter((code): code is string => Boolean(code)),
    );
  }

  const enrichedRefs = refs.map(
    (ref) => guidelines.find((guideline) => guidelineMatchesRef(guideline, ref)) ?? ref,
  );
  return getKnownNonSurgicalProphylaxisProtocolCodes(enrichedRefs);
}
