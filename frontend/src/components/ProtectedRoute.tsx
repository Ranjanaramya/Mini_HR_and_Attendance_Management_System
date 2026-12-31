'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/types';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  allowPendingPasswordChange?: boolean;
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  allowPendingPasswordChange = false,
  children
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    if (user.mustChangePassword && !allowPendingPasswordChange) {
      router.replace('/change-password');
      return;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace(user.role === 'admin' ? '/admin' : '/employee');
    }
  }, [user, loading, allowedRoles, allowPendingPasswordChange, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 rounded-full border-3 border-navy-200 border-t-navy-800 animate-spin" />
          <p className="text-sm font-medium text-slate-600">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;
  if (user.mustChangePassword && !allowPendingPasswordChange) return null;
  if (allowedRoles && !allowedRoles.includes(user.role)) return null;

  return <>{children}</>;
}
