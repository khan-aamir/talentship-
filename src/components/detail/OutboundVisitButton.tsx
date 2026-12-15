'use client';

import { ArrowUpRight } from 'lucide-react';
import { trackOutboundClick } from '@/components/directory/ListingCard';

export function OutboundVisitButton({
  listingId,
  href,
  label,
}: {
  listingId: string;
  href: string;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackOutboundClick(listingId)}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-600 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-orange-500 dark:hover:text-white"
    >
      {label}
      <ArrowUpRight className="h-4 w-4" />
    </a>
  );
}
