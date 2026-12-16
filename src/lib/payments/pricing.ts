export const FEATURED_DURATION_DAYS = 30;
export const FEATURED_DURATION_MS = FEATURED_DURATION_DAYS * 24 * 60 * 60 * 1000;

export const FEATURED_PRICING = {
  INR: {
    currency: 'INR' as const,
    amountMinorUnits: 249900, // ₹2,499.00 in paise
    displayAmount: '₹2,499',
    provider: 'razorpay' as const,
  },
  USD: {
    currency: 'USD' as const,
    amountMinorUnits: 2900, // $29.00 in cents
    displayAmount: '$29',
    provider: 'stripe' as const,
  },
} as const;

export function getAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://thetalentship.in'
  ).replace(/\/$/, '');
}
