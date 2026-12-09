import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DatasetMetrics } from '../../types/cleaning';

interface QualityChartsProps {
  metrics: DatasetMetrics;
}

export const QualityCharts: React.FC<QualityChartsProps> = ({ metrics }) => {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Quality Score Progression */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Quality Score Progression
          </h3>
          <p className="text-xs text-slate-500">
            Tracks health score improvement from raw ingest through AI cleaning passes
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={metrics.qualityTrend}
              margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="qualityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="step"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                unit="%"
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '0.5rem',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="score"
                name="Quality Score (%)"
                stroke="#4f46e5"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#qualityGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Issue Breakdown by Category */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Anomalies by Issue Category
          </h3>
          <p className="text-xs text-slate-500">
            Open vs. resolved cell defects across cleaning categories
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={metrics.issueTypeBreakdown}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                dataKey="type"
                type="category"
                width={108}
                tick={{ fontSize: 11, fill: '#334155' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '0.5rem',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="pending" name="Open" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
              <Bar dataKey="resolved" name="Cleaned" stackId="a" fill="#10b981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Severity Donut */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">Open Severity Mix</h3>
          <p className="text-xs text-slate-500">Remaining unresolved risk distribution</p>
        </div>
        {metrics.severityBreakdown.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-lg bg-emerald-50/60 text-center">
            <span className="text-sm font-semibold text-emerald-700">Zero Open Issues</span>
            <p className="mt-1 text-xs text-emerald-600">
              Dataset passed all active quality checks.
            </p>
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.severityBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {metrics.severityBreakdown.map((entry) => (
                    <Cell key={entry.severity} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '0.5rem',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};
