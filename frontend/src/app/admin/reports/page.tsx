'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Calendar,
  Clock,
  Download,
  FileSpreadsheet,
  Layers,
  TrendingUp
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AttendanceChart } from '@/components/AttendanceChart';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { ApiError, apiRequest, downloadCsvReport } from '@/lib/api';
import {
  formatDateLabel,
  formatMonthLabel,
  formatTime,
  getCurrentMonthInput,
  getSessionLabel
} from '@/lib/format';
import { EmployeeListItem, EmployeeListResponse, MonthlyReportResponse } from '@/types';

function AdminReportsContent() {
  const searchParams = useSearchParams();

  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    searchParams.get('employeeId') || ''
  );
  const [selectedMonth, setSelectedMonth] = useState(
    searchParams.get('month') || getCurrentMonthInput()
  );

  const [report, setReport] = useState<MonthlyReportResponse | null>(null);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadEmployees = async () => {
      setLoadingEmployees(true);
      try {
        const res = await apiRequest<EmployeeListResponse>('/employees?limit=100');
        setEmployees(res.data.employees);
        if (!selectedEmployeeId && res.data.employees.length > 0) {
          setSelectedEmployeeId(res.data.employees[0].id);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load employees list.');
      } finally {
        setLoadingEmployees(false);
      }
    };
    void loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadReport = useCallback(async () => {
    if (!selectedEmployeeId || !selectedMonth) return;
    setLoadingReport(true);
    setError(null);
    try {
      const res = await apiRequest<MonthlyReportResponse>(
        `/reports/monthly?employeeId=${encodeURIComponent(selectedEmployeeId)}&month=${encodeURIComponent(selectedMonth)}`
      );
      setReport(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load monthly report.');
      setReport(null);
    } finally {
      setLoadingReport(false);
    }
  }, [selectedEmployeeId, selectedMonth]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const handleExportCsv = async () => {
    if (!selectedEmployeeId || !selectedMonth) return;
    setExporting(true);
    setError(null);
    try {
      await downloadCsvReport(selectedEmployeeId, selectedMonth);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to export CSV file.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AppShell
        title="Monthly Attendance Report"
        subtitle="Select an employee and month to review daily sessions and total working hours"
        actions={
          <button
            type="button"
            disabled={!selectedEmployeeId || !selectedMonth || exporting || loadingReport}
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-navy-900 text-white hover:bg-navy-800 disabled:bg-slate-300 transition shadow-xs"
          >
            <Download className="h-4 w-4" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        }
      >
        {/* Filter controls */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 mb-6 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <label
                htmlFor="employeeSelect"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                Select Employee
              </label>
              <select
                id="employeeSelect"
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                disabled={loadingEmployees}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700"
              >
                {employees.length === 0 ? (
                  <option value="">No employees available</option>
                ) : (
                  employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.employeeId}) — {emp.department}
                      {!emp.isActive ? ' [Inactive]' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="monthSelect"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Select Month
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedMonth(getCurrentMonthInput())}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition ${
                      selectedMonth === getCurrentMonthInput()
                        ? 'bg-navy-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    This Month
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date();
                      d.setMonth(d.getMonth() - 1);
                      setSelectedMonth(
                        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
                      );
                    }}
                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
                  >
                    Last Month
                  </button>
                </div>
              </div>
              <input
                id="monthSelect"
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loadingReport ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
            Generating monthly attendance report...
          </div>
        ) : report ? (
          <div className="space-y-6">
            {/* Selected Employee Header + Summary KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard
                label="Monthly Total Hours"
                value={`${report.summary.totalHours.toFixed(2)}h`}
                helper={`${report.summary.formatted} in ${formatMonthLabel(report.month)}`}
                icon={<Clock className="h-5 w-5" />}
                accent="navy"
              />
              <StatCard
                label="Days Worked"
                value={report.summary.daysWorked}
                helper={`Out of ${report.daysInMonth} calendar days`}
                icon={<Calendar className="h-5 w-5" />}
                accent="emerald"
              />
              <StatCard
                label="Total Sessions"
                value={report.summary.totalSessions}
                helper={
                  report.summary.openSessionsCount > 0
                    ? `${report.summary.openSessionsCount} active session(s)`
                    : 'All sessions completed'
                }
                icon={<Layers className="h-5 w-5" />}
                accent="amber"
              />
              <StatCard
                label="Avg Hours / Day"
                value={`${report.summary.averageHoursPerDay.toFixed(2)}h`}
                helper="Across worked days"
                icon={<TrendingUp className="h-5 w-5" />}
                accent="slate"
              />
            </div>

            {/* Daily hours chart */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-base font-bold text-navy-900">
                    Daily Working Hours — {report.employee.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {report.employee.employeeId} · {report.employee.department} ·{' '}
                    {formatMonthLabel(report.month)}
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-navy-50 text-navy-800 text-xs font-semibold">
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Total: {report.summary.formatted}</span>
                </div>
              </div>
              <AttendanceChart
                data={report.days.map((day) => ({
                  date: day.workDate,
                  hours: day.totalHours
                }))}
                emptyText={`No attendance sessions recorded for ${report.employee.fullName} in ${formatMonthLabel(report.month)}.`}
              />
            </div>

            {/* Detailed day-by-day session breakdown */}
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-navy-900">Daily Attendance Sessions</h2>
                  <p className="text-xs text-slate-500">
                    Individual work sessions (morning, afternoon, evening) and daily totals
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {report.days.length} day(s) recorded
                </span>
              </div>

              {report.days.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No attendance records found for {report.employee.fullName} in{' '}
                  {formatMonthLabel(report.month)}.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {report.days.map((day) => (
                    <div key={day.workDate} className="p-5 sm:px-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5">
                          <h3 className="text-sm font-bold text-navy-900">
                            {formatDateLabel(day.workDate)}
                          </h3>
                          <span className="text-xs font-mono text-slate-400">{day.workDate}</span>
                          {day.hasOpenSession && (
                            <StatusBadge variant="success" dot>
                              Active Session
                            </StatusBadge>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500">
                            {day.sessionCount} session{day.sessionCount > 1 ? 's' : ''}
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-navy-900 text-white text-xs font-bold">
                            Daily Total: {day.totalHours.toFixed(2)}h ({day.totalFormatted})
                          </span>
                        </div>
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
                                  {session.durationFormatted
                                    ? `${session.durationFormatted} (${session.durationHours?.toFixed(2)}h)`
                                    : 'In progress'}
                                </td>
                                <td className="py-2.5 px-4 text-right">
                                  {session.status === 'open' ? (
                                    <StatusBadge variant="success" dot>
                                      Checked In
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
          </div>
        ) : null}
      </AppShell>
    </ProtectedRoute>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa] text-sm text-slate-500">
          Loading monthly reports...
        </div>
      }
    >
      <AdminReportsContent />
    </Suspense>
  );
}
