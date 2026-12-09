import React, { useMemo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AuditLogView } from './components/audit/AuditLogView';
import { DataGrid } from './components/inspector/DataGrid';
import { FilterBar } from './components/inspector/FilterBar';
import { IssueDrawer } from './components/inspector/IssueDrawer';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { ColumnHealthTable } from './components/overview/ColumnHealthTable';
import { KpiCards } from './components/overview/KpiCards';
import { QualityCharts } from './components/overview/QualityCharts';
import { AiCopilotBar } from './components/rules/AiCopilotBar';
import { RulesPipeline } from './components/rules/RulesPipeline';
import { useCleaningStore } from './hooks/useCleaningStore';
import { IssueType } from './types/cleaning';
import { filterDatasetRows } from './utils/rowFilters';

export function App(): React.ReactElement {
  const {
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
  } = useCleaningStore();

  const selectedIssue = useMemo(
    () => activeDataset.issues.find((i) => i.id === selectedIssueId) ?? null,
    [activeDataset.issues, selectedIssueId]
  );

  const selectedCellValue = useMemo(() => {
    if (!selectedIssue) return '';
    const row = activeDataset.rows.find((r) => r.id === selectedIssue.rowId);
    return row?.cells[selectedIssue.column] ?? '';
  }, [activeDataset.rows, selectedIssue]);

  const visibleRowCount = useMemo(
    () => filterDatasetRows(activeDataset, filters).length,
    [activeDataset, filters]
  );

  const handleFilterByIssueType = (type: IssueType) => {
    setFilters({
      ...filters,
      issueType: type,
      status: 'pending',
      onlyFlaggedRows: true,
    });
    setActiveTab('inspector');
  };

  const handleInspectPending = () => {
    setFilters({
      ...filters,
      status: 'pending',
      onlyFlaggedRows: true,
    });
    setActiveTab('inspector');
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        datasets={datasets}
        activeDatasetId={activeDataset.id}
        activeTab={activeTab}
        pendingIssuesCount={metrics.pendingIssues}
        auditCount={activeDataset.auditLog.filter((a) => !a.rolledBack).length}
        onSelectDataset={selectDataset}
        onSelectTab={setActiveTab}
        onUploadCsv={uploadCsvFile}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          dataset={activeDataset}
          metrics={metrics}
          confidenceThreshold={confidenceThreshold}
          isAutoCleaning={isAutoCleaning}
          onRunAutoClean={() => runAutoClean()}
          onResetDataset={resetActiveDataset}
        />

        <main className="flex-1 space-y-5 p-6">
          {activeTab === 'overview' && (
            <>
              <KpiCards
                metrics={metrics}
                baselineScore={activeDataset.baselineScore}
                onInspectPending={handleInspectPending}
              />
              <AiCopilotBar
                dataset={activeDataset}
                onRunPrompt={runCopilotPrompt}
              />
              <QualityCharts metrics={metrics} />
              <ColumnHealthTable
                columns={metrics.columnHealth}
                onFilterByIssueType={handleFilterByIssueType}
              />
            </>
          )}

          {activeTab === 'inspector' && (
            <div className="space-y-4">
              <FilterBar
                filters={filters}
                totalRows={activeDataset.rows.length}
                visibleRows={visibleRowCount}
                onChange={setFilters}
              />

              <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
                <div className="min-w-0 flex-1">
                  <DataGrid
                    dataset={activeDataset}
                    filters={filters}
                    selectedIssueId={selectedIssueId}
                    onSelectIssue={setSelectedIssueId}
                    onQuickAccept={(id) => acceptIssue(id)}
                  />
                </div>

                {selectedIssue && (
                  <IssueDrawer
                    issue={selectedIssue}
                    currentCellValue={selectedCellValue}
                    onClose={() => setSelectedIssueId(null)}
                    onAccept={acceptIssue}
                    onReject={rejectIssue}
                  />
                )}
              </div>
            </div>
          )}

          {activeTab === 'rules' && (
            <div className="space-y-5">
              <AiCopilotBar
                dataset={activeDataset}
                onRunPrompt={runCopilotPrompt}
              />
              <RulesPipeline
                dataset={activeDataset}
                confidenceThreshold={confidenceThreshold}
                onChangeThreshold={setConfidenceThreshold}
                onToggleRule={toggleRule}
                onRunRule={runSingleRule}
                onRunAutoClean={() => runAutoClean()}
              />
            </div>
          )}

          {activeTab === 'audit' && (
            <AuditLogView
              entries={activeDataset.auditLog}
              onRollback={rollbackAuditEntry}
            />
          )}
        </main>
      </div>

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default App;
