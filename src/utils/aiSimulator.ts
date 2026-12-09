import {
  AuditEntry,
  AuditSnapshotItem,
  CellIssue,
  Dataset,
  IssueType,
} from '../types/cleaning';
import { computeDatasetMetrics } from './dataProfiler';

export interface CopilotSuggestion {
  label: string;
  prompt: string;
  issueTypes: IssueType[];
  minConfidence: number;
}

export const COPILOT_QUICK_PROMPTS: CopilotSuggestion[] = [
  {
    label: 'Fix high-confidence issues (>=90%)',
    prompt: 'Auto-clean all issues with AI confidence >= 90%',
    issueTypes: ['format', 'typo', 'casing', 'pii', 'duplicate', 'missing', 'outlier'],
    minConfidence: 90,
  },
  {
    label: 'Standardize formats & dates',
    prompt: 'Standardize phone numbers, currencies, and ISO-8601 dates',
    issueTypes: ['format'],
    minConfidence: 75,
  },
  {
    label: 'Repair typos & whitespace',
    prompt: 'Fix domain typos, trim whitespace, and normalize casing',
    issueTypes: ['typo', 'casing'],
    minConfidence: 80,
  },
  {
    label: 'Mask exposed PII fields',
    prompt: 'Mask all unredacted PII such as SSNs and sensitive IDs',
    issueTypes: ['pii'],
    minConfidence: 75,
  },
  {
    label: 'Impute missing & fix outliers',
    prompt: 'Impute missing values and correct statistical numeric outliers',
    issueTypes: ['missing', 'outlier'],
    minConfidence: 70,
  },
];

const PROMPT_INTENT_MAP: Array<{ keywords: string[]; types: IssueType[]; title: string }> = [
  {
    keywords: ['phone', 'date', 'iso', 'format', 'currency', 'standardize'],
    types: ['format'],
    title: 'Format Standardization',
  },
  {
    keywords: ['email', 'typo', 'spell', 'domain', 'gmail'],
    types: ['typo'],
    title: 'Typo & Domain Repair',
  },
  {
    keywords: ['case', 'casing', 'trim', 'whitespace', 'space', 'capital'],
    types: ['casing'],
    title: 'Whitespace & Casing Normalization',
  },
  {
    keywords: ['pii', 'ssn', 'mask', 'privacy', 'redact', 'security'],
    types: ['pii'],
    title: 'PII Redaction & Masking',
  },
  {
    keywords: ['missing', 'null', 'empty', 'impute', 'fill'],
    types: ['missing'],
    title: 'Smart Missing Value Imputation',
  },
  {
    keywords: ['outlier', 'anomaly', 'negative', 'extreme'],
    types: ['outlier'],
    title: 'Outlier Stabilization',
  },
  {
    keywords: ['duplicate', 'dedup', 'merge', 'repeat'],
    types: ['duplicate'],
    title: 'Duplicate Resolution',
  },
];

export function matchPromptToIssues(dataset: Dataset, promptText: string): {
  title: string;
  matchingIssues: CellIssue[];
} {
  const normalized = promptText.toLowerCase().trim();
  const pending = dataset.issues.filter((i) => i.status === 'pending');

  if (
    normalized.includes('all') ||
    normalized.includes('auto-clean') ||
    normalized.includes('everything')
  ) {
    const thresholdMatch = normalized.match(/(\d{2,3})\s*%/);
    const minConf = thresholdMatch ? Number(thresholdMatch[1]) : 85;
    return {
      title: `AI Auto-Clean (>= ${minConf}% confidence)`,
      matchingIssues: pending.filter((i) => i.confidence >= minConf),
    };
  }

  const matchedTypes = new Set<IssueType>();
  const matchedTitles: string[] = [];

  for (const intent of PROMPT_INTENT_MAP) {
    if (intent.keywords.some((kw) => normalized.includes(kw))) {
      intent.types.forEach((t) => matchedTypes.add(t));
      matchedTitles.push(intent.title);
    }
  }

  if (matchedTypes.size === 0) {
    return {
      title: 'AI Smart Clean (>= 88% confidence)',
      matchingIssues: pending.filter((i) => i.confidence >= 88),
    };
  }

  return {
    title: matchedTitles.join(' + '),
    matchingIssues: pending.filter((i) => matchedTypes.has(i.issueType)),
  };
}

/**
 * Applies a batch of CellIssues cleanly to a dataset and produces an immutable AuditEntry
 * with rollback snapshots.
 */
export function applyIssueBatchToDataset(
  dataset: Dataset,
  issuesToApply: CellIssue[],
  actor: AuditEntry['actor'],
  actionTitle: string,
  description: string
): Dataset {
  if (issuesToApply.length === 0) return dataset;

  const scoreBefore = computeDatasetMetrics(dataset).qualityScore;
  const targetMap = new Map(issuesToApply.map((i) => [i.id, i]));
  const snapshots: AuditSnapshotItem[] = [];

  const updatedRows = dataset.rows.map((row) => {
    const rowIssues = issuesToApply.filter((i) => i.rowId === row.id);
    if (rowIssues.length === 0) return row;

    const nextCells = { ...row.cells };
    for (const issue of rowIssues) {
      snapshots.push({
        issueId: issue.id,
        rowId: row.id,
        column: issue.column,
        previousCellValue: row.cells[issue.column] ?? '',
        previousStatus: issue.status,
        previousAppliedValue: issue.appliedValue,
      });
      nextCells[issue.column] = issue.suggestedValue;
    }

    return { ...row, cells: nextCells };
  });

  const updatedIssues = dataset.issues.map((issue) => {
    if (!targetMap.has(issue.id)) return issue;
    return {
      ...issue,
      status: 'accepted' as const,
      appliedValue: issue.suggestedValue,
    };
  });

  const tempDataset: Dataset = {
    ...dataset,
    rows: updatedRows,
    issues: updatedIssues,
  };
  const scoreAfter = computeDatasetMetrics(tempDataset).qualityScore;

  const newEntry: AuditEntry = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    actor,
    actionTitle,
    description,
    affectedCount: snapshots.length,
    qualityScoreBefore: scoreBefore,
    qualityScoreAfter: scoreAfter,
    rolledBack: false,
    snapshots,
  };

  return {
    ...tempDataset,
    auditLog: [newEntry, ...dataset.auditLog],
  };
}
