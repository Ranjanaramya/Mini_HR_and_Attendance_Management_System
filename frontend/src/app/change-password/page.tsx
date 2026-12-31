'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  ShieldAlert
} from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';

export default function ChangePasswordPage() {
  const { user, changePassword, logout } = useAuth();
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const checks = useMemo(
    () => [
      { label: 'At least 8 characters', passed: newPassword.length >= 8 },
      { label: 'Contains an uppercase letter (A-Z)', passed: /[A-Z]/.test(newPassword) },
      { label: 'Contains a lowercase letter (a-z)', passed: /[a-z]/.test(newPassword) },
      { label: 'Contains a number (0-9)', passed: /[0-9]/.test(newPassword) },
      {
        label: 'Matches confirmation password',
        passed: confirmPassword.length > 0 && newPassword === confirmPassword
      }
    ],
    [newPassword, confirmPassword]
  );

  const allChecksPassed = checks.every((c) => c.passed);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (!allChecksPassed) {
      setError('Please ensure your new password meets all security requirements.');
      return;
    }

    setSubmitting(true);
    try {
      const updatedUser = await changePassword(currentPassword, newPassword, confirmPassword);
      setSuccess('Password updated successfully! Redirecting to your dashboard...');
      setTimeout(() => {
        router.replace(updatedUser.role === 'admin' ? '/admin' : '/employee');
      }, 900);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to update password. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const dashboardHref = user?.role === 'admin' ? '/admin' : '/employee';

  return (
    <ProtectedRoute allowPendingPasswordChange>
      <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-navy-900 text-gold-400 font-extrabold flex items-center justify-center text-sm shadow">
                WP
              </div>
              <div>
                <p className="text-base font-bold text-navy-900">WorkPulse HR</p>
                <p className="text-xs text-slate-500">Account Security</p>
              </div>
            </div>

            {user?.mustChangePassword ? (
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            ) : (
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800 hover:text-navy-950 px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Dashboard
              </Link>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg shadow-navy-900/5 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-navy-50 text-navy-800 border border-navy-100 flex items-center justify-center">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-navy-900">
                  {user?.mustChangePassword ? 'Set Your New Password' : 'Change Password'}
                </h1>
                <p className="text-xs text-slate-500">
                  Signed in as <span className="font-medium text-slate-700">{user?.email}</span>
                </p>
              </div>
            </div>

            {user?.mustChangePassword && (
              <div className="mt-5 rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <p className="font-semibold">Temporary password update required</p>
                  <p className="mt-0.5">
                    For your account security, you must replace the temporary password issued by
                    your administrator before accessing attendance features.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-5 rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-sm text-rose-800">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="currentPassword"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  {user?.mustChangePassword ? 'Temporary Password' : 'Current Password'}
                </label>
                <input
                  id="currentPassword"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700"
                />
              </div>

              <div>
                <label
                  htmlFor="newPassword"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  New Password
                </label>
                <input
                  id="newPassword"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a strong new password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirmPassword"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700"
                />
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-800"
                >
                  {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{showPasswords ? 'Hide passwords' : 'Show passwords'}</span>
                </button>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-700">Password requirements</p>
                <ul className="space-y-1.5">
                  {checks.map((check) => (
                    <li
                      key={check.label}
                      className={`text-xs flex items-center gap-2 ${
                        check.passed ? 'text-emerald-700 font-medium' : 'text-slate-500'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          check.passed ? 'text-emerald-600' : 'text-slate-300'
                        }`}
                      />
                      <span>{check.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="submit"
                disabled={submitting || !allChecksPassed}
                className="w-full py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:bg-slate-300 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                {submitting ? 'Updating Password...' : 'Update Password & Continue'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
