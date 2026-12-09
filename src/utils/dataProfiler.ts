import {
  CellIssue,
  CleaningRule,
  ColumnHealthMetric,
  DataRow,
  Dataset,
  DatasetMetrics,
  IssueSeverity,
  IssueType,
  QualityTrendPoint,
} from '../types/cleaning';

export const ISSUE_TYPE_LABELS: Record<IssueType, string> = {
  missing: 'Missing Value',
  format: 'Format Mismatch',
  duplicate: 'Duplicate Record',
  outlier: 'Numeric Outlier',
  casing: 'Whitespace / Case',
  pii: 'Unmasked PII',
  typo: 'Domain / Typo',
};

const SEVERITY_COLORS: Record<IssueSeverity, string> = {
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#6366f1',
};

const SEVERITY_WEIGHT: Record<IssueSeverity, number> = {
  high: 2.2,
  medium: 1.3,
  low: 0.7,
};

/**
 * Computes real-time quality KPIs, column health matrix, and Recharts data
 * directly from the active dataset's rows, issues, and audit history.
 */
export function computeDatasetMetrics(dataset: Dataset): DatasetMetrics {
  const totalRows = dataset.rows.length;
  const totalCols = dataset.columns.length;
  const totalCells = Math.max(1, totalRows * totalCols);

  const pending = dataset.issues.filter((i) => i.status === 'pending');
  const accepted = dataset.issues.filter((i) => i.status === 'accepted');
  const rejected = dataset.issues.filter((i) => i.status === 'rejected');

  const weightedPendingPenalty = pending.reduce(
    (sum, issue) => sum + SEVERITY_WEIGHT[issue.severity],
    0
  );
  const qualityScore = Math.max(
    12,
    Math.min(100, Math.round((1 - weightedPendingPenalty / (totalCells * 0.42)) * 100))
  );

  const missingPending = pending.filter((i) => i.issueType === 'missing').length;
  const duplicatePending = pending.filter((i) => i.issueType === 'duplicate').length;

  const completenessScore = Math.max(
    0,
    Math.min(100, Math.round(((totalCells - missingPending) / totalCells) * 100))
  );
  const validityScore = Math.max(
    0,
    Math.min(100, Math.round(((totalCells - pending.length) / totalCells) * 100))
  );
  const uniquenessScore = Math.max(
    0,
    Math.min(100, Math.round(((Math.max(1, totalRows) - duplicatePending) / Math.max(1, totalRows)) * 100))
  );

  const autoFixableCount = pending.filter((i) => i.confidence >= 85).length;
  const autoFixablePct =
    pending.length === 0 ? 100 : Math.round((autoFixableCount / pending.length) * 100);

  const issueTypes: IssueType[] = [
    'format',
    'missing',
    'typo',
    'casing',
    'duplicate',
    'outlier',
    'pii',
  ];

  const issueTypeBreakdown = issueTypes
    .map((type) => ({
      type: ISSUE_TYPE_LABELS[type],
      key: type,
      pending: dataset.issues.filter((i) => i.issueType === type && i.status === 'pending').length,
      resolved: dataset.issues.filter((i) => i.issueType === type && i.status === 'accepted').length,
    }))
    .filter((item) => item.pending > 0 || item.resolved > 0);

  const severities: IssueSeverity[] = ['high', 'medium', 'low'];
  const severityBreakdown = severities
    .map((sev) => ({
      name: sev.charAt(0).toUpperCase() + sev.slice(1),
      severity: sev,
      value: pending.filter((i) => i.severity === sev).length,
      color: SEVERITY_COLORS[sev],
    }))
    .filter((s) => s.value > 0);

  const columnHealth: ColumnHealthMetric[] = dataset.columns.map((column) => {
    const colIssues = dataset.issues.filter((i) => i.column === column);
    const colPending = colIssues.filter((i) => i.status === 'pending');
    const colAccepted = colIssues.filter((i) => i.status === 'accepted');
    const colMissing = colPending.filter((i) => i.issueType === 'missing').length;

    const completenessPct = Math.max(
      0,
      Math.round(((Math.max(1, totalRows) - colMissing) / Math.max(1, totalRows)) * 100)
    );
    const validityPct = Math.max(
      0,
      Math.round(((Math.max(1, totalRows) - colPending.length) / Math.max(1, totalRows)) * 100)
    );

    const countsByType = new Map<IssueType, number>();
    for (const issue of colPending) {
      countsByType.set(issue.issueType, (countsByType.get(issue.issueType) ?? 0) + 1);
    }

    let dominantIssue: IssueType | 'none' = 'none';
    let maxCount = 0;
    countsByType.forEach((count, type) => {
      if (count > maxCount) {
        maxCount = count;
        dominantIssue = type;
      }
    });

    return {
      column,
      totalCells: totalRows,
      pendingIssues: colPending.length,
      resolvedIssues: colAccepted.length,
      completenessPct,
      validityPct,
      dominantIssue,
    };
  });

  const activeHistory = dataset.auditLog.filter((entry) => !entry.rolledBack).slice().reverse();
  const qualityTrend: QualityTrendPoint[] = [
    {
      step: 'Ingest',
      score: dataset.baselineScore,
      pendingIssues: dataset.issues.length,
    },
  ];

  let runningResolved = 0;
  activeHistory.forEach((entry, idx) => {
    runningResolved += entry.affectedCount;
    qualityTrend.push({
      step: `Pass ${idx + 1}`,
      score: entry.qualityScoreAfter,
      pendingIssues: Math.max(0, dataset.issues.length - runningResolved),
    });
  });

  if (qualityTrend.length === 1 || qualityTrend[qualityTrend.length - 1].score !== qualityScore) {
    qualityTrend.push({
      step: 'Live',
      score: qualityScore,
      pendingIssues: pending.length,
    });
  }

  return {
    qualityScore,
    completenessScore,
    validityScore,
    uniquenessScore,
    totalRows,
    totalCells,
    totalIssues: dataset.issues.length,
    pendingIssues: pending.length,
    acceptedIssues: accepted.length,
    rejectedIssues: rejected.length,
    autoFixableCount,
    autoFixablePct,
    issueTypeBreakdown,
    severityBreakdown,
    columnHealth,
    qualityTrend,
  };
}

