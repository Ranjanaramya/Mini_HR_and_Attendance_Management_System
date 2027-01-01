'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Calendar, Clock, Layers, TrendingUp } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { ApiError, apiRequest } from '@/lib/api';
import {
  formatDateLabel,
  formatMonthLabel,
  formatTime,
  getCurrentMonthInput,
  getSessionLabel
} from '@/lib/format';
import { AttendanceHistoryResponse } from '@/types';

export default function EmployeeHistoryPage() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthInput());
  const [history, setHistory] = useState<AttendanceHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AttendanceHistoryResponse>(
        `/attendance/history?month=${encodeURIComponent(selectedMonth)}`
      );
      setHistory(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to fetch attendance history.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return (
    <ProtectedRoute allowedRoles={['employee']}>
      <AppShell
        title="My Attendance History"
        subtitle="Review your personal check-in/check-out records and monthly working hours"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedMonth(getCurrentMonthInput())}
              className={`hidden sm:inline-flex px-3 py-2 rounded-xl text-xs font-semibold transition ${
                selectedMonth === getCurrentMonthInput()
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              This Month
            </button>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select month"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-navy-900 focus:outline-none focus:border-navy-700"
            />
          </div>
        }
      >
        {error && (
          <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <StatCard
            label="Monthly Total Hours"
            value={history ? `${history.summary.totalHours.toFixed(2)}h` : '—'}
            helper={
              history
                ? `${history.summary.formatted} in ${formatMonthLabel(history.month)}`
                : 'Loading...'
            }
            icon={<Clock className="h-5 w-5" />}
            accent="navy"
          />
          <StatCard
            label="Days Worked"
            value={history ? history.summary.daysWorked : '—'}
            helper="Distinct days with attendance"
            icon={<Calendar className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Total Sessions"
            value={history ? history.summary.totalSessions : '—'}
            helper="Morning, afternoon & evening shifts"
            icon={<Layers className="h-5 w-5" />}
            accent="amber"
          />
          <StatCard
            label="Avg Hours / Day"
            value={history ? `${history.summary.averageHoursPerDay.toFixed(2)}h` : '—'}
            helper="Average across worked days"
            icon={<TrendingUp className="h-5 w-5" />}
            accent="slate"
          />
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Records for {formatMonthLabel(selectedMonth)}
              </h2>
              <p className="text-xs text-slate-500">
                Grouped by work day with individual session timestamps
              </p>
            </div>
            {history && (
              <span className="text-xs font-semibold text-slate-500">
                {history.days.length} day(s)
              </span>
            )}
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading your attendance records...
            </div>
          ) : !history || history.days.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-navy-900">No records found for this month</p>
              <p className="text-xs text-slate-500 mt-1">
                Try choosing another month or check in from the Attendance dashboard.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {history.days.map((day) => (
                <div key={day.workDate} className="p-5 sm:px-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-sm font-bold text-navy-900">
                        {formatDateLabel(day.workDate)}
                      </h3>
                      <span className="text-xs font-mono text-slate-400">{day.workDate}</span>
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-lg bg-navy-50 border border-navy-100 text-navy-900 text-xs font-bold">
                      Day Total: {day.totalHours.toFixed(2)}h ({day.totalFormatted})
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-2.5 px-4">Session</th>
                          <th className="py-2.5 px-4">Check In</th>
                          <th className="py-2.5 px-4">Check Out</th>
                          <th className="py-2.5 px-4">Duration</th>
                          <th className="py-2.5 px-4 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {day.sessions.map((session) => (
                          <tr key={session.id}>
                            <td className="py-2.5 px-4 font-medium text-slate-700">
                              {getSessionLabel(session.sessionNumber, session.checkInTime)}
                            </td>
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-700">
                              {formatTime(session.checkInTime)}
                            </td>
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-700">
                              {session.checkOutTime ? formatTime(session.checkOutTime) : '—'}
                            </td>
                            <td className="py-2.5 px-4 font-semibold text-navy-900">
                              {session.durationFormatted || 'In progress'}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              {session.status === 'open' ? (
                                <StatusBadge variant="success" dot>
                                  Active
                                </StatusBadge>
                              ) : (
                                <StatusBadge variant="neutral">Completed</StatusBadge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
