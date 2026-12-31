'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  FileSpreadsheet,
  RefreshCw,
  UserCheck,
  UserPlus,
  Users
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AttendanceChart } from '@/components/AttendanceChart';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { ApiError, apiRequest } from '@/lib/api';
import { formatDateLabel, formatMonthLabel, formatTime, getSessionLabel } from '@/lib/format';
import { AdminOverviewResponse } from '@/types';

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminOverviewResponse>('/reports/overview');
      setOverview(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AppShell
        title="Admin Dashboard"
        subtitle={
          overview
            ? `Workforce overview for ${formatDateLabel(overview.todayDate)}`
            : 'Workforce attendance and employee overview'
        }
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              href="/admin/employees?create=1"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-navy-900 text-white hover:bg-navy-800 transition shadow-xs"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add Employee</span>
            </Link>
          </div>
        }
      >
        {error && (
          <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <StatCard
            label="Total Employees"
            value={overview ? overview.metrics.totalEmployees : '—'}
            helper={
              overview
                ? `${overview.metrics.activeEmployees} active · ${overview.metrics.inactiveEmployees} inactive`
                : 'Loading directory...'
            }
            icon={<Users className="h-5 w-5" />}
            accent="navy"
          />
          <StatCard
            label="Currently Checked In"
            value={overview ? overview.metrics.checkedInNow : '—'}
            helper={
              overview
                ? `${overview.metrics.presentToday} employee(s) logged activity today`
                : 'Live status'
            }
            icon={<UserCheck className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Monthly Hours Logged"
            value={overview ? `${overview.metrics.monthlyTotalHours.toFixed(1)}h` : '—'}
            helper={
              overview
                ? `${formatMonthLabel(overview.currentMonth)} (${overview.metrics.monthlyTotalFormatted})`
                : 'Completed sessions'
            }
            icon={<Clock className="h-5 w-5" />}
            accent="amber"
          />
          <StatCard
            label="Active Workforce"
            value={
              overview && overview.metrics.totalEmployees > 0
                ? `${Math.round((overview.metrics.activeEmployees / overview.metrics.totalEmployees) * 100)}%`
                : '—'
            }
            helper="Active employee account ratio"
            icon={<FileSpreadsheet className="h-5 w-5" />}
            accent="slate"
          />
        </div>

        {/* Chart + Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Last 7 Days Working Hours</h2>
                <p className="text-xs text-slate-500">
                  Total completed hours logged across all employees per day
                </p>
              </div>
              <Link
                href="/admin/reports"
                className="text-xs font-semibold text-navy-700 hover:text-navy-900 inline-flex items-center gap-1"
              >
                Full Report
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <AttendanceChart
              data={
                overview
                  ? overview.last7DaysTrend.map((d) => ({ date: d.date, hours: d.totalHours }))
                  : []
              }
            />
          </div>

          <div className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900">Quick Actions</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Common HR & attendance workflows
              </p>

              <div className="mt-5 space-y-3">
                <Link
                  href="/admin/employees?create=1"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-navy-300 hover:bg-navy-50/40 transition group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-navy-50 text-navy-800 flex items-center justify-center">
                      <UserPlus className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy-900">Add New Employee</p>
                      <p className="text-xs text-slate-500">Create account & temp password</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-navy-800" />
                </Link>

                <Link
                  href="/admin/employees"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-navy-300 hover:bg-navy-50/40 transition group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy-900">Manage Employees</p>
                      <p className="text-xs text-slate-500">Search, edit, deactivate, reset</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-navy-800" />
                </Link>

                <Link
                  href="/admin/reports"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-navy-300 hover:bg-navy-50/40 transition group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                      <FileSpreadsheet className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy-900">Monthly Reports</p>
                      <p className="text-xs text-slate-500">Inspect sessions & export CSV</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-navy-800" />
                </Link>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
              All timestamps are recorded strictly on the backend server.
            </div>
          </div>
        </div>

        {/* Today's Live Activity */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900">Today&apos;s Attendance Activity</h2>
              <p className="text-xs text-slate-500">
                Latest check-in and check-out sessions recorded today
              </p>
            </div>
            <Link
              href="/admin/reports"
              className="text-xs font-semibold text-navy-700 hover:text-navy-900"
            >
              View Monthly Reports
            </Link>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading today&apos;s sessions...</div>
          ) : !overview || overview.todayActivity.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No attendance sessions recorded yet today.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-5">Employee</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Session</th>
                    <th className="py-3 px-4">Check In</th>
                    <th className="py-3 px-4">Check Out</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {overview.todayActivity.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <Link
                          href={`/admin/employees/${item.employee.id}`}
                          className="font-semibold text-navy-900 hover:text-navy-600"
                        >
                          {item.employee.fullName}
                        </Link>
                        <p className="text-xs text-slate-500">{item.employee.employeeId}</p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <p>{item.employee.department}</p>
                        <p className="text-xs text-slate-400">{item.employee.designation}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                        {getSessionLabel(item.sessionNumber, item.checkInTime)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700">
                        {formatTime(item.checkInTime)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700">
                        {item.checkOutTime ? formatTime(item.checkOutTime) : '—'}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-navy-900 text-xs">
                        {item.durationFormatted || 'In progress'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {item.status === 'open' ? (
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
          )}
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
