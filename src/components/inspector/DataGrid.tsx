import React, { useMemo } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import {
  CellIssue,
  Dataset,
  InspectorFilters,
} from '../../types/cleaning';
import { ISSUE_TYPE_LABELS } from '../../utils/dataProfiler';
import { filterDatasetRows } from '../../utils/rowFilters';

interface DataGridProps {
  dataset: Dataset;
  filters: InspectorFilters;
  selectedIssueId: string | null;
  onSelectIssue: (issueId: string) => void;
  onQuickAccept: (issueId: string) => void;
}

export const DataGrid: React.FC<DataGridProps> = ({
  dataset,
  filters,
  selectedIssueId,
  onSelectIssue,
  onQuickAccept,
}) => {
  const issueLookup = useMemo(() => {
    const map = new Map<string, CellIssue>();
    for (const issue of dataset.issues) {
      map.set(`${issue.rowId}::${issue.column}`, issue);
    }
    return map;
  }, [dataset.issues]);

  const filteredRows = useMemo(
    () => filterDatasetRows(dataset, filters),
    [dataset, filters]
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="sticky left-0 z-10 w-12 border-r border-slate-200 bg-slate-50 px-3 py-3 text-center">
                #
              </th>
              {dataset.columns.map((col) => (
                <th key={col} className="whitespace-nowrap px-4 py-3 font-mono">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={dataset.columns.length + 1}
                  className="px-6 py-12 text-center text-sm text-slate-500"
                >
                  No rows match the active filter criteria.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-3 py-2.5 text-center font-mono text-[11px] text-slate-400 tabular-nums">
                    {row.rowNumber}
                  </td>
                  {dataset.columns.map((col) => {
                    const value = row.cells[col] ?? '';
                    const issue = issueLookup.get(`${row.id}::${col}`);
                    const isSelected = issue && issue.id === selectedIssueId;

                    if (!issue) {
                      return (
                        <td
                          key={col}
                          className="max-w-[220px] truncate whitespace-nowrap px-4 py-2.5 font-mono text-slate-700"
                          title={value}
                        >
                          {value || <span className="italic text-slate-300">(empty)</span>}
                        </td>
                      );
                    }

                    const statusStyles =
                      issue.status === 'pending'
                        ? issue.severity === 'high'
                          ? 'bg-rose-50/90 ring-1 ring-inset ring-rose-200'
                          : issue.severity === 'medium'
                          ? 'bg-amber-50/90 ring-1 ring-inset ring-amber-200'
                          : 'bg-indigo-50/70 ring-1 ring-inset ring-indigo-200'
                        : issue.status === 'accepted'
                        ? 'bg-emerald-50/70 ring-1 ring-inset ring-emerald-200'
                        : 'bg-slate-50';

                    return (
                      <td
                        key={col}
                        onClick={() => onSelectIssue(issue.id)}
                        className={`group cursor-pointer whitespace-nowrap px-3 py-2 transition-all ${statusStyles} ${
                          isSelected ? 'ring-2 ring-inset ring-indigo-600' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            {filters.showDiffs && issue.status === 'pending' ? (
                              <div className="flex items-center gap-1.5 font-mono">
                                <span className="max-w-[110px] truncate text-rose-700 line-through decoration-rose-400">
                                  {value || '(empty)'}
                                </span>
                                <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />
                                <span className="max-w-[130px] truncate font-semibold text-emerald-700">
                                  {issue.suggestedValue}
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 font-mono">
                                <span
                                  className={`max-w-[180px] truncate ${
                                    issue.status === 'accepted'
                                      ? 'font-semibold text-emerald-800'
                                      : 'text-slate-800'
                                  }`}
                                >
                                  {value || <span className="italic text-rose-500">(empty)</span>}
                                </span>
                              </div>
                            )}

                            <div className="mt-0.5 flex items-center gap-1.5 text-[10px]">
                              <span className="font-medium text-slate-500">
                                {ISSUE_TYPE_LABELS[issue.issueType]}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="inline-flex items-center gap-0.5 font-medium text-indigo-600 tabular-nums">
                                <Sparkles className="h-2.5 w-2.5" />
                                {issue.confidence}%
                              </span>
                              {issue.status === 'accepted' && (
                                <span className="rounded bg-emerald-100 px-1 text-emerald-700">
                                  Cleaned
                                </span>
                              )}
                              {issue.status === 'rejected' && (
                                <span className="rounded bg-slate-200 px-1 text-slate-600">
                                  Kept raw
                                </span>
                              )}
                            </div>
                          </div>

                          {issue.status === 'pending' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onQuickAccept(issue.id);
                              }}
                              title="Accept AI suggestion"
                              className="rounded-md bg-white p-1 text-emerald-600 opacity-0 shadow-sm ring-1 ring-slate-200 transition-opacity hover:bg-emerald-600 hover:text-white group-hover:opacity-100"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
