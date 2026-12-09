import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Dataset, DatasetMetrics } from '../../types/cleaning';
import { exportDatasetAsCsv, exportDatasetAsJson } from '../../utils/exportUtils';

interface HeaderProps {
  dataset: Dataset;
  metrics: DatasetMetrics;
  confidenceThreshold: number;
  isAutoCleaning: boolean;
  onRunAutoClean: () => void;
  onResetDataset: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  dataset,
  metrics,
  confidenceThreshold,
  isAutoCleaning,
  onRunAutoClean,
  onResetDataset,
}) => {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const scoreTone =
    metrics.qualityScore >= 90
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : metrics.qualityScore >= 70
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-rose-50 text-rose-700 border-rose-200';

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-3.5 backdrop-blur">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-lg font-semibold text-slate-900">{dataset.name}</h1>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
            {dataset.fileName}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${scoreTone}`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Quality Score: {metrics.qualityScore}%
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          {dataset.description} •{' '}
          <span className="font-medium text-slate-700">
            {metrics.totalRows} rows × {dataset.columns.length} columns
          </span>{' '}
          • Ingested {dataset.uploadedAt}
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        {dataset.auditLog.length > 0 && (
          <button
            type="button"
            onClick={onResetDataset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            title="Restore mock dataset to original dirty state"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
            Reset Mock
          </button>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => setExportMenuOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Export Data
          </button>
          {exportMenuOpen && (
            <div
              onMouseLeave={() => setExportMenuOpen(false)}
              className="absolute right-0 mt-1.5 w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
            >
              <button
                type="button"
                onClick={() => {
                  exportDatasetAsCsv(dataset);
                  setExportMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <span>Export as CSV</span>
                <span className="font-mono text-[10px] text-slate-400">.csv</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  exportDatasetAsJson(dataset);
                  setExportMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <span>Export as JSON</span>
                <span className="font-mono text-[10px] text-slate-400">.json</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={isAutoCleaning || metrics.pendingIssues === 0}
          onClick={onRunAutoClean}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isAutoCleaning ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Cleaning...
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              AI Auto-Clean (&ge;{confidenceThreshold}%)
            </>
          )}
        </button>
      </div>
    </header>
  );
};
