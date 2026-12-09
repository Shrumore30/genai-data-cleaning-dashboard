import React, { useMemo, useState } from 'react';
import { ArrowRight, Send, Sparkles } from 'lucide-react';
import { Dataset } from '../../types/cleaning';
import {
  COPILOT_QUICK_PROMPTS,
  matchPromptToIssues,
} from '../../utils/aiSimulator';

interface AiCopilotBarProps {
  dataset: Dataset;
  onRunPrompt: (prompt: string) => number;
}

export const AiCopilotBar: React.FC<AiCopilotBarProps> = ({
  dataset,
  onRunPrompt,
}) => {
  const [prompt, setPrompt] = useState('');

  const preview = useMemo(() => {
    if (!prompt.trim()) return null;
    return matchPromptToIssues(dataset, prompt);
  }, [dataset, prompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    onRunPrompt(prompt);
    setPrompt('');
  };

  return (
    <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/70 p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            GenAI Cleaning Copilot (Local Simulator)
          </h3>
          <p className="text-xs text-slate-500">
            Describe a transformation in plain English or pick a suggested instruction below.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap gap-2.5">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder='Try: "Standardize phone numbers and ISO dates" or "Mask exposed PII"'
          className="min-w-[260px] flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!prompt.trim()}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <Send className="h-3.5 w-3.5" />
          Apply Instruction
        </button>
      </form>

      {preview && (
        <div className="mt-2.5 flex items-center gap-2 text-xs text-indigo-800">
          <span className="font-semibold">Live Preview:</span>
          <span>
            {preview.title} — matches{' '}
            <strong className="tabular-nums">{preview.matchingIssues.length}</strong>{' '}
            pending cell(s)
          </span>
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap gap-2">
        {COPILOT_QUICK_PROMPTS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => setPrompt(item.prompt)}
            className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-white px-3 py-1 text-xs font-medium text-indigo-700 transition-colors hover:border-indigo-400 hover:bg-indigo-50"
          >
            {item.label}
            <ArrowRight className="h-3 w-3" />
          </button>
        ))}
      </div>
    </div>
  );
};
