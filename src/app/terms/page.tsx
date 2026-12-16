import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms governing directory submissions, editorial approval, and featured placements on TalentShip.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Terms of Service
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Last updated: December 15, 2026 · TalentShip (https://thetalentship.in)
        </p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <section>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              1. Directory Submissions &amp; Editorial Review
            </h2>
            <p className="mt-1">
              All submitted AI/SaaS tools, tech &amp; relocation jobs, and B2B agencies must provide accurate, non-misleading details. TalentShip reserves the right to approve, edit tags/formatting, or reject listings that violate quality standards.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              2. 30-Day Featured Upgrades
            </h2>
            <p className="mt-1">
              Purchasing a Featured Upgrade (₹2,499 INR via Razorpay or $29 USD via Stripe) grants 30 days of pinned spotlight placement starting upon payment verification (`featured_until`), subject to editorial compliance.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              3. Governing Law &amp; Contact
            </h2>
            <p className="mt-1">
              Questions regarding these terms may be sent to{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200">
                khan.aamir2299@gmail.com
              </span>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
