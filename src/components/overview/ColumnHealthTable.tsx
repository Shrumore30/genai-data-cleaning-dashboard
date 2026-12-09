import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ColumnHealthMetric, IssueType } from '../../types/cleaning';
import { ISSUE_TYPE_LABELS } from '../../utils/dataProfiler';

interface ColumnHealthTableProps {
  columns: ColumnHealthMetric[];
  onFilterByIssueType: (type: IssueType) => void;
}

export const ColumnHealthTable: React.FC<ColumnHealthTableProps> = ({
  columns,
  onFilterByIssueType,
}) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Column-Level Health Matrix
          </h3>
          <p className="text-xs text-slate-500">
            Completeness, schema validity, and dominant anomaly per column
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3">Column</th>
              <th className="px-5 py-3">Completeness</th>
              <th className="px-5 py-3">Validity</th>
              <th className="px-5 py-3">Open Issues</th>
              <th className="px-5 py-3">Cleaned</th>
              <th className="px-5 py-3">Dominant Defect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {columns.map((col) => {
              const barColor =
                col.validityPct >= 90
                  ? 'bg-emerald-500'
                  : col.validityPct >= 70
                  ? 'bg-amber-500'
                  : 'bg-rose-500';

              return (
                <tr key={col.column} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                    {col.column}
                  </td>
                  <td className="px-5 py-3 tabular-nums text-xs text-slate-600">
                    {col.completenessPct}%
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${col.validityPct}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-slate-700 tabular-nums">
                        {col.validityPct}%
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3 tabular-nums">
                    {col.pendingIssues > 0 ? (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                        {col.pendingIssues}
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        0
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600 tabular-nums">
                    {col.resolvedIssues}
                  </td>
                  <td className="px-5 py-3">
                    {col.dominantIssue === 'none' ? (
                      <span className="text-xs text-emerald-600 font-medium">Healthy</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onFilterByIssueType(col.dominantIssue as IssueType)}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        {ISSUE_TYPE_LABELS[col.dominantIssue]}
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