/**
 * Parses raw CSV text into rows while respecting quoted fields and escaped quotes.
 */
export function parseCsvText(csvText: string): { columns: string[]; rows: DataRow[] } {
  const lines: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') i++;
      if (current.trim().length > 0) lines.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) lines.push(current);

  if (lines.length === 0) {
    throw new Error('CSV file appears to be empty.');
  }

  const splitRow = (line: string): string[] => {
    const cells: string[] = [];
    let field = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      const next = line[i + 1];
      if (ch === '"') {
        if (quoted && next === '"') {
          field += '"';
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (ch === ',' && !quoted) {
        cells.push(field);
        field = '';
      } else {
        field += ch;
      }
    }
    cells.push(field);
    return cells;
  };

  const rawHeaders = splitRow(lines[0]).map((h, idx) => h.trim() || `column_${idx + 1}`);
  const rows: DataRow[] = lines.slice(1, 251).map((line, idx) => {
    const values = splitRow(line);
    const cells: Record<string, string> = {};
    rawHeaders.forEach((col, colIdx) => {
      cells[col] = values[colIdx] ?? '';
    });
    return {
      id: `upload-row-${idx + 1}`,
      rowNumber: idx + 1,
      cells,
    };
  });

  return { columns: rawHeaders, rows };
}

const COMMON_EMAIL_TYPOS: Array<[RegExp, string]> = [
  [/@@+/g, '@'],
  [/@gmial\.com$/i, '@gmail.com'],
  [/@gmai\.com$/i, '@gmail.com'],
  [/@yaho\.com$/i, '@yahoo.com'],
  [/@hotmal\.com$/i, '@hotmail.com'],
  [/@outlok\.com$/i, '@outlook.com'],
];

