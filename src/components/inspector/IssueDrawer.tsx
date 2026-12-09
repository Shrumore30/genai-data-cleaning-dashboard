import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { CellIssue } from '../../types/cleaning';
import { ISSUE_TYPE_LABELS } from '../../utils/dataProfiler';

interface IssueDrawerProps {
  issue: CellIssue | null;
  currentCellValue: string;
  onClose: () => void;
  onAccept: (issueId: string, customValue?: string) => void;
  onReject: (issueId: string) => void;
}

export const IssueDrawer: React.FC<IssueDrawerProps> = ({
  issue,
  currentCellValue,
  onClose,
  onAccept,
  onReject,
}) => {
  const [customValue, setCustomValue] = useState('');

  useEffect(() => {
    if (issue) {
      setCustomValue(issue.suggestedValue);
    }
  }, [issue]);

  if (!issue) return null;

  const severityBadge =
    issue.severity === 'high'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : issue.severity === 'medium'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-indigo-50 text-indigo-700 border-indigo-200';

  return (
    <aside className="w-full shrink-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:w-96">
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-indigo-600">
              {issue.column}
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${severityBadge}`}
            >
              {issue.severity}
            </span>
          </div>
          <h4 className="mt-1 text-sm font-semibold text-slate-900">
            {ISSUE_TYPE_LABELS[issue.issueType]}
          </h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* GenAI Reasoning */}
      <div className="mt-4 rounded-lg border border-indigo-100 bg-indigo-50/60 p-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            GenAI Diagnostic Reasoning
          </span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-indigo-700 shadow-sm tabular-nums">
            {issue.confidence}% confidence
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-indigo-950/80">
          {issue.aiReasoning}
        </p>
      </div>

      {/* Raw vs Current vs Proposed */}
      <div className="mt-4 space-y-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Original Raw Value
          </span>
          <div className="mt-1 rounded-lg border border-rose-200 bg-rose-50/50 px-3 py-2 font-mono text-xs text-rose-800">
            {issue.originalValue || '(empty)'}
          </div>
        </div>

        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Current Cell Value
          </span>
          <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800">
            {currentCellValue || '(empty)'}
          </div>
        </div>

        <div>
          <label
            htmlFor="custom-clean-input"
            className="text-[11px] font-semibold uppercase tracking-wider text-slate-400"
          >
            Clean Value (Editable)
          </label>
          <input
            id="custom-clean-input"
            type="text"
            value={customValue}
            onChange={(e) => setCustomValue(e.target.value)}
            className="mt-1 w-full rounded-lg border border-emerald-300 bg-emerald-50/30 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onAccept(issue.id, customValue)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
        >
          <Check className="h-3.5 w-3.5" />
          {customValue === issue.suggestedValue ? 'Accept AI Fix' : 'Apply Custom Fix'}
        </button>
        <button
          type="button"
          onClick={() => onReject(issue.id)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          <XCircle className="h-3.5 w-3.5 text-slate-500" />
          Keep Raw
        </button>
      </div>

      {issue.status !== 'pending' && (
        <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          Status: <span className="font-semibold capitalize">{issue.status}</span>
        </div>
      )}
    </aside>
  );
};
