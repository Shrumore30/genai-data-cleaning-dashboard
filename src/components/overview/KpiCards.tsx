import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DatasetMetrics } from '../../types/cleaning';

interface KpiCardsProps {
  metrics: DatasetMetrics;
  baselineScore: number;
  onInspectPending: () => void;
}

export const KpiCards: React.FC<KpiCardsProps> = ({
  metrics,
  baselineScore,
  onInspectPending,
}) => {
  const scoreDelta = metrics.qualityScore - baselineScore;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Card 1: Overall Quality Score */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Data Quality Score
          </span>
          <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
            <ShieldCheck className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2.5">
          <span className="text-3xl font-bold text-slate-900 tabular-nums">
            {metrics.qualityScore}%
          </span>
          {scoreDelta > 0 ? (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 tabular-nums">
              +{scoreDelta}% improved
            </span>
          ) : (
            <span className="text-xs text-slate-500">Baseline: {baselineScore}%</span>
          )}
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-500"
            style={{ width: `${metrics.qualityScore}%` }}
          />
        </div>
      </div>

      {/* Card 2: Pending Issues */}
      <button
        type="button"
        onClick={onInspectPending}
        className="rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-indigo-300"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Open Anomalies
          </span>
          <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
            <AlertTriangle className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2.5">
          <span className="text-3xl font-bold text-slate-900 tabular-nums">
            {metrics.pendingIssues}
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            of {metrics.totalIssues} detected
          </span>
        </div>
        <p className="mt-3 text-xs font-medium text-indigo-600">
          Click to inspect flagged cells &rarr;
        </p>
      </button>

      {/* Card 3: Resolved Fixes */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Fixes Applied
          </span>
          <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2.5">
          <span className="text-3xl font-bold text-slate-900 tabular-nums">
            {metrics.acceptedIssues}
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            {metrics.rejectedIssues} dismissed
          </span>
        </div>
        <p className="mt-3 text-xs text-slate-500 tabular-nums">
          Completeness {metrics.completenessScore}% • Uniqueness {metrics.uniquenessScore}%
        </p>
      </div>

      {/* Card 4: AI Auto-Fixable */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            AI Auto-Fixable (&ge;85%)
          </span>
          <div className="rounded-lg bg-violet-50 p-2 text-violet-600">
            <Sparkles className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2.5">
          <span className="text-3xl font-bold text-slate-900 tabular-nums">
            {metrics.autoFixableCount}
          </span>
          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700 tabular-nums">
            {metrics.autoFixablePct}% of open
          </span>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Ready for one-click automated repair
        </p>
      </div>
    </div>
  );
};
