'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';

const HIGHLIGHTS = [
  {
    icon: Clock,
    title: 'One-tap check-in',
    text: 'Start and end your work sessions with a single click, morning or evening.'
  },
  {
    icon: CalendarCheck,
    title: 'Hours at a glance',
    text: 'See daily totals and monthly working hours without any spreadsheets.'
  },
  {
    icon: ShieldCheck,
    title: 'Secure by default',
    text: 'Role-based access, encrypted passwords and server-verified timestamps.'
  }
];

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const redirectedRef = useRef(false);

  useEffect(() => {
    if (loading || !user || redirectedRef.current) return;
    redirectedRef.current = true;
    if (user.mustChangePassword) {
      router.replace('/change-password');
    } else {
      router.replace(user.role === 'admin' ? '/admin' : '/employee');
    }
  }, [user, loading, router]);

  const handlePasswordKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(e.getModifierState('CapsLock'));
  };

  if (!loading && user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 rounded-full border-3 border-navy-200 border-t-navy-800 animate-spin" />
          <p className="text-sm font-medium text-slate-600">Opening your workspace...</p>
        </div>
      </div>
    );
  }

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
        setError(
          err.code === 'INVALID_CREDENTIALS'
            ? 'That email and password combination did not match. Please check and try again.'
            : err.message
        );
      } else {
        setError('Unable to sign in right now. Please try again in a moment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] bg-[#f4f6fa]">
      {/* Brand panel */}
      <aside className="hidden lg:flex flex-col justify-between bg-navy-900 text-white px-10 xl:px-12 py-7 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gold-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-navy-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gold-500 text-navy-950 font-extrabold flex items-center justify-center shadow-md">
            WP
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">WorkPulse</p>
            <p className="text-xs text-navy-200">HR &amp; Attendance Portal</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md my-auto py-4">
          <h1 className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
            Your workday,
            <br />
            <span className="text-gold-400">simplified.</span>
          </h1>
          <p className="mt-3 text-sm xl:text-base text-navy-200 leading-relaxed">
            Check in, check out and keep track of your working hours, all in one friendly place.
          </p>

          <ul className="mt-6 space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="h-9 w-9 shrink-0 rounded-full bg-white/10 flex items-center justify-center">
                  <Icon className="h-4 w-4 text-gold-400" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-xs xl:text-sm text-navy-200 mt-0.5 leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 pt-4 border-t border-white/10 text-center">
          <p className="text-xs text-navy-300">
            © {new Date().getFullYear()} WorkPulse Technologies
          </p>
        </div>
      </aside>

      {/* Sign-in panel */}
      <main className="flex items-center justify-center px-5 py-6 sm:px-10 overflow-y-auto">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="h-10 w-10 rounded-xl bg-navy-900 text-gold-400 font-extrabold flex items-center justify-center text-sm shadow">
              WP
            </div>
            <div>
              <p className="text-base font-bold text-navy-900">WorkPulse</p>
              <p className="text-xs text-slate-500">HR &amp; Attendance Portal</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-navy-900/5 p-7 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
              Welcome back
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Sign in with your work email to continue.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-sm text-rose-800"
              >
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
              <div>
                <label htmlFor="email" className="form-label">
                  Work email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="form-input pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="form-label">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={handlePasswordKey}
                    onKeyDown={handlePasswordKey}
                    placeholder="Enter your password"
                    className="form-input pl-10 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {capsLockOn && (
                  <p className="mt-1.5 text-xs font-medium text-amber-700">Caps Lock is on.</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:bg-navy-400 text-white text-sm font-semibold shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-7 text-center text-xs text-slate-500 leading-relaxed">
              Forgot your password or need an account?
              <br />
              Your HR administrator can issue you a temporary password.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
