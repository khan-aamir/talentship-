import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Clock, CreditCard, Star } from 'lucide-react';
import { directoryStore } from '@/lib/data/store';
import { fulfillFeaturedOrder } from '@/lib/payments/fulfillment';
import { getStripeClient } from '@/lib/payments/stripe';

export const metadata: Metadata = {
  title: 'Submission Confirmation',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function SubmitSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    listingId?: string;
    orderId?: string;
    provider?: string;
    session_id?: string;
  }>;
}) {
  const params = await searchParams;
  const orderId = params.orderId?.trim();
  const sessionId = params.session_id?.trim();

  let order = orderId ? await directoryStore.getOrderById(orderId) : undefined;

  // Fallback verification if user returns from Stripe Checkout before webhook hits localhost
  if (
    order &&
    order.provider === 'stripe' &&
    order.status !== 'paid' &&
    sessionId &&
    order.provider_order_id === sessionId
  ) {
    try {
      const session = await getStripeClient().checkout.sessions.retrieve(sessionId);
      if (session.payment_status === 'paid') {
        const paymentId =
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.id;
        await fulfillFeaturedOrder({
          orderId: order.id,
          providerOrderId: session.id,
          providerPaymentId: paymentId,
        });
        order = await directoryStore.getOrderById(order.id);
      }
    } catch {
      // ignore if test key or network unavailable; webhook handles async fulfillment
    }
  }

  const resolvedListingId = order?.listing_id || params.listingId?.trim();
  const listing = resolvedListingId
    ? await directoryStore.getListingById(resolvedListingId)
    : undefined;

  const formattedAmount = order
    ? order.currency === 'INR'
      ? `₹${(order.amount_minor_units / 100).toLocaleString('en-IN')}`
      : `$${(order.amount_minor_units / 100).toFixed(2)}`
    : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50 sm:text-2xl">
              {order ? 'Payment Received & Listing Queued' : 'Submission Received'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              TalentShip Editorial &amp; Billing Confirmation
            </p>
          </div>
        </div>

        {/* Listing Summary */}
        {listing && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Submitted Listing
                </span>
                <p className="text-base font-bold text-slate-900 dark:text-slate-50">
                  {listing.title}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
                <Clock className="h-3.5 w-3.5" />
                Review Status: {listing.status}
              </span>
            </div>
            {listing.featured_until && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                30-Day Featured Spotlight active until{' '}
                {new Date(listing.featured_until).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </p>
            )}
          </div>
        )}

        {/* Order Receipt */}
        {order && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <CreditCard className="h-3.5 w-3.5" />
              Order Receipt
            </div>
            <dl className="grid grid-cols-2 gap-y-2.5 text-xs sm:text-sm">
              <dt className="text-slate-500 dark:text-slate-400">Order ID</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {order.id}
              </dd>

              <dt className="text-slate-500 dark:text-slate-400">Gateway</dt>
              <dd className="font-semibold capitalize text-slate-900 dark:text-slate-100">
                {order.provider}
              </dd>

              <dt className="text-slate-500 dark:text-slate-400">Amount</dt>
              <dd className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {formattedAmount} ({order.currency})
              </dd>

              <dt className="text-slate-500 dark:text-slate-400">Payment Status</dt>
              <dd className="font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                {order.status}
              </dd>

              {order.provider_payment_id && (
                <>
                  <dt className="text-slate-500 dark:text-slate-400">Reference ID</dt>
                  <dd className="truncate font-mono text-xs text-slate-700 dark:text-slate-300">
                    {order.provider_payment_id}
                  </dd>
                </>
              )}
            </dl>
          </div>
        )}

        <p className="mt-5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Every submission undergoes editorial verification before appearing publicly on TalentShip. Once approved by an admin, your listing and JSON-LD detail page go live immediately.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-600 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-orange-500 dark:hover:text-white"
          >
            Browse Directory
          </Link>
          <Link
            href="/admin"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Admin Review Queue →
          </Link>
        </div>
      </div>
    </div>
  );
}
