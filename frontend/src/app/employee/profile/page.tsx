'use client';

import React from 'react';
import Link from 'next/link';
import { Briefcase, Building2, IdCard, KeyRound, Mail, Phone, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';

export default function EmployeeProfilePage() {
  const { user } = useAuth();

  return (
    <ProtectedRoute allowedRoles={['employee']}>
      <AppShell
        title="My Profile"
        subtitle="View your employee details and account security settings"
        actions={
          <Link
            href="/change-password"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-navy-900 text-white hover:bg-navy-800 transition"
          >
            <KeyRound className="h-4 w-4" />
            <span>Change Password</span>
          </Link>
        }
      >
        {user && (
          <div className="max-w-3xl bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="bg-navy-900 text-white px-6 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-gold-500 text-navy-950 font-extrabold text-lg flex items-center justify-center shadow">
                  {user.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl font-bold">{user.fullName}</h2>
                  <p className="text-sm text-navy-200">
                    {user.designation} · {user.department}
                  </p>
                </div>
              </div>
              <StatusBadge variant="success" dot>
                Active Employee
              </StatusBadge>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex items-start gap-3">
                <IdCard className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Employee ID
                  </p>
                  <p className="text-sm font-mono font-semibold text-navy-900 mt-0.5">
                    {user.employeeId}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Email Address
                  </p>
                  <p className="text-sm font-medium text-slate-800 mt-0.5">{user.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Phone Number
                  </p>
                  <p className="text-sm font-medium text-slate-800 mt-0.5">{user.phoneNumber}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2 className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Department
                  </p>
                  <p className="text-sm font-medium text-slate-800 mt-0.5">{user.department}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Briefcase className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Designation
                  </p>
                  <p className="text-sm font-medium text-slate-800 mt-0.5">{user.designation}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck className="h-4 w-4 text-navy-600 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Account Role
                  </p>
                  <p className="text-sm font-medium text-slate-800 mt-0.5 capitalize">{user.role}</p>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
              Need to update your profile details? Please contact your HR Administrator.
            </div>
          </div>
        )}
      </AppShell>
    </ProtectedRoute>
  );
}
