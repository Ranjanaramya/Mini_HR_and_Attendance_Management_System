import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: React.ReactNode;
  accent?: 'navy' | 'emerald' | 'amber' | 'slate';
}

const ACCENT_STYLES = {
  navy: 'bg-navy-50 text-navy-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  slate: 'bg-slate-100 text-slate-700'
};

export function StatCard({ label, value, helper, icon, accent = 'navy' }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${ACCENT_STYLES[accent]}`}>
          {icon}
        </div>
        <p className="text-sm font-medium text-slate-600">{label}</p>
      </div>
      <p className="mt-4 text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">{value}</p>
      {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
    </div>
  );
}
