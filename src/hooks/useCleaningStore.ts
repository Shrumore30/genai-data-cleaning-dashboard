import { useCallback, useMemo, useState } from 'react';
import { INITIAL_DATASETS } from '../data/mockDatasets';
import {
  AuditEntry,
  CellIssue,
  Dataset,
  InspectorFilters,
  NavTab,
} from '../types/cleaning';
import { applyIssueBatchToDataset, matchPromptToIssues } from '../utils/aiSimulator';
import { buildProfiledDatasetFromCsv, computeDatasetMetrics } from '../utils/dataProfiler';

const DEFAULT_FILTERS: InspectorFilters = {
  search: '',
  issueType: 'all',
  severity: 'all',
  status: 'all',
  onlyFlaggedRows: false,
  showDiffs: true,
};

export function useCleaningStore() {
  const [datasets, setDatasets] = useState<Dataset[]>(INITIAL_DATASETS);
  const [activeDatasetId, setActiveDatasetId] = useState<string>(INITIAL_DATASETS[0].id);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [filters, setFilters] = useState<InspectorFilters>(DEFAULT_FILTERS);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(90);
  const [isAutoCleaning, setIsAutoCleaning] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) ?? datasets[0],
    [datasets, activeDatasetId]
  );

  const metrics = useMemo(() => computeDatasetMetrics(activeDataset), [activeDataset]);

  const updateActiveDataset = useCallback(
    (updater: (dataset: Dataset) => Dataset) => {
      setDatasets((prev) =>
        prev.map((d) => (d.id === activeDataset.id ? updater(d) : d))
      );
    },
    [activeDataset.id]
  );

  const selectDataset = useCallback((id: string) => {
    setActiveDatasetId(id);
    setSelectedIssueId(null);
    setFilters(DEFAULT_FILTERS);
  }, []);

  const acceptIssue = useCallback(
    (issueId: string, customValue?: string) => {
      const target = activeDataset.issues.find((i) => i.id === issueId);
      if (!target) return;

      const finalIssue: CellIssue =
        customValue !== undefined ? { ...target, suggestedValue: customValue } : target;

      updateActiveDataset((dataset) =>
        applyIssueBatchToDataset(
          dataset,
          [finalIssue],
          'Manual Review',
          `Cleaned ${finalIssue.column}`,
          `Updated "${finalIssue.originalValue}" -> "${finalIssue.suggestedValue}" in column ${finalIssue.column}.`
        )
      );
      showToast(`Applied clean value for ${target.column}`);
    },
    [activeDataset.issues, showToast, updateActiveDataset]
  );

  const rejectIssue = useCallback(
    (issueId: string) => {
      const target = activeDataset.issues.find((i) => i.id === issueId);
      if (!target) return;

      updateActiveDataset((dataset) => {
        const scoreBefore = computeDatasetMetrics(dataset).qualityScore;
        const nextIssues = dataset.issues.map((i) =>
          i.id === issueId ? { ...i, status: 'rejected' as const } : i
        );
        const nextDataset: Dataset = { ...dataset, issues: nextIssues };
        const scoreAfter = computeDatasetMetrics(nextDataset).qualityScore;

        const entry: AuditEntry = {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          actor: 'Manual Review',
          actionTitle: `Dismissed suggestion in ${target.column}`,
          description: `Kept original value "${target.originalValue}" and marked suggestion as rejected.`,
          affectedCount: 1,
          qualityScoreBefore: scoreBefore,
          qualityScoreAfter: scoreAfter,
          rolledBack: false,
          snapshots: [
            {
              issueId: target.id,
              rowId: target.rowId,
              column: target.column,
              previousCellValue:
                dataset.rows.find((r) => r.id === target.rowId)?.cells[target.column] ?? '',
              previousStatus: target.status,
              previousAppliedValue: target.appliedValue,
            },
          ],
        };

        return {
          ...nextDataset,
          auditLog: [entry, ...dataset.auditLog],
        };
      });
      showToast(`Kept original value in ${target.column}`);
    },
    [activeDataset.issues, showToast, updateActiveDataset]
  );

  const runAutoClean = useCallback(
    (thresholdOverride?: number) => {
      const threshold = thresholdOverride ?? confidenceThreshold;
      const enabledTypes = new Set(
        activeDataset.rules.filter((r) => r.enabled).map((r) => r.issueType)
      );

      const candidates = activeDataset.issues.filter(
        (i) =>
          i.status === 'pending' &&
          i.confidence >= threshold &&
          (enabledTypes.size === 0 || enabledTypes.has(i.issueType))
      );

      if (candidates.length === 0) {
        showToast(`No pending issues match enabled rules at >=${threshold}% confidence.`);
        return;
      }

      setIsAutoCleaning(true);
      window.setTimeout(() => {
        updateActiveDataset((dataset) =>
          applyIssueBatchToDataset(
            dataset,
            candidates,
            'AI Auto-Clean',
            `Auto-Cleaned ${candidates.length} cells (>=${threshold}%)`,
            `Applied enabled GenAI cleaning rules across ${candidates.length} high-confidence cells.`
          )
        );
        setIsAutoCleaning(false);
        showToast(`AI Auto-Clean resolved ${candidates.length} issues!`);
      }, 650);
    },
    [activeDataset.issues, activeDataset.rules, confidenceThreshold, showToast, updateActiveDataset]
  );

  const runSingleRule = useCallback(
    (ruleId: string) => {
      const rule = activeDataset.rules.find((r) => r.id === ruleId);
      if (!rule) return;

      const matching = activeDataset.issues.filter(
        (i) =>
          i.status === 'pending' &&
          i.issueType === rule.issueType &&
          (rule.targetColumns.length === 0 || rule.targetColumns.includes(i.column)) &&
          i.confidence >= rule.defaultConfidenceThreshold
      );

      if (matching.length === 0) {
        showToast(`Rule "${rule.name}" has 0 remaining pending matches.`);
        return;
      }

      updateActiveDataset((dataset) =>
        applyIssueBatchToDataset(
          dataset,
          matching,
          'Rule Batch',
          `Executed rule: ${rule.name}`,
          `Applied ${matching.length} fixes matching ${rule.name} (>=${rule.defaultConfidenceThreshold}% confidence).`
        )
      );
      showToast(`Applied "${rule.name}" to ${matching.length} cells`);
    },
    [activeDataset.issues, activeDataset.rules, showToast, updateActiveDataset]
  );

  const toggleRule = useCallback(
    (ruleId: string) => {
      updateActiveDataset((dataset) => ({
        ...dataset,
        rules: dataset.rules.map((r) =>
          r.id === ruleId ? { ...r, enabled: !r.enabled } : r
        ),
      }));
    },
    [updateActiveDataset]
  );

  const runCopilotPrompt = useCallback(
    (promptText: string) => {
      const { title, matchingIssues } = matchPromptToIssues(activeDataset, promptText);
      if (matchingIssues.length === 0) {
        showToast('AI Copilot found no remaining pending cells matching that instruction.');
        return 0;
      }

      updateActiveDataset((dataset) =>
        applyIssueBatchToDataset(
          dataset,
          matchingIssues,
          'AI Copilot',
          title,
          `Prompt: "${promptText}" — resolved ${matchingIssues.length} cells.`
        )
      );
      showToast(`AI Copilot applied "${title}" (${matchingIssues.length} cells)`);
      return matchingIssues.length;
    },
    [activeDataset, showToast, updateActiveDataset]
  );

  const rollbackAuditEntry = useCallback(
    (auditId: string) => {
      updateActiveDataset((dataset) => {
        const entry = dataset.auditLog.find((a) => a.id === auditId);
        if (!entry || entry.rolledBack) return dataset;

        const snapshotByRow = new Map<string, typeof entry.snapshots>();
        for (const snap of entry.snapshots) {
          const list = snapshotByRow.get(snap.rowId) ?? [];
          list.push(snap);
          snapshotByRow.set(snap.rowId, list);
        }

        const snapshotByIssue = new Map(entry.snapshots.map((s) => [s.issueId, s]));

        const restoredRows = dataset.rows.map((row) => {
          const snaps = snapshotByRow.get(row.id);
          if (!snaps) return row;
          const nextCells = { ...row.cells };
          for (const snap of snaps) {
            nextCells[snap.column] = snap.previousCellValue;
          }
          return { ...row, cells: nextCells };
        });

        const restoredIssues = dataset.issues.map((issue) => {
          const snap = snapshotByIssue.get(issue.id);
          if (!snap) return issue;
          return {
            ...issue,
            status: snap.previousStatus,
            appliedValue: snap.previousAppliedValue,
          };
        });

        return {
          ...dataset,
          rows: restoredRows,
          issues: restoredIssues,
          auditLog: dataset.auditLog.map((a) =>
            a.id === auditId ? { ...a, rolledBack: true } : a
          ),
        };
      });
      showToast('Rolled back transformation cleanly.');
    },
    [showToast, updateActiveDataset]
  );

  const resetActiveDataset = useCallback(() => {
    const original = INITIAL_DATASETS.find((d) => d.id === activeDataset.id);
    if (!original) return;
    setDatasets((prev) => prev.map((d) => (d.id === original.id ? original : d)));
    setSelectedIssueId(null);
    showToast(`Reset "${original.name}" to raw ingested state.`);
  }, [activeDataset.id, showToast]);

  const uploadCsvFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result ?? '');
          const newDataset = buildProfiledDatasetFromCsv(file.name, text);
          setDatasets((prev) => [newDataset, ...prev]);
          setActiveDatasetId(newDataset.id);
          setSelectedIssueId(null);
          setActiveTab('overview');
          showToast(
            `Profiled "${file.name}": ${newDataset.issues.length} potential issues detected.`
          );
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Unable to parse CSV file.'
          );
        }
      };
      reader.readAsText(file);
    },
    [showToast]
  );

  return {
    datasets,
    activeDataset,
    metrics,
    activeTab,
    setActiveTab,
    filters,
    setFilters,
    selectedIssueId,
    setSelectedIssueId,
    confidenceThreshold,
    setConfidenceThreshold,
    isAutoCleaning,
    toastMessage,
    selectDataset,
    acceptIssue,
    rejectIssue,
    runAutoClean,
    runSingleRule,
    toggleRule,
    runCopilotPrompt,
    rollbackAuditEntry,
    resetActiveDataset,
    uploadCsvFile,
  };
}
