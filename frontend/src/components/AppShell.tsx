'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  CalendarDays,
  Clock,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', shortLabel: 'Home', href: '/admin', icon: LayoutDashboard },
  { label: 'Employees', shortLabel: 'Employees', href: '/admin/employees', icon: Users },
  { label: 'Attendance Reports', shortLabel: 'Reports', href: '/admin/reports', icon: FileSpreadsheet }
];

const EMPLOYEE_NAV: NavItem[] = [
  { label: 'Check In / Out', shortLabel: 'Today', href: '/employee', icon: Clock },
  { label: 'My History', shortLabel: 'History', href: '/employee/history', icon: BarChart3 },
  { label: 'My Profile', shortLabel: 'Profile', href: '/employee/profile', icon: UserCircle }
];

function getInitials(name?: string): string {
  if (!name) return '';
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function AppShell({
  title,
  subtitle,
  actions,
  children
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [todayLabel, setTodayLabel] = useState('');

  useEffect(() => {
    setTodayLabel(
      new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
      }).format(new Date())
    );
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const navItems = user?.role === 'admin' ? ADMIN_NAV : EMPLOYEE_NAV;
  const initials = getInitials(user?.fullName);

  const isNavActive = (href: string) => {
    if (href === '/admin' || href === '/employee') {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navLinkClass = (active: boolean) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      active ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-100 hover:bg-white/10 hover:text-white'
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-navy-900 text-white">
      <div className="px-5 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gold-500 text-navy-950 font-bold flex items-center justify-center text-sm shadow-sm">
            WP
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">WorkPulse</p>
            <p className="text-xs text-navy-200">
              {user?.role === 'admin' ? 'Admin workspace' : 'Employee workspace'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-2 rounded-lg text-navy-200 hover:text-white hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
        <div>
          <p className="px-3.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-navy-300">
            Menu
          </p>
          <div className="space-y-1">
            {navItems.map((item) => {
              const active = isNavActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={navLinkClass(active)}
                >
                  <Icon className={`h-[18px] w-[18px] ${active ? 'text-navy-700' : 'text-navy-300'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-3.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-navy-300">
            Account
          </p>
          <Link
            href="/change-password"
            aria-current={pathname === '/change-password' ? 'page' : undefined}
            className={navLinkClass(pathname === '/change-password')}
          >
            <KeyRound className="h-[18px] w-[18px] text-navy-300" />
            <span>Change Password</span>
          </Link>
        </div>
      </nav>

      <div className="p-4 m-3 rounded-2xl bg-white/5 border border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-10 w-10 rounded-full bg-gold-500/90 flex items-center justify-center text-sm font-bold text-navy-950 shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.fullName}</p>
            <p className="text-xs text-navy-300 truncate">
              {user?.employeeId} · {user?.department}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold bg-white/10 hover:bg-rose-500/90 text-white transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] z-10 shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-navy-900 truncate">{title}</h1>
                {subtitle && <p className="text-xs sm:text-sm text-slate-500 truncate">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {actions}
              {todayLabel && (
                <span className="hidden xl:inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 text-xs font-medium text-slate-600">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {todayLabel}
                </span>
              )}
              <div
                className="hidden sm:flex h-9 w-9 rounded-full bg-navy-900 text-gold-400 items-center justify-center text-xs font-bold"
                title={user?.fullName}
              >
                {initials}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-3 shadow-[0_-4px_12px_rgba(15,30,61,0.06)]"
        aria-label="Quick navigation"
      >
        {navItems.map((item) => {
          const active = isNavActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                active ? 'text-navy-900' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <span className={`px-4 py-1 rounded-full ${active ? 'bg-navy-50' : ''}`}>
                <Icon className="h-5 w-5" />
              </span>
              {item.shortLabel}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
