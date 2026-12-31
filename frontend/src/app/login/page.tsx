'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Clock, Eye, EyeOff, Lock, Mail, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      if (user.mustChangePassword) {
        router.replace('/change-password');
      } else {
        router.replace(user.role === 'admin' ? '/admin' : '/employee');
      }
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login(email.trim(), password);
      if (loggedInUser.mustChangePassword) {
        router.replace('/change-password');
      } else if (loggedInUser.role === 'admin') {
        router.replace('/admin');
      } else {
        router.replace('/employee');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to sign in. Please check your credentials and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#f4f6fa]">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-[46%] bg-navy-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,155,38,0.16),transparent_55%)]" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-gold-500 text-navy-950 font-extrabold flex items-center justify-center text-base shadow-md">
              LT
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">LessTaxi</p>
              <p className="text-xs text-navy-200 uppercase tracking-widest">
                HR & Attendance Portal
              </p>
            </div>
          </div>

          <div className="mt-16 max-w-md">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-gold-400 text-xs font-semibold tracking-wide">
              Workforce Operations Platform
            </span>
            <h1 className="mt-5 text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
              Simple, secure attendance & employee management.
            </h1>
            <p className="mt-4 text-sm text-navy-200 leading-relaxed">
              Manage employee records, track multi-session daily check-ins with server-verified
              timestamps, and generate monthly working hour reports in one unified portal.
            </p>
          </div>

          <div className="mt-12 space-y-4 max-w-md">
            <div className="flex items-start gap-3.5 bg-white/5 border border-white/10 rounded-xl p-4">
              <ShieldCheck className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Role-Based Access Control</p>
                <p className="text-xs text-navy-200 mt-0.5">
                  Dedicated Admin and Employee workspaces with mandatory first-login password setup.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5 bg-white/5 border border-white/10 rounded-xl p-4">
              <Clock className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Server-Verified Sessions</p>
                <p className="text-xs text-navy-200 mt-0.5">
                  Supports morning and evening shifts with strict backend check-in/out validation.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5 bg-white/5 border border-white/10 rounded-xl p-4">
              <Users className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Monthly Attendance Analytics</p>
                <p className="text-xs text-navy-200 mt-0.5">
                  Review daily totals, monthly working hours, and export CSV reports anytime.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-navy-300">
          © {new Date().getFullYear()} Less Taxi Private Limited · Internal HR System
        </p>
      </div>

      {/* Right login card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          {/* Mobile brand header */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-navy-900 text-gold-400 font-extrabold flex items-center justify-center text-sm shadow">
              LT
            </div>
            <div>
              <p className="text-base font-bold text-navy-900">LessTaxi HR</p>
              <p className="text-xs text-slate-500">Attendance Management System</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-lg shadow-navy-900/5 p-7 sm:p-8">
            <div>
              <h2 className="text-2xl font-bold text-navy-900 tracking-tight">Sign in</h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your LessTaxi work email and password to access your account.
              </p>
            </div>

            {error && (
              <div className="mt-5 rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-sm text-rose-800">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@lesstaxi.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700 transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:bg-navy-400 text-white text-sm font-semibold shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-500">
                Employee accounts are provisioned by HR Administrators. Contact HR if you need
                access or a password reset.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
