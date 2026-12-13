export type Severity = "Critical" | "High" | "Medium" | "Low";

export type FocusAreaId =
  | "secrets"
  | "database"
  | "prompt_injection"
  | "auth_bypass";

export interface FocusAreaOption {
  id: FocusAreaId;
  label: string;
  shortDescription: string;
}

export interface ScoreBreakdown {
  secretsProtection: number;
  databaseSecurity: number;
  promptAndInputSafety: number;
  authAndSessionHygiene: number;
}

export interface SecurityRecommendation {
  id: string;
  title: string;
  priority: "Immediate" | "Recommended" | "Hardening";
  actionSteps: string;
  benefit: string;
}

export interface Vulnerability {
  id: string;
  title: string;
  severity: Severity;
  category: string;
  lineRange: string;
  impactScope: string;
  whyItMatters: string;
  detailedExplanation: string;
  vulnerableSnippet: string;
  fixExplanation: string;
  secureFix: string;
}

export interface AuditResult {
  securityScore: number;
  riskLevel: "Safe" | "Low Risk" | "Moderate Risk" | "High Risk" | "Critical Risk" | string;
  summary: string;
  detectedLanguage: string;
  scoreBreakdown: ScoreBreakdown;
  vulnerabilities: Vulnerability[];
  recommendations: SecurityRecommendation[];
  patchedFile: string;
}

export type ScanSourceKind = "custom" | "github" | "sample";

export interface ScanHistoryEntry {
  id: string;
  createdAt: string;
  filename: string;
  sourceKind: ScanSourceKind;
  sampleLabel?: string;
  isSample: boolean;
  code: string;
  focusAreas: FocusAreaId[];
  audit: AuditResult;
}

export interface RescanComparison {
  previousScore: number;
  newScore: number;
  scoreDelta: number;
  previousIssueCount: number;
  newIssueCount: number;
  issuesResolved: number;
  scannedAt: string;
}

export type ActivePage = "auditor" | "history" | "about";

export interface SampleCode {
  id: string;
  label: string;
  filename: string;
  description: string;
  code: string;
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  title: string;
  description?: string;
}
