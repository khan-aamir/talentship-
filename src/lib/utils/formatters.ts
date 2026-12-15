import type { AgencyMetadata, JobMetadata, ToolMetadata } from '@/types/listing';

export function formatSalaryRange(meta: JobMetadata): string {
  const { salary_min, salary_max, salary_currency, salary_period } = meta;
  if (!salary_min && !salary_max) return 'Comp Disclosed on Apply';

  const periodSuffix = salary_period === 'month' ? '/mo' : '/yr';

  if (salary_currency === 'INR') {
    const formatInr = (val: number) => {
      if (val >= 100000) {
        const lakhs = val / 100000;
        return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)}L`;
      }
      return `₹${val.toLocaleString('en-IN')}`;
    };
    if (salary_min && salary_max) return `${formatInr(salary_min)} – ${formatInr(salary_max)}${periodSuffix}`;
    return `${formatInr((salary_min ?? salary_max)!)}${periodSuffix}`;
  }

  const symbol = salary_currency === 'EUR' ? '€' : salary_currency === 'GBP' ? '£' : '$';
  const formatCompact = (val: number) => {
    if (val >= 1000) {
      const k = val / 1000;
      return `${symbol}${Number.isInteger(k) ? k : k.toFixed(0)}k`;
    }
    return `${symbol}${val}`;
  };

  if (salary_min && salary_max) return `${formatCompact(salary_min)} – ${formatCompact(salary_max)}${periodSuffix}`;
  return `${formatCompact((salary_min ?? salary_max)!)}${periodSuffix}`;
}

export function formatToolPricing(meta: ToolMetadata): string {
  const tierLabels: Record<ToolMetadata['pricing_tier'], string> = {
    free: 'Free',
    freemium: 'Freemium',
    paid: 'Paid',
    open_source: 'Open Source',
  };

  const label = tierLabels[meta.pricing_tier];
  if (meta.pricing_tier === 'free' || meta.pricing_tier === 'open_source') {
    return label;
  }

  if (meta.starting_price_usd && meta.starting_price_inr) {
    return `${label} · $${meta.starting_price_usd}/₹${meta.starting_price_inr.toLocaleString('en-IN')}`;
  }
  if (meta.starting_price_usd) {
    return `${label} · From $${meta.starting_price_usd}`;
  }
  if (meta.starting_price_inr) {
    return `${label} · From ₹${meta.starting_price_inr.toLocaleString('en-IN')}`;
  }
  return label;
}

export function formatAgencyRate(meta: AgencyMetadata): string {
  const sym = meta.rate_currency === 'INR' ? '₹' : '$';
  return `${sym}${meta.hourly_rate_min.toLocaleString()} – ${sym}${meta.hourly_rate_max.toLocaleString()}/hr`;
}

export function formatProjectSize(size: AgencyMetadata['min_project_size']): string {
  const map: Record<AgencyMetadata['min_project_size'], string> = {
    under_5k: '<$5k min',
    '5k_25k': '$5k–$25k min',
    '25k_100k': '$25k–$100k min',
    '100k_plus': '$100k+ min',
  };
  return map[size];
}

export function formatDaysRemaining(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const diffMs = new Date(isoDate).getTime() - Date.now();
  if (diffMs <= 0) return 'Expired';
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return `${days}d left`;
}
