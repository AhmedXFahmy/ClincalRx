export type ProtocolScope = {
  guidelineId: string | null;
  title: string | null;
  guidelineIds?: string[] | null;
  selectedProtocols?: ProtocolScopeRef[] | null;
};

export type ProtocolScopeRef = {
  id: string;
  code?: string | null;
  title: string;
};

const STORAGE_KEY = 'clinicalrx.protocolScope.v1';
const EVENT_NAME = 'clinicalrx:protocol-scope-changed';
const DEFAULT_SCOPE: ProtocolScope = {
  guidelineId: null,
  title: 'No protocols selected',
  guidelineIds: [],
  selectedProtocols: [],
};

export function getProtocolScope(): ProtocolScope {
  if (typeof localStorage === 'undefined') {
    return DEFAULT_SCOPE;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return normalizeProtocolScope(raw ? { ...DEFAULT_SCOPE, ...JSON.parse(raw) } : DEFAULT_SCOPE);
  } catch {
    return DEFAULT_SCOPE;
  }
}

export function setProtocolScope(scope: ProtocolScope) {
  if (typeof localStorage === 'undefined') {
    return;
  }

  const normalized = normalizeProtocolScope(scope);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: normalized }));
  }
}

export function subscribeToProtocolScope(callback: (scope: ProtocolScope) => void) {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handler = (event: Event) => {
    const detail = event instanceof CustomEvent ? event.detail : null;
    callback(detail ? normalizeProtocolScope({ ...DEFAULT_SCOPE, ...detail }) : getProtocolScope());
  };

  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

export function isAllProtocolsScope(scope: ProtocolScope) {
  return getSelectedProtocolRefs(scope) === null;
}

export function getSelectedProtocolRefs(scope: ProtocolScope): ProtocolScopeRef[] | null {
  if (Array.isArray(scope.selectedProtocols)) {
    return scope.selectedProtocols.filter((item) => item.id && item.title);
  }

  if (scope.guidelineIds && scope.guidelineIds.length > 0) {
    return scope.guidelineIds.map((id) => ({ id, title: id }));
  }

  if (scope.guidelineId) {
    return [{ id: scope.guidelineId, title: scope.title ?? scope.guidelineId }];
  }

  return null;
}

export function isProtocolRefEnabled(
  scope: ProtocolScope,
  protocol: { id: string; code?: string | null; title?: string | null },
) {
  const refs = getSelectedProtocolRefs(scope);
  if (refs === null) return true;

  return refs.some((ref) =>
    ref.id === protocol.id ||
    (Boolean(ref.code) && ref.code === protocol.code) ||
    (Boolean(ref.title) && ref.title === protocol.title)
  );
}

export function normalizeProtocolScope(scope: ProtocolScope): ProtocolScope {
  const hasExplicitSelectedProtocols = Array.isArray(scope.selectedProtocols);
  const refs = hasExplicitSelectedProtocols
    ? scope.selectedProtocols?.filter((item) => item.id && item.title) ?? []
    : null;
  const ids = refs?.map((item) => item.id) ?? scope.guidelineIds ?? null;

  if (hasExplicitSelectedProtocols && refs && refs.length === 0) {
    return {
      guidelineId: null,
      title: 'No protocols selected',
      guidelineIds: [],
      selectedProtocols: [],
    };
  }

  if (refs && refs.length > 0) {
    const selectedRef = refs[0];
    return {
      guidelineId: selectedRef.id,
      title: selectedRef.title,
      guidelineIds: [selectedRef.id],
      selectedProtocols: [selectedRef],
    };
  }

  if (scope.guidelineId) {
    return {
      guidelineId: scope.guidelineId,
      title: scope.title,
      guidelineIds: [scope.guidelineId],
      selectedProtocols: [{ id: scope.guidelineId, title: scope.title ?? scope.guidelineId }],
    };
  }

  if (ids && ids.length > 0) {
    const selectedId = ids[0];
    return {
      guidelineId: selectedId,
      title: scope.title ?? selectedId,
      guidelineIds: [selectedId],
      selectedProtocols: [{ id: selectedId, title: scope.title ?? selectedId }],
    };
  }

  return DEFAULT_SCOPE;
}
