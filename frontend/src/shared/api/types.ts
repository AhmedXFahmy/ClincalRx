export type Disease = {
  id: string;
  code: string;
  displayName: string;
  icd10Code?: string;
  specialty: string;
  isActive: boolean;
  aliases: string[];
};

export type DrugSummary = {
  count: number;
  distinctDrugCount: number;
  genericCount: number;
  monographCount: number;
  classCount: number;
  dataset: string;
  version: string;
  source: string;
  extractedFrom: string;
};

export type DrugSearchResult = {
  drugId: number;
  title: string;
  genericName?: string | null;
  names: string[];
  classes: string[];
  sectionCount: number;
  monographCount: number;
};

export type DrugDetail = {
  drugId: number;
  title: string;
  genericName?: string | null;
  names: Array<{
    title: string;
    hasGeneric: boolean;
  }>;
  classes: Array<{
    classId: number;
    title: string;
  }>;
  sections: DrugDetailSection[];
  nullSubSectionIds: number[];
};

export type DrugDetailSection = {
  sectionId: number;
  title: string;
  subSections: Array<{
    subSectionId: number;
    title: string;
    available: boolean;
    monograph: string;
  }>;
};

export type DrugReferenceSection = {
  sectionId: number;
  title: string;
  subSections: Array<{
    subSectionId: number;
    title: string;
  }>;
};

export type DrugClass = {
  classId: number;
  title: string;
  drugs: Array<{
    drugId: number;
    title: string;
  }>;
};

export type EvaluationRequest = {
  diagnosisCode: string;
  guidelineId?: string;
  guidelineIds?: string[];
  age?: number;
  weightKg?: number;
  gender?: 'male' | 'female' | 'unknown';
  serumCreatinine?: number;
  crCl?: number;
  confusion?: boolean;
  bloodUreaNitrogenMgDl?: number;
  respiratoryRate?: number;
  systolicBloodPressure?: number;
  diastolicBloodPressure?: number;
  childPughClass?: 'A' | 'B' | 'C' | 'none' | 'unknown';
  pregnancyStatus: 'pregnant' | 'notPregnant' | 'unknown';
  allergyStatus: 'knownNone' | 'unknown' | 'hasAllergies';
  allergies: string[];
  comorbidities: string[];
  currentMedications: string[];
  careSetting?: 'outpatient' | 'inpatient' | 'icu';
  severityFactors: Record<string, string>;
};

export type EvaluationResult = {
  evaluationId: string;
  diagnosisCode: string;
  diseaseName: string;
  guidelineId: string;
  guidelineName: string;
  guidelineVersion: string;
  availableGuidelines: AvailableGuideline[];
  clinicalScores: ClinicalScore[];
  recommendations: RecommendationResult[];
  safetyAlerts: SafetyAlert[];
  fallbackWarnings: string[];
  explanation: EvaluationExplanation;
  evidenceText?: string;
};

export type ClinicalScore = {
  name: string;
  score: number;
  riskLevel: string;
  interpretation: string;
  components: string[];
  missingInputs: string[];
};

export type RecommendationResult = {
  drugName: string;
  dose: string;
  frequency: string;
  duration?: string;
  route?: string;
  therapyLine: string;
  therapyLineOrder: number;
  therapyLineRationale?: string;
  originalDose?: string;
  doseAdjustmentReason?: string;
  hepaticAdjustmentReason?: string;
  doseProfiles?: TherapyDoseProfile[];
  crossReactivityAlerts?: string[];
  sourceGuideline: SourceGuideline;
};

export type TherapyDoseProfile = {
  antimicrobialName: string;
  adultDose: string;
  pediatricDose: string;
  redosingInterval: string;
  preoperativeDoseTime: string;
  postoperativeRegimen: string;
  sourceTable?: string;
};

export type SourceGuideline = {
  guidelineId: string;
  title: string;
  version: string;
  sectionId?: string;
  sectionTitle?: string;
};

export type SafetyAlert = {
  severity: string;
  message: string;
};

export type EvaluationExplanation = {
  whySelected: string[];
  rejectedRules: string[];
  influencingFactors: string[];
};

export type AvailableGuideline = {
  id: string;
  code: string;
  title: string;
  organization: string;
  version: string;
  isCurrentlySelected: boolean;
};

export type GuidelineStatus = 'Draft' | 'UnderReview' | 'Approved' | 'Active' | 'Archived';
export type ProtocolType = 'Guideline' | 'CustomProtocol';

export type Guideline = {
  id: string;
  code: string;
  title: string;
  organization?: string;
  localVersion: string;
  sourceYear?: number;
  sourceUrl?: string;
  diseaseCode?: string;
  protocolType?: ProtocolType;
  hospitalName?: string | null;
  clinicalCategory?: string | null;
  status: GuidelineStatus;
  sections: GuidelineSection[];
  attachments: GuidelineAttachment[];
};

export type GuidelineSection = {
  id: string;
  title: string;
  content?: string;
  sortOrder: number;
};

export type GuidelineAttachment = {
  id: string;
  fileName: string;
  contentType: string;
  storagePath: string;
};

export type CreateGuidelineRequest = {
  code: string;
  title: string;
  organization?: string;
  localVersion: string;
  sourceYear?: number;
  sourceUrl?: string | null;
  diseaseCode?: string;
  protocolType?: ProtocolType;
  hospitalName?: string | null;
  clinicalCategory?: string | null;
  sections: Array<{
    title: string;
    content?: string;
    sortOrder: number;
  }>;
};

