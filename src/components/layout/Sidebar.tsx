import React, { useRef } from 'react';
import {
  Activity,
  Database,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  Sparkles,
  Table2,
  Upload,
  Wand2,
} from 'lucide-react';
import { Dataset, NavTab } from '../../types/cleaning';

interface SidebarProps {
  datasets: Dataset[];
  activeDatasetId: string;
  activeTab: NavTab;
  pendingIssuesCount: number;
  auditCount: number;
  onSelectDataset: (id: string) => void;
  onSelectTab: (tab: NavTab) => void;
  onUploadCsv: (file: File) => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview & Quality', icon: LayoutDashboard },
  { id: 'inspector', label: 'Data Inspector & Diffs', icon: Table2 },
  { id: 'rules', label: 'AI Rules & Copilot', icon: Wand2 },
  { id: 'audit', label: 'Audit Log & Rollback', icon: History },
];

export const Sidebar: React.FC<SidebarProps> = ({
  datasets,
  activeDatasetId,
  activeTab,
  pendingIssuesCount,
  auditCount,
  onSelectDataset,
  onSelectTab,
  onUploadCsv,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadCsv(file);
      e.target.value = '';
    }
  };

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-slate-200 bg-slate-900 text-slate-100">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-400/30">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold tracking-tight text-white">
              RefineAI
            </span>
            <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-indigo-300">
              Studio
            </span>
          </div>
          <p className="text-xs text-slate-400">GenAI Data Cleaning</p>
        </div>
      </div>

      {/* Navigation */}
      <div className="px-3 py-4">
        <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'inspector' && pendingIssuesCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                      isActive
                        ? 'bg-indigo-500 text-white'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {pendingIssuesCount}
                  </span>
                )}
                {item.id === 'audit' && auditCount > 0 && (
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300 tabular-nums">
                    {auditCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Dataset Switcher */}
      <div className="flex-1 overflow-y-auto border-t border-slate-800 px-3 py-4">
        <div className="mb-2 flex items-center justify-between px-2.5">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Database className="h-3.5 w-3.5" />
            Datasets
          </span>
          <span className="text-[11px] text-slate-500">{datasets.length}</span>
        </div>

        <div className="space-y-1.5">
          {datasets.map((dataset) => {
            const isSelected = dataset.id === activeDatasetId;
            const openCount = dataset.issues.filter((i) => i.status === 'pending').length;
            return (
              <button
                key={dataset.id}
                type="button"
                onClick={() => onSelectDataset(dataset.id)}
                className={`w-full rounded-lg border px-3 py-2.5 text-left transition-all ${
                  isSelected
                    ? 'border-indigo-500/60 bg-slate-800/90 shadow-sm'
                    : 'border-transparent hover:border-slate-800 hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <FileSpreadsheet
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-indigo-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate text-sm font-medium text-slate-100">
                      {dataset.name}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                      openCount === 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {openCount === 0 ? 'Clean' : `${openCount} issues`}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between pl-6 text-xs text-slate-400">
                  <span className="truncate">{dataset.domain}</span>
                  <span className="tabular-nums">{dataset.rows.length} rows</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Local CSV Upload */}
      <div className="border-t border-slate-800 p-3">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-800/40 px-3 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-indigo-400 hover:bg-slate-800 hover:text-white"
        >
          <Upload className="h-4 w-4 text-indigo-400" />
          Upload Local CSV to Profile
        </button>

        <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-800/60 px-3 py-2 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            Local Profiler Engine
          </span>
          <span className="font-mono text-emerald-400">Offline Ready</span>
        </div>
      </div>
    </aside>
  );
};
