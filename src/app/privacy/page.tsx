import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How TalentShip collects, stores, and protects submitter and subscriber data.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Privacy Policy
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Last updated: December 15, 2026 · TalentShip (https://thetalentship.in)
        </p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <section>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              1. Information We Collect
            </h2>
            <p className="mt-1">
              When you submit a listing or subscribe to the TalentShip Weekly Digest, we collect the listing metadata you provide, your contact email (kept private in restricted Firestore subcollections for moderation and billing receipts), and aggregated outbound click counts.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              2. Payment Processing
            </h2>
            <p className="mt-1">
              Featured Upgrade payments are processed securely by Razorpay (INR) and Stripe (USD). TalentShip never stores raw credit card, UPI, or bank credentials on its servers.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">
              3. Data Retention &amp; Contact
            </h2>
            <p className="mt-1">
              You may request removal or correction of your listing or subscriber record at any time by contacting{' '}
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
