import React from 'react';
import { Eye, EyeOff, Filter, Search } from 'lucide-react';
import {
  InspectorFilters,
  IssueSeverity,
  IssueStatus,
  IssueType,
} from '../../types/cleaning';
import { ISSUE_TYPE_LABELS } from '../../utils/dataProfiler';

interface FilterBarProps {
  filters: InspectorFilters;
  totalRows: number;
  visibleRows: number;
  onChange: (next: InspectorFilters) => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  totalRows,
  visibleRows,
  onChange,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search cell values or suggestions..."
            className="w-60 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Filter className="h-3.5 w-3.5" />
        </div>

        <select
          value={filters.issueType}
          onChange={(e) =>
            onChange({ ...filters, issueType: e.target.value as IssueType | 'all' })
          }
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">All Issue Types</option>
          {Object.entries(ISSUE_TYPE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={filters.severity}
          onChange={(e) =>
            onChange({
              ...filters,
              severity: e.target.value as IssueSeverity | 'all',
            })
          }
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">All Severities</option>
          <option value="high">High Severity</option>
          <option value="medium">Medium Severity</option>
          <option value="low">Low Severity</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) =>
            onChange({ ...filters, status: e.target.value as IssueStatus | 'all' })
          }
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending Review</option>
          <option value="accepted">Cleaned / Accepted</option>
          <option value="rejected">Dismissed</option>
        </select>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
          <input
            type="checkbox"
            checked={filters.onlyFlaggedRows}
            onChange={(e) =>
              onChange({ ...filters, onlyFlaggedRows: e.target.checked })
            }
            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Flagged rows only
        </label>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-500 tabular-nums">
          Showing {visibleRows} of {totalRows} rows
        </span>
        <button
          type="button"
          onClick={() => onChange({ ...filters, showDiffs: !filters.showDiffs })}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            filters.showDiffs
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          {filters.showDiffs ? (
            <Eye className="h-3.5 w-3.5" />
          ) : (
            <EyeOff className="h-3.5 w-3.5" />
          )}
          Inline AI Diffs
        </button>
      </div>
    </div>
  );
};
