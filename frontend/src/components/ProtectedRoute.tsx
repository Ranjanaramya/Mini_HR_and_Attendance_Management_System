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

function FullPageLoader({ label }: { label: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 rounded-full border-3 border-navy-200 border-t-navy-800 animate-spin" />
        <p className="text-sm font-medium text-slate-600">{label}</p>
      </div>
    </div>
  );
}

export function ProtectedRoute({
  allowedRoles,
  allowPendingPasswordChange = false,
  children
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const allowedRolesKey = allowedRoles ? allowedRoles.join(',') : '';

  const isAllowedRole =
    !allowedRoles || (user ? allowedRoles.includes(user.role) : false);
  const needsPasswordChange = Boolean(user?.mustChangePassword && !allowPendingPasswordChange);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    if (needsPasswordChange) {
      router.replace('/change-password');
      return;
    }

    if (!isAllowedRole) {
      router.replace(user.role === 'admin' ? '/admin' : '/employee');
    }
  }, [user, loading, allowedRolesKey, isAllowedRole, needsPasswordChange, router]);

  if (loading) {
    return <FullPageLoader label="Loading workspace..." />;
  }

  if (!user) {
    return <FullPageLoader label="Redirecting to sign in..." />;
  }

  if (needsPasswordChange) {
    return <FullPageLoader label="Redirecting to password setup..." />;
  }

  if (!isAllowedRole) {
    return <FullPageLoader label="Redirecting to your dashboard..." />;
  }

  return <>{children}</>;
}
