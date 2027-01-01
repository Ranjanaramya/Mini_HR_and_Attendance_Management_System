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
  Loader2,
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
  formatShortTime,
  formatTime,
  getSessionLabel
} from '@/lib/format';
import { AttendanceHistoryResponse, TodayAttendanceResponse } from '@/types';

function getGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function EmployeeDashboardPage() {
  const { user } = useAuth();

  const [todayData, setTodayData] = useState<TodayAttendanceResponse | null>(null);
  const [historyData, setHistoryData] = useState<AttendanceHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<'in' | 'out' | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [clockText, setClockText] = useState('');
  const [greeting, setGreeting] = useState('Welcome');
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

  // Live clock + active session timer (display only; all real timestamps come from the server)
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setGreeting(getGreeting(now));
      setClockText(
        new Intl.DateTimeFormat('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        }).format(now)
      );
    };
    tick();
    const timer = setInterval(() => {
      tick();
      if (todayData?.status === 'checked_in') {
        setLiveElapsed((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [todayData?.status]);

  // Auto-hide success messages
  useEffect(() => {
    if (banner?.type !== 'success') return;
    const timer = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(timer);
  }, [banner]);

  const handleCheckIn = async () => {
    setActionLoading('in');
    setBanner(null);
    try {
      await apiRequest('/attendance/check-in', { method: 'POST' });
      setBanner({ type: 'success', text: "You're checked in. Have a productive session!" });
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
      setBanner({ type: 'success', text: "You're checked out. Your session has been saved." });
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
  const sessionsToday = todayData?.sessions.length ?? 0;
  const nextSessionNumber = sessionsToday + 1;
  const firstName = user?.fullName.split(' ')[0] || 'there';
  const actionDisabled = actionLoading !== null || loading || !todayData;

  return (
    <ProtectedRoute allowedRoles={['employee']}>
      <AppShell
        title={`${greeting}, ${firstName}`}
        subtitle={
          todayData
            ? `${formatDateLabel(todayData.workDate)} · ${user?.designation}`
            : 'Track your check-ins and working hours'
        }
        actions={
          <button
            type="button"
            onClick={() => void loadData()}
            title="Refresh"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        }
      >
        {banner && (
          <div
            role={banner.type === 'error' ? 'alert' : 'status'}
            className={`mb-5 rounded-2xl border p-4 flex items-center justify-between gap-3 text-sm ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {banner.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
              )}
              <span className="font-medium">{banner.text}</span>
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

        {/* Primary attendance card */}
        <section
          className={`rounded-3xl border p-6 sm:p-8 mb-6 shadow-sm transition-colors ${
            isCheckedIn ? 'bg-emerald-50/70 border-emerald-200' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="min-w-0">
              <span
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${
                  isCheckedIn ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <span className="relative flex h-2 w-2">
                  {isCheckedIn && (
                    <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                  )}
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      isCheckedIn ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                </span>
                {loading && !todayData
                  ? 'Loading your status...'
                  : isCheckedIn
                    ? "You're checked in"
                    : "You're checked out"}
              </span>

              {isCheckedIn && todayData?.activeSession ? (
                <>
                  <p className="mt-4 text-5xl sm:text-6xl font-bold font-mono tracking-tight text-navy-900">
                    {formatLiveTimer(liveElapsed)}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    Session {todayData.activeSession.sessionNumber} started at{' '}
                    <span className="font-semibold text-navy-900">
                      {formatShortTime(todayData.activeSession.checkInTime)}
                    </span>
                    . Remember to check out when you take a break or finish.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-4 text-5xl sm:text-6xl font-bold tracking-tight text-navy-900">
                    {clockText || '--:--'}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    {sessionsToday === 0
                      ? 'Ready to start your day? Tap Check In to begin your first session.'
                      : `Back for more? Tap Check In to start session ${nextSessionNumber}.`}
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-col items-stretch md:items-end gap-3 shrink-0">
              {isCheckedIn ? (
                <button
                  type="button"
                  disabled={actionDisabled}
                  onClick={() => void handleCheckOut()}
                  className="inline-flex items-center justify-center gap-3 h-16 px-10 rounded-2xl text-lg font-bold bg-gold-500 hover:bg-gold-400 disabled:opacity-60 disabled:cursor-not-allowed text-navy-950 shadow-lg shadow-gold-500/25 transition min-w-[220px]"
                >
                  {actionLoading === 'out' ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <LogOutIcon className="h-5 w-5" />
                  )}
                  <span>{actionLoading === 'out' ? 'Checking out...' : 'Check Out'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={actionDisabled}
                  onClick={() => void handleCheckIn()}
                  className="inline-flex items-center justify-center gap-3 h-16 px-10 rounded-2xl text-lg font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed text-white shadow-lg shadow-emerald-600/25 transition min-w-[220px]"
                >
                  {actionLoading === 'in' ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <LogIn className="h-5 w-5" />
                  )}
                  <span>{actionLoading === 'in' ? 'Checking in...' : 'Check In'}</span>
                </button>
              )}
              <p className="text-xs text-slate-500 text-center md:text-right">
                Worked today:{' '}
                <span className="font-semibold text-navy-900">
                  {todayData ? todayData.todaySummary.formatted : '—'}
                </span>{' '}
                · {sessionsToday} session{sessionsToday === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <p className="mt-6 pt-4 border-t border-slate-200/80 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Check-in and check-out times are recorded securely by the server.
          </p>
        </section>

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <StatCard
            label="Completed Today"
            value={todayData ? `${todayData.completedSummary.totalHours.toFixed(2)}h` : '—'}
            helper={todayData ? `${todayData.completedSummary.formatted} in finished sessions` : 'Loading...'}
            icon={<Clock className="h-5 w-5" />}
            accent="navy"
          />
          <StatCard
            label="This Month"
            value={historyData ? `${historyData.summary.totalHours.toFixed(2)}h` : '—'}
            helper={historyData ? formatMonthLabel(historyData.month) : 'Loading...'}
            icon={<CalendarDays className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Days Worked"
            value={historyData ? historyData.summary.daysWorked : '—'}
            helper={
              historyData
                ? `Avg ${historyData.summary.averageHoursPerDay.toFixed(1)}h per day`
                : 'Loading...'
            }
            icon={<Layers className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        {/* Today's sessions + 7-day chart */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-navy-900">Today&apos;s sessions</h2>
                <p className="text-xs text-slate-500">Every check-in and check-out you made today</p>
              </div>
              <Link
                href="/employee/history"
                className="text-xs font-semibold text-navy-700 hover:text-navy-900 inline-flex items-center gap-1"
              >
                View history
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading && !todayData ? (
              <div className="p-10 text-center text-sm text-slate-500">Loading today&apos;s sessions...</div>
            ) : !todayData || todayData.sessions.length === 0 ? (
              <div className="p-10 text-center">
                <div className="mx-auto h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center">
                  <Clock className="h-6 w-6 text-slate-400" />
                </div>
                <p className="mt-3 text-sm font-semibold text-navy-900">No sessions yet today</p>
                <p className="text-xs text-slate-500 mt-1">
                  Your sessions will appear here once you check in.
                </p>
              </div>
            ) : (
              <ol className="divide-y divide-slate-100">
                {todayData.sessions.map((session) => (
                  <li
                    key={session.id}
                    className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${
                          session.status === 'open'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-navy-50 text-navy-700'
                        }`}
                      >
                        {session.sessionNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-navy-900">
                            {getSessionLabel(session.sessionNumber, session.checkInTime)}
                          </span>
                          {session.status === 'open' ? (
                            <StatusBadge variant="success" dot>
                              In progress
                            </StatusBadge>
                          ) : (
                            <StatusBadge variant="neutral">Done</StatusBadge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {formatTime(session.checkInTime)} →{' '}
                          {session.checkOutTime ? formatTime(session.checkOutTime) : 'now'}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-navy-900 font-mono shrink-0">
                      {session.status === 'open'
                        ? formatLiveTimer(liveElapsed)
                        : session.durationFormatted || '0s'}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
            <h2 className="text-base font-bold text-navy-900">Last 7 days</h2>
            <p className="text-xs text-slate-500 mb-4">Hours from completed sessions</p>
            <AttendanceChart
              data={historyData ? historyData.last7Days.map((d) => ({ date: d.date, hours: d.hours })) : []}
              emptyText="Your weekly hours will appear here as you complete sessions."
            />
          </div>
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
