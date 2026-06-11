import Constants from 'expo-constants';
import type {
  CreateGuidelineRequest,
  AddCaseTimelineEventRequest,
  CreatePatientCaseRequest,
  Disease,
  AvailableGuideline,
  DrugClass,
  DrugDetail,
  DrugReferenceSection,
  DrugSearchResult,
  DrugSummary,
  EvaluationRequest,
  EvaluationResult,
  Guideline,
  ImportRuleEngineRequest,
  ProtocolAnalysisRequest,
  ProtocolAnalysisResult,
  ProtocolAuditRequest,
  ProtocolAuditResult,
  RuleImportResult,
  SetGuidelineStatusRequest,
  GuidelineWorkflowResult,
  PatientCase,
  TestSuiteResult,
} from './types';

const configuredBaseUrl = Constants.expoConfig?.extra?.apiBaseUrl;
const API_BASE_URL = typeof configuredBaseUrl === 'string' ? configuredBaseUrl : 'http://localhost:5000/api/v1';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error ?? `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload as T;
}

export const apiClient = {
  searchDiseases(query: string) {
    return request<Disease[]>(`/diseases/search?q=${encodeURIComponent(query)}`);
  },

  listCases() {
    return request<PatientCase[]>('/cases');
  },

  createCase(input: CreatePatientCaseRequest) {
    return request<PatientCase>('/cases', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  addCaseTimelineEvent(caseId: string, input: AddCaseTimelineEventRequest) {
    return request<PatientCase>(`/cases/${caseId}/timeline`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  getDrugSummary() {
    return request<DrugSummary>('/drugs/summary');
  },

  searchDrugs(query: string, limit = 40) {
    return request<DrugSearchResult[]>(`/drugs/search?q=${encodeURIComponent(query)}&limit=${limit}`);
  },

  getDrugDetail(drugId: number) {
    return request<DrugDetail>(`/drugs/${drugId}`);
  },

  getDrugSections() {
    return request<DrugReferenceSection[]>('/drugs/sections');
  },

  getDrugClasses() {
    return request<DrugClass[]>('/drugs/classes');
  },

  evaluate(input: EvaluationRequest) {
    return request<EvaluationResult>('/evaluations', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  listGuidelines() {
    return request<Guideline[]>('/guidelines');
  },

  getGuidelinesForDiagnosis(code: string) {
    return request<AvailableGuideline[]>(`/guidelines/for-diagnosis/${encodeURIComponent(code)}`);
  },

  createGuideline(input: CreateGuidelineRequest) {
    return request<Guideline>('/guidelines', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  getGuidelineSection(guidelineId: string, sectionId: string) {
    return request<Guideline['sections'][number]>(`/guidelines/${guidelineId}/sections/${sectionId}`);
  },

  importRules(guidelineId: string, input: ImportRuleEngineRequest) {
    return request<RuleImportResult>(`/guidelines/${guidelineId}/rules/import`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  setGuidelineStatus(guidelineId: string, input: SetGuidelineStatusRequest) {
    return request<GuidelineWorkflowResult>(`/guidelines/${guidelineId}/status`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  runTestSuite() {
    return request<TestSuiteResult>('/testing/run-suite', {
      method: 'POST',
    });
  },

  analyzeProtocol(input: ProtocolAnalysisRequest) {
    return request<ProtocolAnalysisResult>('/protocol-intelligence/analyze', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  auditProtocol(input: ProtocolAuditRequest) {
    return request<ProtocolAuditResult>('/protocol-intelligence/audit', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
};
