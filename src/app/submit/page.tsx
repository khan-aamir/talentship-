import type { Metadata } from 'next';
import { SubmitListingForm } from '@/components/submit/SubmitListingForm';

export const metadata: Metadata = {
  title: 'Submit a Listing',
  description:
    'Submit an AI tool, tech & GCC job, or vetted B2B agency to TalentShip across India & Global Markets.',
};

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/70 dark:text-orange-300">
          TalentShip · India &amp; Global Markets
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          Submit a Listing
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          Standard listings are free after editorial verification. Upgrade to a 30-day Featured Spotlight via Razorpay (INR) or Stripe (USD).
        </p>
      </div>

      <SubmitListingForm />
    </div>
  );
}
