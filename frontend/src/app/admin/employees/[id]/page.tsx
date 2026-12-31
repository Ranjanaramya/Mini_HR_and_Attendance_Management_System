'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarDays,
  Clock,
  FileSpreadsheet,
  IdCard,
  KeyRound,
  Mail,
  Phone,
  Power,
  RotateCcw
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { StatusBadge } from '@/components/StatusBadge';
import { TempPasswordModal } from '@/components/TempPasswordModal';
import { ApiError, apiRequest } from '@/lib/api';
import { formatMonthLabel } from '@/lib/format';
import { EmployeeProfileResponse, User } from '@/types';

export default function AdminEmployeeProfilePage() {
  const params = useParams<{ id: string }>();
  const employeeId = params?.id;

  const [profile, setProfile] = useState<EmployeeProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<EmployeeProfileResponse>(`/employees/${employeeId}`);
      setProfile(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load employee profile.');
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleToggleActive = async () => {
    if (!profile) return;
    setActionBusy(true);
    try {
      const endpoint = profile.employee.isActive
        ? `/employees/${profile.employee.id}/deactivate`
        : `/employees/${profile.employee.id}/reactivate`;
      await apiRequest(endpoint, { method: 'PATCH' });
      await loadProfile();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update account status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (!profile) return;
    setActionBusy(true);
    try {
      const res = await apiRequest<{ employee: User; temporaryPassword: string }>(
        `/employees/${profile.employee.id}/reset-password`,
        { method: 'POST' }
      );
      setTempPassword(res.data.temporaryPassword);
      await loadProfile();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to reset password.');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AppShell
        title={profile ? profile.employee.fullName : 'Employee Profile'}
        subtitle={
          profile
            ? `${profile.employee.employeeId} · ${profile.employee.designation}`
            : 'Detailed employee record and monthly attendance overview'
        }
        actions={
          <Link
            href="/admin/employees"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Directory</span>
          </Link>
        }
      >
        {error && (
          <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            Loading employee profile...
          </div>
        ) : profile ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Employee details card */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="bg-navy-900 text-white px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-gold-500 text-navy-950 font-extrabold text-lg flex items-center justify-center shadow">
                    {profile.employee.fullName
                      .split(' ')
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{profile.employee.fullName}</h2>
                    <p className="text-sm text-navy-200">
                      {profile.employee.designation} · {profile.employee.department}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {profile.employee.isActive ? (
                    <StatusBadge variant="success" dot>
                      Active Account
                    </StatusBadge>
                  ) : (
                    <StatusBadge variant="danger">Deactivated</StatusBadge>
                  )}
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="flex items-start gap-3">
                  <IdCard className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Employee ID
                    </p>
                    <p className="text-sm font-mono font-semibold text-navy-900 mt-0.5">
                      {profile.employee.employeeId}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Work Email
                    </p>
                    <p className="text-sm font-medium text-slate-800 mt-0.5">
                      {profile.employee.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Phone Number
                    </p>
                    <p className="text-sm font-medium text-slate-800 mt-0.5">
                      {profile.employee.phoneNumber}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Building2 className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Department
                    </p>
                    <p className="text-sm font-medium text-slate-800 mt-0.5">
                      {profile.employee.department}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Briefcase className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Designation
                    </p>
                    <p className="text-sm font-medium text-slate-800 mt-0.5">
                      {profile.employee.designation}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CalendarDays className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Password Status
                    </p>
                    <p className="text-sm font-medium text-slate-800 mt-0.5">
                      {profile.employee.mustChangePassword
                        ? 'Temporary password (must change on login)'
                        : 'Personal password active'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-2.5">
                <Link
                  href={`/admin/reports?employeeId=${profile.employee.id}&month=${profile.currentMonthSummary.month}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-navy-900 text-white hover:bg-navy-800 transition"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>View Monthly Attendance Report</span>
                </Link>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleResetPassword()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 transition"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Reset Temp Password</span>
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleToggleActive()}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition ${
                    profile.employee.isActive
                      ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  {profile.employee.isActive ? (
                    <>
                      <Power className="h-3.5 w-3.5" />
                      <span>Deactivate Account</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reactivate Account</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Current Month Attendance Summary */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-navy-900">
                    {formatMonthLabel(profile.currentMonthSummary.month)}
                  </h3>
                  {profile.currentMonthSummary.attendanceStatus === 'checked_in' ? (
                    <StatusBadge variant="success" dot>
                      Checked In
                    </StatusBadge>
                  ) : (
                    <StatusBadge variant="neutral">Checked Out</StatusBadge>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Current month working summary</p>

                <div className="mt-6 space-y-4">
                  <div className="rounded-xl bg-navy-50/70 border border-navy-100 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-navy-700">
                      <Clock className="h-4 w-4" />
                      <span>Total Working Hours</span>
                    </div>
                    <p className="mt-2 text-3xl font-bold text-navy-900">
                      {profile.currentMonthSummary.totalHours.toFixed(2)}h
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Formatted: {profile.currentMonthSummary.formatted}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                      <p className="text-xs text-slate-500">Days Worked</p>
                      <p className="text-xl font-bold text-navy-900 mt-1">
                        {profile.currentMonthSummary.daysWorked}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                      <p className="text-xs text-slate-500">Work Sessions</p>
                      <p className="text-xl font-bold text-navy-900 mt-1">
                        {profile.currentMonthSummary.totalSessions}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
                Joined on {new Date(profile.employee.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>
        ) : null}

        {profile && tempPassword && (
          <TempPasswordModal
            open={Boolean(tempPassword)}
            onClose={() => setTempPassword(null)}
            employeeName={profile.employee.fullName}
            employeeEmail={profile.employee.email}
            employeeCode={profile.employee.employeeId}
            temporaryPassword={tempPassword}
            mode="reset"
          />
        )}
      </AppShell>
    </ProtectedRoute>
  );
}
