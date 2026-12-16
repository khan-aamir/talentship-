'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CreditCard, ShieldAlert, Star } from 'lucide-react';
import { FEATURED_PRICING } from '@/lib/payments/pricing';
import type { ListingRegion, ListingVertical } from '@/types/listing';

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: { email?: string };
  theme?: { color?: string };
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
  modal?: { ondismiss?: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open: () => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function SubmitListingForm() {
  const router = useRouter();
  const [vertical, setVertical] = useState<ListingVertical>('tool');
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [region, setRegion] = useState<ListingRegion>('India');
  const [tagsText, setTagsText] = useState('ai, saas');
  const [contactEmail, setContactEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [upgradeFeatured, setUpgradeFeatured] = useState(false);
  const [featuredCurrency, setFeaturedCurrency] = useState<'INR' | 'USD'>('INR');

  const [pricingTier, setPricingTier] = useState<'free' | 'freemium' | 'paid' | 'open_source'>('freemium');
  const [startingPriceUsd, setStartingPriceUsd] = useState('29');
  const [aiNative, setAiNative] = useState(true);

  const [companyName, setCompanyName] = useState('');
  const [locationCity, setLocationCity] = useState('Bengaluru, India');
  const [salaryMin, setSalaryMin] = useState('4000000');
  const [salaryMax, setSalaryMax] = useState('6500000');
  const [salaryCurrency, setSalaryCurrency] = useState<'INR' | 'USD' | 'EUR' | 'GBP'>('INR');
  const [visaSponsorship, setVisaSponsorship] = useState(false);
  const [relocationSupport, setRelocationSupport] = useState(false);

  const [headquarters, setHeadquarters] = useState('Bengaluru, India');
  const [hourlyMin, setHourlyMin] = useState('50');
  const [hourlyMax, setHourlyMax] = useState('95');
  const [rateCurrency, setRateCurrency] = useState<'USD' | 'INR'>('USD');
  const [coreServicesText, setCoreServicesText] = useState('Next.js SaaS, AI Agents');

  const [submitting, setSubmitting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setStatusNote(null);

    const tags = tagsText
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 6);

    const common = {
      vertical,
      title,
      tagline,
      description,
      website_url: websiteUrl,
      logo_url: '',
      region,
      tags,
      contact_email: contactEmail,
      upgrade_featured: upgradeFeatured,
      featured_currency: featuredCurrency,
      website_confirm: honeypot,
    };

    const payload =
      vertical === 'tool'
        ? {
            ...common,
            metadata: {
              pricing_tier: pricingTier,
              starting_price_usd: startingPriceUsd ? Number(startingPriceUsd) : null,
              platforms: ['web', 'api'],
              ai_native: aiNative,
              made_in_india: region === 'India',
            },
          }
        : vertical === 'job'
        ? {
            ...common,
            metadata: {
              company_name: companyName,
              employment_type: 'full_time',
              experience_level: 'senior',
              location_city: locationCity || null,
              salary_min: salaryMin ? Number(salaryMin) : null,
              salary_max: salaryMax ? Number(salaryMax) : null,
              salary_currency: salaryCurrency,
              salary_period: 'year',
              visa_sponsorship: visaSponsorship,
              relocation_support: relocationSupport,
              apply_url: websiteUrl,
            },
          }
        : {
            ...common,
            metadata: {
              hourly_rate_min: Number(hourlyMin) || 50,
              hourly_rate_max: Number(hourlyMax) || 100,
              rate_currency: rateCurrency,
              min_project_size: '5k_25k',
              team_size: '11_50',
              headquarters,
              core_services: coreServicesText
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 6),
              case_study_url: '',
            },
          };

    try {
      const createRes = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const createData = await createRes.json();
      if (!createRes.ok || !createData.listing?.id) {
        setError(createData.error || 'Please check form fields and try again.');
        setSubmitting(false);
        return;
      }

      const listingId = String(createData.listing.id);

      // Standard free submission
      if (!upgradeFeatured) {
        router.push(`/submit/success?mode=free&listingId=${encodeURIComponent(listingId)}`);
        return;
      }

      // Featured Upgrade: INR via Razorpay
      if (featuredCurrency === 'INR') {
        setStatusNote('Initializing Razorpay INR checkout...');
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setError('Could not load Razorpay Checkout script. Please check your connection.');
          setSubmitting(false);
          return;
        }

        const rzpRes = await fetch('/api/checkout/razorpay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ listingId }),
        });
        const rzpData = await rzpRes.json();
        if (!rzpRes.ok || !rzpData.razorpayOrderId) {
          setError(rzpData.error || 'Could not initialize Razorpay order.');
          setSubmitting(false);
          return;
        }

        const rzp = new window.Razorpay({
          key: rzpData.keyId,
          amount: rzpData.amount,
          currency: 'INR',
          name: 'TalentShip',
          description: `30-Day Featured Listing: ${title}`,
          order_id: rzpData.razorpayOrderId,
          prefill: { email: contactEmail },
          theme: { color: '#ea580c' },
          handler: async (resp) => {
            setStatusNote('Verifying payment signature...');
            const verifyRes = await fetch('/api/checkout/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId: rzpData.orderId,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              setError(verifyData.error || 'Payment signature verification failed.');
              setSubmitting(false);
              return;
            }
            router.push(
              `/submit/success?provider=razorpay&orderId=${encodeURIComponent(rzpData.orderId)}`
            );
          },
          modal: {
            ondismiss: () => {
              setSubmitting(false);
              setStatusNote(null);
              setError(
                'Razorpay checkout was closed before payment completed. Your listing remains saved as pending (unpaid).'
              );
            },
          },
        });
        rzp.open();
        return;
      }

      // Featured Upgrade: USD via Stripe Checkout
      setStatusNote('Redirecting to Stripe USD Checkout...');
      const stripeRes = await fetch('/api/checkout/stripe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId }),
      });
      const stripeData = await stripeRes.json();
      if (!stripeRes.ok || !stripeData.url) {
        setError(stripeData.error || 'Could not create Stripe Checkout session.');
        setSubmitting(false);
        return;
      }

      window.location.assign(stripeData.url);
    } catch {
      setError('Network error submitting listing.');
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-slate-500';
  const nestedInputClass =
    'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-slate-500';

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8"
    >
      {/* Hidden Honeypot against spam bots */}
      <input
        type="text"
        name="website_confirm"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      {/* Vertical Selector */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          1. Select Vertical
        </label>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(
            [
              { id: 'tool', label: 'AI & SaaS Tool' },
              { id: 'job', label: 'Tech / GCC Job' },
              { id: 'agency', label: 'Vetted B2B Agency' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setVertical(item.id)}
              className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                vertical === item.id
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Shared Fields */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Title *
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              vertical === 'tool'
                ? 'e.g., Sarvam AI'
                : vertical === 'job'
                ? 'e.g., Senior Rust Infrastructure Engineer'
                : 'e.g., PixelCraft AI Studio'
            }
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            One-line Tagline * (10–140 chars)
          </label>
          <input
            required
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Crisp summary shown on directory cards..."
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {vertical === 'job' ? 'Apply / Careers URL *' : 'Website URL *'}
          </label>
          <input
            type="url"
            required
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://..."
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Region *
          </label>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value as ListingRegion)}
            className={inputClass}
          >
            <option value="India">India</option>
            <option value="Global">Global</option>
            <option value="Remote">Remote</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Tags (comma-separated, max 6) *
          </label>
          <input
            required
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="ai, nextjs, fintech"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Contact Email * (private, for review &amp; receipts)
          </label>
          <input
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="founder@company.com"
            className={inputClass}
          />
        </div>
      </div>

      {/* Category-Specific Metadata */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          2. {vertical === 'tool' ? 'Product' : vertical === 'job' ? 'Role & Compensation' : 'Agency'} Metadata
        </h3>

        {vertical === 'tool' && (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pricing Tier
              </label>
              <select
                value={pricingTier}
                onChange={(e) => setPricingTier(e.target.value as typeof pricingTier)}
                className={nestedInputClass}
              >
                <option value="free">Free</option>
                <option value="freemium">Freemium</option>
                <option value="paid">Paid</option>
                <option value="open_source">Open Source</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Starting USD/mo
              </label>
              <input
                type="number"
                value={startingPriceUsd}
                onChange={(e) => setStartingPriceUsd(e.target.value)}
                className={nestedInputClass}
              />
            </div>
            <label className="flex items-center gap-2 pt-6 text-sm font-medium text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={aiNative}
                onChange={(e) => setAiNative(e.target.checked)}
                className="h-4 w-4 accent-slate-900 dark:accent-orange-500"
              />
              AI-Native Product
            </label>
          </div>
        )}

        {vertical === 'job' && (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Company Name *
              </label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., Monzo Bank"
                className={nestedInputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                City / Hub
              </label>
              <input
                value={locationCity}
                onChange={(e) => setLocationCity(e.target.value)}
                placeholder="Bengaluru / London / Remote"
                className={nestedInputClass}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Currency
                </label>
                <select
                  value={salaryCurrency}
                  onChange={(e) => setSalaryCurrency(e.target.value as typeof salaryCurrency)}
                  className={nestedInputClass}
                >
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Salary Min
                </label>
                <input
                  type="number"
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  className={nestedInputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Salary Max
                </label>
                <input
                  type="number"
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  className={nestedInputClass}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={visaSponsorship}
                onChange={(e) => setVisaSponsorship(e.target.checked)}
                className="h-4 w-4 accent-slate-900 dark:accent-orange-500"
              />
              Offers Visa Sponsorship
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={relocationSupport}
                onChange={(e) => setRelocationSupport(e.target.checked)}
                className="h-4 w-4 accent-slate-900 dark:accent-orange-500"
              />
              Relocation Package Included
            </label>
          </div>
        )}

        {vertical === 'agency' && (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Headquarters *
              </label>
              <input
                required
                value={headquarters}
                onChange={(e) => setHeadquarters(e.target.value)}
                className={nestedInputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Core Services *
              </label>
              <input
                required
                value={coreServicesText}
                onChange={(e) => setCoreServicesText(e.target.value)}
                className={nestedInputClass}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Currency
                </label>
                <select
                  value={rateCurrency}
                  onChange={(e) => setRateCurrency(e.target.value as 'USD' | 'INR')}
                  className={nestedInputClass}
                >
                  <option value="USD">USD/hr</option>
                  <option value="INR">INR/hr</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Min Rate
                </label>
                <input
                  type="number"
                  value={hourlyMin}
                  onChange={(e) => setHourlyMin(e.target.value)}
                  className={nestedInputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Max Rate
                </label>
                <input
                  type="number"
                  value={hourlyMax}
                  onChange={(e) => setHourlyMax(e.target.value)}
                  className={nestedInputClass}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Detailed Description * (min 25 chars)
        </label>
        <textarea
          required
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Explain key capabilities, tech stack, or role details..."
          className={inputClass}
        />
      </div>

      {/* Featured Upgrade Checkout */}
      <div
        className={`rounded-xl border p-4 transition-colors ${
          upgradeFeatured
            ? 'border-amber-400 bg-amber-50/70 dark:border-amber-500/60 dark:bg-amber-950/30'
            : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
        }`}
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={upgradeFeatured}
              onChange={(e) => setUpgradeFeatured(e.target.checked)}
              className="mt-1 h-4 w-4 accent-amber-600"
            />
            <div>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-50">
                <Star className="h-4 w-4 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400" />
                30-Day Featured Upgrade (Auto-expires via featured_until)
              </span>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Pin to top of your vertical, highlight border, newsletter spotlight, and Sponsor ROI click analytics.
              </p>
            </div>
          </label>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setFeaturedCurrency('INR')}
              className={`rounded-md px-2.5 py-1 ${
                featuredCurrency === 'INR'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {FEATURED_PRICING.INR.displayAmount} (Razorpay)
            </button>
            <button
              type="button"
              onClick={() => setFeaturedCurrency('USD')}
              className={`rounded-md px-2.5 py-1 ${
                featuredCurrency === 'USD'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {FEATURED_PRICING.USD.displayAmount} (Stripe)
            </button>
          </div>
        </div>
      </div>

      {statusNote && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200">
          {statusNote}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Protected by honeypot + IP rate limiting. Submissions remain pending until editorial review.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60"
        >
          {upgradeFeatured && <CreditCard className="h-4 w-4" />}
          {submitting
            ? 'Processing...'
            : upgradeFeatured
            ? `Submit & Pay (${FEATURED_PRICING[featuredCurrency].displayAmount})`
            : 'Submit Free Listing'}
        </button>
      </div>
    </form>
  );
}
