import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy',
  description: 'Refund and cancellation policy for TalentShip Featured Listing Upgrades.',
  alternates: { canonical: '/refund-policy' },
};

export default function RefundPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Cancellation &amp; Refund Policy
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Last updated: December 15, 2026 · TalentShip (https://thetalentship.in)
        </p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <section>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              1. Rejected Listings (Full Refund)
            </h2>
            <p className="mt-1">
              If a paid Featured Listing submission is rejected during editorial review for not meeting TalentShip directory guidelines, a 100% refund is initiated back to the original Razorpay or Stripe payment method within 5–7 business days.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              2. Active Featured Placements
            </h2>
            <p className="mt-1">
              Once a Featured Listing is approved and published live on TalentShip, the 30-day promotional placement is non-refundable except in cases of duplicate accidental charges or verified technical downtime.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              3. Support &amp; Disputes
            </h2>
            <p className="mt-1">
              To request a refund for a duplicate charge or rejected listing, email{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200">
                khan.aamir2299@gmail.com
              </span>{' '}
              with your Order ID.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
