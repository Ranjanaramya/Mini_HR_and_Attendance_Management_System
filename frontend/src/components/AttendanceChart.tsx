'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { formatShortChartDate } from '@/lib/format';

export interface HoursChartPoint {
  date: string;
  hours: number;
  secondaryLabel?: string;
}

export function AttendanceChart({
  data,
  emptyText = 'No recorded working hours for this period yet.',
  barColor = '#1c3568'
}: {
  data: HoursChartPoint[];
  emptyText?: string;
  barColor?: string;
}) {
  const hasAnyHours = data.some((d) => d.hours > 0);

  if (!data.length || !hasAnyHours) {
    return (
      <div className="h-60 flex items-center justify-center text-sm text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
        {emptyText}
      </div>
    );
  }

  const formattedData = data.map((point) => ({
    ...point,
    label: formatShortChartDate(point.date)
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={formattedData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            unit="h"
          />
          <Tooltip
            cursor={{ fill: '#f1f5f9' }}
            contentStyle={{
              backgroundColor: '#0f1e3d',
              border: 'none',
              borderRadius: '10px',
              color: '#ffffff',
              fontSize: '12px',
              padding: '8px 12px'
            }}
            formatter={(value: number) => [`${value.toFixed(2)} hrs`, 'Worked']}
          />
          <Bar dataKey="hours" fill={barColor} radius={[6, 6, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
