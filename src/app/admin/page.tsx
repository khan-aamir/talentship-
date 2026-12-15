import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { directoryStore } from '@/lib/data/store';
import { getVerifiedAdmin } from '@/lib/firebase/auth-server';

export const metadata: Metadata = {
  title: 'Admin Approval Dashboard',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    redirect('/login?next=/admin');
  }

  const [listings, subscriberCount] = await Promise.all([
    directoryStore.getAllListings(),
    directoryStore.getSubscriberCount(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <span className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white">
            Authenticated Admin · {admin.email}
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
            Admin Approval &amp; Sponsor ROI Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Review live Firestore submissions, manage 30-day Featured Spotlight expirations, and inspect outbound click ROI.
          </p>
        </div>
      </div>

      <AdminDashboard
        initialListings={listings}
        subscriberCount={subscriberCount}
      />
    </div>
  );
}
