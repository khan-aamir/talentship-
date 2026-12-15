import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth/LoginForm';
import { getVerifiedAdmin } from '@/lib/firebase/auth-server';

export const metadata: Metadata = {
  title: 'Admin Sign In',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const admin = await getVerifiedAdmin();
  if (admin) {
    redirect('/admin');
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <Suspense fallback={<div className="h-72 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
