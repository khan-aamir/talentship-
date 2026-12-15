'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import {
  BadgeCheck,
  Check,
  LogOut,
  MousePointerClick,
  Star,
  Users,
  X,
} from 'lucide-react';
import { getFirebaseClientAuth } from '@/lib/firebase/client';
import { formatDaysRemaining } from '@/lib/utils/formatters';
import { isActiveFeatured, type Listing, type ListingStatus } from '@/types/listing';

interface AdminDashboardProps {
  initialListings: Listing[];
  subscriberCount: number;
}

export function AdminDashboard({
  initialListings,
  subscriberCount,
}: AdminDashboardProps) {
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>(initialListings);
  const [tab, setTab] = useState<ListingStatus>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleSignOut = async () => {
    await fetch('/api/auth/session', { method: 'DELETE' });
    try {
      await signOut(getFirebaseClientAuth());
    } catch {
      // ignore client signout errors if already signed out
    }
    router.push('/login');
    router.refresh();
  };

  const patchListing = async (
    id: string,
    patch: { status?: ListingStatus; is_verified?: boolean; is_featured?: boolean }
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/listings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.ok && data.listing) {
        setListings((prev) =>
          prev.map((item) => (item.id === id ? data.listing : item))
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const counts = {
    pending: listings.filter((l) => l.status === 'pending').length,
    approved: listings.filter((l) => l.status === 'approved').length,
    rejected: listings.filter((l) => l.status === 'rejected').length,
  };

  const totalClicks = listings.reduce((sum, l) => sum + l.clicks_count, 0);
  const visible = listings.filter((l) => l.status === tab);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pending Queue
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
            {counts.pending}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Live Approved
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {counts.approved}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <MousePointerClick className="h-3.5 w-3.5" /> Outbound Clicks (ROI)
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
            {totalClicks.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Users className="h-3.5 w-3.5" /> Weekly Subscribers
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-orange-600 tabular-nums dark:text-orange-400">
            {subscriberCount.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Queue Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          {(['pending', 'approved', 'rejected'] as const).map((statusKey) => (
            <button
              key={statusKey}
              type="button"
              onClick={() => setTab(statusKey)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                tab === statusKey
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {statusKey} ({counts[statusKey]})
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {/* Moderation Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {visible.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No listings in the {tab} queue.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {visible.map((item) => {
              const activeFeat = isActiveFeatured(item);
              const daysLeft = formatDaysRemaining(item.featured_until);

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {item.vertical}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-50">
                        {item.title}
                      </span>
                      <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300">
                        {item.region}
                      </span>
                      {item.payment_status === 'paid' && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
                          Paid Featured {daysLeft ? `(${daysLeft})` : ''}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-400">
                      {item.tagline}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      <span>Clicks: {item.clicks_count}</span>
                      <span>Slug: /{item.slug}</span>
                      {item.status === 'approved' && (
                        <Link
                          href={`/listing/${item.slug}`}
                          className="font-sans font-semibold text-orange-600 hover:underline dark:text-orange-400"
                        >
                          View Live →
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() =>
                        patchListing(item.id, { is_verified: !item.is_verified })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        item.is_verified
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {item.is_verified ? 'Verified' : 'Verify'}
                    </button>

                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() =>
                        patchListing(item.id, { is_featured: !activeFeat })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        activeFeat
                          ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-600/60 dark:bg-amber-950/70 dark:text-amber-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                      {activeFeat ? 'Featured (30d)' : 'Feature'}
                    </button>

                    {item.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => patchListing(item.id, { status: 'approved' })}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    )}

                    {item.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => patchListing(item.id, { status: 'rejected' })}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