/**
 * Profiles an uploaded CSV dataset in-browser to detect missing values,
 * whitespace/casing defects, email typos, phone formatting, duplicates, and outliers.
 */
export function buildProfiledDatasetFromCsv(fileName: string, csvText: string): Dataset {
  const { columns, rows } = parseCsvText(csvText);
  const issues: CellIssue[] = [];
  const seenSignatures = new Set<string>();
  let issueIdx = 1;

  const numericColMedians = new Map<string, { median: number; q1: number; q3: number }>();
  for (const col of columns) {
    const nums = rows
      .map((r) => Number(r.cells[col]?.replace(/[$,\s]/g, '')))
      .filter((n) => !Number.isNaN(n) && Number.isFinite(n))
      .sort((a, b) => a - b);

    if (nums.length >= Math.max(4, Math.floor(rows.length * 0.6))) {
      const mid = Math.floor(nums.length / 2);
      const median = nums[mid];
      const q1 = nums[Math.floor(nums.length * 0.25)];
      const q3 = nums[Math.floor(nums.length * 0.75)];
      numericColMedians.set(col, { median, q1, q3 });
    }
  }

  for (const row of rows) {
    const signature = columns.map((c) => row.cells[c].trim().toLowerCase()).join('|');
    if (seenSignatures.has(signature) && columns.length > 0) {
      issues.push({
        id: `up-iss-${issueIdx++}`,
        rowId: row.id,
        column: columns[0],
        originalValue: row.cells[columns[0]],
        suggestedValue: `[MERGE DUPLICATE #${row.rowNumber}]`,
        issueType: 'duplicate',
        severity: 'high',
        confidence: 95,
        aiReasoning: 'Exact row signature matches an earlier record in this CSV upload.',
        ruleId: 'rule-dedup',
        status: 'pending',
      });
    } else {
      seenSignatures.add(signature);
    }

    for (const col of columns) {
      const val = row.cells[col] ?? '';
      const trimmed = val.trim();
      const lowerCol = col.toLowerCase();

      if (trimmed === '' || /^(null|n\/a|na|undefined|-)$/i.test(trimmed)) {
        const stats = numericColMedians.get(col);
        issues.push({
          id: `up-iss-${issueIdx++}`,
          rowId: row.id,
          column: col,
          originalValue: val || '(empty)',
          suggestedValue: stats ? String(stats.median) : 'Unknown',
          issueType: 'missing',
          severity: 'high',
          confidence: stats ? 86 : 74,
          aiReasoning: stats
            ? `Missing numeric value; imputed with column median (${stats.median}).`
            : `Null or placeholder detected in "${col}"; suggested standard sentinel.`,
          ruleId: 'rule-impute',
          status: 'pending',
        });
        continue;
      }

      if (val !== trimmed || /\s{2,}/.test(trimmed)) {
        issues.push({
          id: `up-iss-${issueIdx++}`,
          rowId: row.id,
          column: col,
          originalValue: val,
          suggestedValue: trimmed.replace(/\s{2,}/g, ' '),
          issueType: 'casing',
          severity: 'low',
          confidence: 98,
          aiReasoning: 'Removed leading/trailing or redundant internal whitespace.',
          ruleId: 'rule-casing',
          status: 'pending',
        });
        continue;
      }

      if (lowerCol.includes('email') && trimmed.includes('@')) {
        let fixed = trimmed.toLowerCase();
        for (const [pattern, replacement] of COMMON_EMAIL_TYPOS) {
          fixed = fixed.replace(pattern, replacement);
        }
        if (fixed !== trimmed) {
          issues.push({
            id: `up-iss-${issueIdx++}`,
            rowId: row.id,
            column: col,
            originalValue: trimmed,
            suggestedValue: fixed,
            issueType: 'typo',
            severity: 'high',
            confidence: 96,
            aiReasoning: 'Corrected malformed email syntax or common provider domain typo.',
            ruleId: 'rule-email',
            status: 'pending',
          });
          continue;
        }
      }

      if (lowerCol.includes('phone') || lowerCol.includes('mobile')) {
        const digits = trimmed.replace(/\D/g, '');
        if (digits.length === 10 && !trimmed.startsWith('+1-')) {
          const formatted = `+1-${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
          issues.push({
            id: `up-iss-${issueIdx++}`,
            rowId: row.id,
            column: col,
            originalValue: trimmed,
            suggestedValue: formatted,
            issueType: 'format',
            severity: 'medium',
            confidence: 94,
            aiReasoning: 'Standardized 10-digit phone number to consistent +1-XXX-XXX-XXXX format.',
            ruleId: 'rule-phone',
            status: 'pending',
          });
          continue;
        }
      }

      const stats = numericColMedians.get(col);
      if (stats) {
        const num = Number(trimmed.replace(/[$,\s]/g, ''));
        const iqr = Math.max(1, stats.q3 - stats.q1);
        if (!Number.isNaN(num) && (num > stats.q3 + iqr * 3.5 || num < 0)) {
          issues.push({
            id: `up-iss-${issueIdx++}`,
            rowId: row.id,
            column: col,
            originalValue: trimmed,
            suggestedValue: String(stats.median),
            issueType: 'outlier',
            severity: 'high',
            confidence: 83,
            aiReasoning: `Detected statistical anomaly (${num}) outside expected distribution; median is ${stats.median}.`,
            ruleId: 'rule-outlier',
            status: 'pending',
          });
        }
      }
    }
  }

  const rules: CleaningRule[] = [
    {
      id: 'rule-email',
      name: 'Email Domain & Syntax Repair',
      description: 'Fixes misspelled domains and duplicate @ symbols.',
      issueType: 'typo',
      targetColumns: [],
      enabled: true,
      defaultConfidenceThreshold: 88,
      promptTemplate: 'Repair email domain typos and lowercase addresses',
    },
    {
      id: 'rule-phone',
      name: 'Phone & Date Format Normalization',
      description: 'Standardizes phone numbers and inconsistent temporal strings.',
      issueType: 'format',
      targetColumns: [],
      enabled: true,
      defaultConfidenceThreshold: 85,
      promptTemplate: 'Standardize phone numbers and date formats',
    },
    {
      id: 'rule-casing',
      name: 'Whitespace & Casing Trim',
      description: 'Trims extraneous whitespace and normalizes text capitalization.',
      issueType: 'casing',
      targetColumns: [],
      enabled: true,
      defaultConfidenceThreshold: 90,
      promptTemplate: 'Trim whitespace and normalize casing',
    },
    {
      id: 'rule-impute',
      name: 'Smart Null Imputation',
      description: 'Replaces missing cells with column median or domain sentinel.',
      issueType: 'missing',
      targetColumns: [],
      enabled: true,
      defaultConfidenceThreshold: 80,
      promptTemplate: 'Impute missing values',
    },
    {
      id: 'rule-outlier',
      name: 'Statistical Outlier Guard',
      description: 'Flags negative values or extreme IQR anomalies.',
      issueType: 'outlier',
      targetColumns: [],
      enabled: false,
      defaultConfidenceThreshold: 80,
      promptTemplate: 'Normalize extreme numeric outliers',
    },
    {
      id: 'rule-dedup',
      name: 'Duplicate Record Detection',
      description: 'Identifies repeated entity signatures for safe merging.',
      issueType: 'duplicate',
      targetColumns: [],
      enabled: true,
      defaultConfidenceThreshold: 90,
      promptTemplate: 'Flag and resolve duplicate records',
    },
  ];

  const tempDataset: Dataset = {
    id: `uploaded-${Date.now()}`,
    name: fileName.replace(/\.csv$/i, ''),
    fileName,
    domain: 'Custom CSV Upload',
    description: `Client-side profiled dataset (${rows.length} rows × ${columns.length} columns).`,
    uploadedAt: 'Just now',
    columns,
    rows,
    issues,
    rules,
    auditLog: [],
    baselineScore: 100,
  };

  const initialMetrics = computeDatasetMetrics(tempDataset);
  tempDataset.baselineScore = initialMetrics.qualityScore;
  return tempDataset;
}
