'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { emitTabChange } from '@/lib/utils/directory-url';
import type { ListingVertical } from '@/types/listing';

export function Footer() {
  const pathname = usePathname();

  const handleFooterTab = (
    e: React.MouseEvent<HTMLAnchorElement>,
    vertical: ListingVertical
  ) => {
    if (pathname !== '/') return;
    e.preventDefault();
    const params = new URLSearchParams(window.location.search);
    params.set('tab', vertical);
    params.delete('category');
    params.delete('tags');
    params.delete('visa');
    params.delete('pricing');
    window.history.replaceState(null, '', `/?${params.toString()}`);
    emitTabChange(vertical);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Image
              src="/logo-craftcrew.svg"
              alt="CraftCrew logo"
              width={40}
              height={40}
              className="h-10 w-10 rounded-lg object-contain shadow-xs"
            />
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
              CraftCrew
            </span>
          </Link>
          <p className="mt-1.5 max-w-md text-xs text-slate-600 dark:text-slate-400">
            Curated AI Tools, Tech &amp; GCC Jobs, and Vetted B2B Agencies across India &amp; Global Markets.
          </p>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            © 2026 CraftCrew · Contact:{' '}
            <a
              href="mailto:hello@craftcrew.in"
              className="font-medium text-slate-700 hover:text-orange-600 dark:text-slate-300 dark:hover:text-orange-400"
            >
              hello@craftcrew.in
            </a>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <Link
            href="/?tab=tool"
            onClick={(e) => handleFooterTab(e, 'tool')}
            className="hover:text-slate-900 dark:hover:text-slate-100"
          >
            AI &amp; SaaS Tools
          </Link>
          <Link
            href="/?tab=job"
            onClick={(e) => handleFooterTab(e, 'job')}
            className="hover:text-slate-900 dark:hover:text-slate-100"
          >
            Tech &amp; GCC Jobs
          </Link>
          <Link
            href="/?tab=agency"
            onClick={(e) => handleFooterTab(e, 'agency')}
            className="hover:text-slate-900 dark:hover:text-slate-100"
          >
            Vetted Agencies
          </Link>
          <Link href="/submit" className="hover:text-slate-900 dark:hover:text-slate-100">
            Submit Listing
          </Link>
          <Link href="/privacy" className="hover:text-slate-900 dark:hover:text-slate-100">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-slate-900 dark:hover:text-slate-100">
            Terms
          </Link>
          <Link href="/refund-policy" className="hover:text-slate-900 dark:hover:text-slate-100">
            Refund Policy
          </Link>
          <Link href="/sitemap.xml" className="hover:text-slate-900 dark:hover:text-slate-100">
            Sitemap
          </Link>
        </div>
      </div>
    </footer>
  );
}
