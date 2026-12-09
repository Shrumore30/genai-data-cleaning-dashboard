import React from 'react';
import { ArrowRight, History, RotateCcw } from 'lucide-react';
import { AuditEntry } from '../../types/cleaning';

interface AuditLogViewProps {
  entries: AuditEntry[];
  onRollback: (auditId: string) => void;
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({
  entries,
  onRollback,
}) => {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <div className="rounded-full bg-slate-100 p-3 text-slate-500">
          <History className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          No Transformations Recorded Yet
        </h3>
        <p className="mt-1 max-w-md text-xs text-slate-500">
          Accept suggestions in the Data Inspector, execute a rule in AI Rules, or run AI Auto-Clean to see reversible audit snapshots here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => (
        <div
          key={entry.id}
          className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 shadow-sm ${
            entry.rolledBack
              ? 'border-slate-200 bg-slate-50/80 opacity-65'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                {entry.actor}
              </span>
              <span className="font-mono text-xs text-slate-400">
                {entry.timestamp}
              </span>
              <span className="text-sm font-semibold text-slate-900">
                {entry.actionTitle}
              </span>
              {entry.rolledBack && (
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                  Rolled Back
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600">{entry.description}</p>
            <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
              <span>{entry.affectedCount} cell(s)</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                Score: {entry.qualityScoreBefore}%
                <ArrowRight className="h-3 w-3" />
                <strong className="text-emerald-700">
                  {entry.qualityScoreAfter}%
                </strong>
              </span>
            </div>
          </div>

          {!entry.rolledBack && (
            <button
              type="button"
              onClick={() => onRollback(entry.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo Action
            </button>
          )}
        </div>
      ))}
    </div>
  );
};
