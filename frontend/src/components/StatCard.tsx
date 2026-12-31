import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: React.ReactNode;
  accent?: 'navy' | 'emerald' | 'amber' | 'slate';
}

const ACCENT_STYLES = {
  navy: 'bg-navy-50 text-navy-800 border-navy-100',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  slate: 'bg-slate-100 text-slate-700 border-slate-200'
};

export function StatCard({ label, value, helper, icon, accent = 'navy' }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">{value}</p>
          {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
        </div>
        <div className={`p-2.5 rounded-lg border ${ACCENT_STYLES[accent]}`}>{icon}</div>
      </div>
    </div>
  );
}