export type ImportRuleEngineRequest = {
  sourceName: string;
  ruleEngineJson: string;
};

export type RuleImportResult = {
  importBatchId: string;
  importedRulesCount: number;
  importedDoseAdjustmentsCount: number;
  importedSafetyRulesCount: number;
  warnings: string[];
};

export type SetGuidelineStatusRequest = {
  status: GuidelineStatus;
  userName?: string;
};

export type GuidelineWorkflowResult = {
  id: string;
  code: string;
  title: string;
  localVersion: string;
  status: GuidelineStatus;
  activatedRulesCount: number;
};

export type TestSuiteResult = {
  runAt: string;
  total: number;
  passed: number;
  results: Array<{
    name: string;
    passed: boolean;
    message: string;
  }>;
};

export type ProtocolAnalysisRequest = {
  fileName: string;
  contentType?: string | null;
  contentBase64: string;
  requestedOutput?: string | null;
  sourceUrl?: string | null;
  maxSections?: number | null;
};

export type ProtocolAuditRequest = {
  guidelineId: string;
  fileName: string;
  contentType?: string | null;
  contentBase64: string;
  sourceUrl?: string | null;
};

export type ProtocolAnalysisResult = {
  fileName: string;
  sourceUrl?: string | null;
  title: string;
  protocolCode?: string | null;
  sourceYear?: number | null;
  pageCount: number;
  wordCount: number;
  requestedOutput: string;
  sections: ProtocolExtractedSection[];
  keyPoints: string[];
  answerSheet: ProtocolAnswerSheet;
  protocolSummary: string;
  draftRuleEngineJson: string;
  warnings: string[];
};

export type ProtocolAuditResult = {
  guidelineId: string;
  guidelineTitle: string;
  fileName: string;
  sourceUrl?: string | null;
  pageCount: number;
  originalWordCount: number;
  storedRuleCount: number;
  sourceStatementCount: number;
  coveredStatementCount: number;
  missingStatementCount: number;
  coveragePercent: number;
  reviewStatus: string;
  findings: ProtocolAuditFinding[];
  ruleAudits: ProtocolRuleAudit[];
  criticalMissingPhrases: string[];
  warnings: string[];
};

export type ProtocolAuditFinding = {
  severity: string;
  title: string;
  detail: string;
  pageNumber?: number | null;
  sourceSnippet: string;
  storedSnippet: string;
};

export type ProtocolRuleAudit = {
  ruleId: string;
  ruleName: string;
  diagnosisCode: string;
  sourceSectionTitle?: string | null;
  sourceMatchPercent: number;
  reviewStatus: string;
  missingTerms: string[];
  evidencePreview: string;
};

export type ProtocolExtractedSection = {
  title: string;
  level: number;
  pageStart: number;
  pageEnd: number;
  contentPreview: string;
  keyPoints: string[];
  children: ProtocolExtractedSection[];
};

export type ProtocolAnswerSheet = {
  title: string;
  protocolCode?: string | null;
  sourceYear?: number | null;
  objective: string;
  scope: string;
  keySections: string[];
  clinicalQuestions: string[];
  candidateRules: ProtocolCandidateRule[];
  safetySignals: string[];
  actionItems: string[];
};

export type ProtocolCandidateRule = {
  sectionTitle: string;
  ruleName: string;
  suggestedDiagnosisCode: string;
  suggestedConditions: string[];
  suggestedRecommendations: string[];
  evidenceText: string;
  confidence: number;
};

export type PatientCase = {
  id: string;
  caseNumber: string;
  patientLabel: string;
  patientName: string;
  admissionDate?: string | null;
  diagnosisCode: string;
  infectionSite?: string | null;
  careSetting?: string | null;
  status: string;
  age?: number | null;
  weightKg?: number | null;
  gender?: string | null;
  serumCreatinine?: number | null;
  crCl?: number | null;
  pregnancyStatus?: string | null;
  allergyStatus?: string | null;
  allergies: string[];
  comorbidities: string[];
  currentMedications: string[];
  antibioticCourses: AntibioticCourse[];
  cultureResults: CultureResult[];
  timeline: CaseTimelineEvent[];
  createdAt: string;
  updatedAt?: string | null;
};

export type CreatePatientCaseRequest = {
  patientLabel: string;
  patientName: string;
  admissionDate?: string | null;
  evaluation: EvaluationRequest;
  infectionSite?: string | null;
  initialAntibioticIntent?: string | null;
  antibioticCourses?: AntibioticCourse[];
  createdBy?: string | null;
};

export type AddCaseTimelineEventRequest = {
  eventType: string;
  title: string;
  detail?: string | null;
  createdBy?: string | null;
};

export type AntibioticCourse = {
  id?: string | null;
  drugName: string;
  dose?: string | null;
  frequency?: string | null;
  route?: string | null;
  intent: string;
  startedAt?: string | null;
  stoppedAt?: string | null;
  notes?: string | null;
};

export type CultureResult = {
  id?: string | null;
  specimen: string;
  collectedAt?: string | null;
  isolates: CultureIsolate[];
  notes?: string | null;
};

export type CultureIsolate = {
  id?: string | null;
  organism: string;
  resistancePattern?: string | null;
  susceptibilities: SusceptibilityResult[];
};

export type SusceptibilityResult = {
  id?: string | null;
  drugName: string;
  result: string;
  mic?: string | null;
};

export type CaseTimelineEvent = {
  id?: string | null;
  eventType: string;
  title: string;
  detail?: string | null;
  createdBy?: string | null;
  createdAt: string;
};
