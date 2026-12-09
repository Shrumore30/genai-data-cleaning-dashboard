export type IssueType =
  | 'missing'
  | 'format'
  | 'duplicate'
  | 'outlier'
  | 'casing'
  | 'pii'
  | 'typo';

export type IssueSeverity = 'high' | 'medium' | 'low';

export type IssueStatus = 'pending' | 'accepted' | 'rejected';

export type NavTab = 'overview' | 'inspector' | 'rules' | 'audit';

export interface CellIssue {
  id: string;
  rowId: string;
  column: string;
  originalValue: string;
  suggestedValue: string;
  issueType: IssueType;
  severity: IssueSeverity;
  confidence: number; // 0 - 100
  aiReasoning: string;
  ruleId: string;
  status: IssueStatus;
  appliedValue?: string;
}

export interface DataRow {
  id: string;
  rowNumber: number;
  cells: Record<string, string>;
}

export interface CleaningRule {
  id: string;
  name: string;
  description: string;
  issueType: IssueType;
  targetColumns: string[]; // empty array = applies across all columns
  enabled: boolean;
  defaultConfidenceThreshold: number;
  promptTemplate: string;
}

export interface AuditSnapshotItem {
  issueId: string;
  rowId: string;
  column: string;
  previousCellValue: string;
  previousStatus: IssueStatus;
  previousAppliedValue?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: 'AI Auto-Clean' | 'AI Copilot' | 'Manual Review' | 'Rule Batch';
  actionTitle: string;
  description: string;
  affectedCount: number;
  qualityScoreBefore: number;
  qualityScoreAfter: number;
  rolledBack: boolean;
  snapshots: AuditSnapshotItem[];
}

export interface Dataset {
  id: string;
  name: string;
  fileName: string;
  domain: string;
  description: string;
  uploadedAt: string;
  columns: string[];
  rows: DataRow[];
  issues: CellIssue[];
  rules: CleaningRule[];
  auditLog: AuditEntry[];
  baselineScore: number;
}

export interface ColumnHealthMetric {
  column: string;
  totalCells: number;
  pendingIssues: number;
  resolvedIssues: number;
  completenessPct: number;
  validityPct: number;
  dominantIssue: IssueType | 'none';
}

export interface QualityTrendPoint {
  step: string;
  score: number;
  pendingIssues: number;
}

export interface DatasetMetrics {
  qualityScore: number;
  completenessScore: number;
  validityScore: number;
  uniquenessScore: number;
  totalRows: number;
  totalCells: number;
  totalIssues: number;
  pendingIssues: number;
  acceptedIssues: number;
  rejectedIssues: number;
  autoFixableCount: number;
  autoFixablePct: number;
  issueTypeBreakdown: Array<{ type: string; key: IssueType; pending: number; resolved: number }>;
  severityBreakdown: Array<{ name: string; severity: IssueSeverity; value: number; color: string }>;
  columnHealth: ColumnHealthMetric[];
  qualityTrend: QualityTrendPoint[];
}

export interface InspectorFilters {
  search: string;
  issueType: IssueType | 'all';
  severity: IssueSeverity | 'all';
  status: IssueStatus | 'all';
  onlyFlaggedRows: boolean;
  showDiffs: boolean;
}
