'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  LogIn,
  LogOut as LogOutIcon,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AttendanceChart } from '@/components/AttendanceChart';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { ApiError, apiRequest } from '@/lib/api';
import {
  formatDateLabel,
  formatLiveTimer,
  formatMonthLabel,
  formatTime,
  getSessionLabel
} from '@/lib/format';
import { AttendanceHistoryResponse, TodayAttendanceResponse } from '@/types';

export default function EmployeeDashboardPage() {
  const { user } = useAuth();

  const [todayData, setTodayData] = useState<TodayAttendanceResponse | null>(null);
  const [historyData, setHistoryData] = useState<AttendanceHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<'in' | 'out' | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Live clock & elapsed session seconds synced to server response
  const [clockText, setClockText] = useState('');
  const [liveElapsed, setLiveElapsed] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [todayRes, historyRes] = await Promise.all([
        apiRequest<TodayAttendanceResponse>('/attendance/today'),
        apiRequest<AttendanceHistoryResponse>('/attendance/history')
      ]);
      setTodayData(todayRes.data);
      setHistoryData(historyRes.data);
      setLiveElapsed(todayRes.data.activeElapsedSeconds || 0);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to load your attendance data.'
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const updateClock = () => {
      setClockText(
        new Intl.DateTimeFormat('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        }).format(new Date())
      );
    };
    updateClock();
    const timer = setInterval(() => {
      updateClock();
      if (todayData?.status === 'checked_in') {
        setLiveElapsed((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [todayData?.status]);

  const handleCheckIn = async () => {
    setActionLoading('in');
    setBanner(null);
    try {
      await apiRequest('/attendance/check-in', { method: 'POST' });
      setBanner({
        type: 'success',
        text: 'Checked in successfully! Your work session timestamp was recorded on the server.'
      });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Check-in failed. Please try again.'
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading('out');
    setBanner(null);
    try {
      await apiRequest('/attendance/check-out', { method: 'POST' });
      setBanner({
        type: 'success',
        text: 'Checked out successfully! Your session duration has been calculated and saved.'
      });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Check-out failed. Please try again.'
      });
    } finally {
      setActionLoading(null);
    }
  };

  const isCheckedIn = todayData?.status === 'checked_in';

  return (
    <ProtectedRoute allowedRoles={['employee']}>
      <AppShell
        title={`Welcome, ${user?.fullName.split(' ')[0] || 'Employee'}`}
        subtitle={
          todayData
            ? `${formatDateLabel(todayData.workDate)} · ${user?.department} (${user?.employeeId})`
            : 'Track your daily check-ins, work sessions, and working hours'
        }
        actions={
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        }
      >
        {banner && (
          <div
            className={`mb-5 rounded-xl border p-3.5 flex items-center justify-between gap-3 text-sm ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {banner.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-semibold opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Primary Check-In / Check-Out Hero Card */}
        <div className="bg-navy-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg shadow-navy-900/10 mb-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,155,38,0.18),transparent_55%)] pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5">
                {isCheckedIn ? (
                  <StatusBadge variant="success" dot>
                    Currently Checked In
                  </StatusBadge>
                ) : (
                  <StatusBadge variant="neutral">Checked Out</StatusBadge>
                )}
                <span className="text-xs text-navy-200 font-mono">{clockText}</span>
              </div>

              <h2 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight">
                {isCheckedIn ? 'Active Work Session' : 'Ready to Start a Work Session?'}
              </h2>

              {isCheckedIn && todayData?.activeSession ? (
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-navy-100">
                  <div>
                    <span className="text-navy-300 text-xs block">Checked In At</span>
                    <span className="font-mono font-semibold">
                      {formatTime(todayData.activeSession.checkInTime)}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-white/15 hidden sm:block" />
                  <div>
                    <span className="text-navy-300 text-xs block">Active Session Duration</span>
                    <span className="font-mono text-lg font-bold text-gold-400">
                      {formatLiveTimer(liveElapsed)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-sm text-navy-200 max-w-xl">
                  Record your morning, afternoon, or evening shifts with a single click. Multiple
                  sessions on the same day are automatically totaled.
                </p>
              )}

              <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-navy-300">
                <ShieldCheck className="h-3.5 w-3.5 text-gold-400" />
                <span>All check-in and check-out timestamps are recorded on the backend server.</span>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <button
                type="button"
                disabled={isCheckedIn || actionLoading !== null || loading}
                onClick={() => void handleCheckIn()}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 disabled:bg-white/10 disabled:text-navy-300 disabled:cursor-not-allowed text-navy-950 transition shadow-md min-w-[160px]"
              >
                <LogIn className="h-4 w-4" />
                <span>{actionLoading === 'in' ? 'Checking In...' : 'Check In'}</span>
              </button>

              <button
                type="button"
                disabled={!isCheckedIn || actionLoading !== null || loading}
                onClick={() => void handleCheckOut()}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-bold bg-gold-500 hover:bg-gold-400 disabled:bg-white/10 disabled:text-navy-300 disabled:cursor-not-allowed text-navy-950 transition shadow-md min-w-[160px]"
              >
                <LogOutIcon className="h-4 w-4" />
                <span>{actionLoading === 'out' ? 'Checking Out...' : 'Check Out'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <StatCard
            label="Today's Completed Hours"
            value={todayData ? `${todayData.completedSummary.totalHours.toFixed(2)}h` : '—'}
            helper={
              todayData
                ? `${todayData.completedSummary.formatted} · ${todayData.sessions.length} session(s) today`
                : 'Loading...'
            }
            icon={<Clock className="h-5 w-5" />}
            accent="navy"
          />
          <StatCard
            label="This Month's Hours"
            value={historyData ? `${historyData.summary.totalHours.toFixed(2)}h` : '—'}
            helper={
              historyData
                ? `${formatMonthLabel(historyData.month)} (${historyData.summary.formatted})`
                : 'Loading...'
            }
            icon={<CalendarDays className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Days Worked This Month"
            value={historyData ? historyData.summary.daysWorked : '—'}
            helper={
              historyData
                ? `${historyData.summary.totalSessions} total sessions · Avg ${historyData.summary.averageHoursPerDay.toFixed(1)}h/day`
                : 'Loading...'
            }
            icon={<Layers className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        {/* Today's Activity + 7-Day Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-navy-900">Today&apos;s Attendance Activity</h2>
                <p className="text-xs text-slate-500">
                  {todayData ? formatDateLabel(todayData.workDate) : 'Today'}
                </p>
              </div>
              <Link
                href="/employee/history"
                className="text-xs font-semibold text-navy-700 hover:text-navy-900 inline-flex items-center gap-1"
              >
                Full History
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Loading today&apos;s sessions...
              </div>
            ) : !todayData || todayData.sessions.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-navy-900">No sessions recorded today yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Click &quot;Check In&quot; above to begin your first work session for today.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todayData.sessions.map((session) => (
                  <div
                    key={session.id}
                    className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-navy-900">
                          {getSessionLabel(session.sessionNumber, session.checkInTime)}
                        </span>
                        {session.status === 'open' ? (
                          <StatusBadge variant="success" dot>
                            Active
                          </StatusBadge>
                        ) : (
                          <StatusBadge variant="neutral">Completed</StatusBadge>
                        )}
                      </div>
                      <p className="text-xs font-mono text-slate-500 mt-1">
                        In: {formatTime(session.checkInTime)} &nbsp;|&nbsp; Out:{' '}
                        {session.checkOutTime ? formatTime(session.checkOutTime) : 'Ongoing'}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-bold text-navy-900">
                        {session.status === 'open'
                          ? formatLiveTimer(liveElapsed)
                          : session.durationFormatted || '0s'}
                      </p>
                      <p className="text-xs text-slate-400">
                        {session.durationHours !== null
                          ? `${session.durationHours.toFixed(2)} hrs`
                          : 'Running timer'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
            <h2 className="text-base font-bold text-navy-900">Last 7 Days Hours</h2>
            <p className="text-xs text-slate-500 mb-4">Your recent daily completed working hours</p>
            <AttendanceChart
              data={
                historyData
                  ? historyData.last7Days.map((d) => ({ date: d.date, hours: d.hours }))
                  : []
              }
              emptyText="Your 7-day working hours will appear here as you complete sessions."
            />
          </div>
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
