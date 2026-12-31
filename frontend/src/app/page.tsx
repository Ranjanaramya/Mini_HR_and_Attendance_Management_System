'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace('/login');
    } else if (user.mustChangePassword) {
      router.replace('/change-password');
    } else if (user.role === 'admin') {
      router.replace('/admin');
    } else {
      router.replace('/employee');
    }
  }, [user, loading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 rounded-full border-3 border-navy-200 border-t-navy-900 animate-spin" />
        <p className="text-sm font-medium text-slate-600">Redirecting to your workspace...</p>
      </div>
    </div>
  );
}
