import React from 'react';
import { Play, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Dataset } from '../../types/cleaning';
import { ISSUE_TYPE_LABELS } from '../../utils/dataProfiler';

interface RulesPipelineProps {
  dataset: Dataset;
  confidenceThreshold: number;
  onChangeThreshold: (val: number) => void;
  onToggleRule: (ruleId: string) => void;
  onRunRule: (ruleId: string) => void;
  onRunAutoClean: () => void;
}

export const RulesPipeline: React.FC<RulesPipelineProps> = ({
  dataset,
  confidenceThreshold,
  onChangeThreshold,
  onToggleRule,
  onRunRule,
  onRunAutoClean,
}) => {
  const enabledTypes = new Set(
    dataset.rules.filter((r) => r.enabled).map((r) => r.issueType)
  );
  const autoCleanReadyCount = dataset.issues.filter(
    (i) =>
      i.status === 'pending' &&
      i.confidence >= confidenceThreshold &&
      (enabledTypes.size === 0 || enabledTypes.has(i.issueType))
  ).length;

  return (
    <div className="space-y-5">
      {/* Confidence Threshold Control */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              AI Auto-Clean Confidence Threshold
            </h3>
            <p className="text-xs text-slate-500">
              Only suggestions meeting or exceeding this threshold run during Auto-Clean.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={70}
              max={99}
              value={confidenceThreshold}
              onChange={(e) => onChangeThreshold(Number(e.target.value))}
              className="w-40 accent-indigo-600"
            />
            <span className="w-12 rounded-md bg-indigo-50 px-2 py-1 text-center font-mono text-xs font-semibold text-indigo-700 tabular-nums">
              {confidenceThreshold}%
            </span>
          </div>

          <button
            type="button"
            disabled={autoCleanReadyCount === 0}
            onClick={onRunAutoClean}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Run Enabled Rules ({autoCleanReadyCount} cells)
          </button>
        </div>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {dataset.rules.map((rule) => {
          const pendingMatches = dataset.issues.filter(
            (i) =>
              i.status === 'pending' &&
              i.issueType === rule.issueType &&
              (rule.targetColumns.length === 0 ||
                rule.targetColumns.includes(i.column)) &&
              i.confidence >= rule.defaultConfidenceThreshold
          ).length;

          return (
            <div
              key={rule.id}
              className={`flex flex-col justify-between rounded-xl border p-5 shadow-sm transition-all ${
                rule.enabled
                  ? 'border-slate-200 bg-white'
                  : 'border-slate-200/70 bg-slate-50/70 opacity-80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                        {ISSUE_TYPE_LABELS[rule.issueType]}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        Min {rule.defaultConfidenceThreshold}% conf.
                      </span>
                    </div>
                    <h4 className="mt-2 text-sm font-semibold text-slate-900">
                      {rule.name}
                    </h4>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    onClick={() => onToggleRule(rule.id)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      rule.enabled ? 'bg-indigo-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        rule.enabled ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {rule.description}
                </p>

                {rule.targetColumns.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {rule.targetColumns.map((col) => (
                      <span
                        key={col}
                        className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600"
                      >
                        {col}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500 tabular-nums">
                  {pendingMatches > 0
                    ? `${pendingMatches} pending match(es)`
                    : 'All matches resolved'}
                </span>
                <button
                  type="button"
                  disabled={pendingMatches === 0}
                  onClick={() => onRunRule(rule.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Play className="h-3 w-3" />
                  Apply Rule
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
