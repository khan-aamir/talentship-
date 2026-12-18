'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Briefcase, Building2, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import {
  emitTabChange,
  parseVerticalParam,
  TAB_CHANGE_EVENT,
} from '@/lib/utils/directory-url';
import type { ListingVertical } from '@/types/listing';

interface NavbarProps {
  activeVertical?: ListingVertical;
}

const TABS: Array<{
  id: ListingVertical;
  label: string;
  href: string;
  icon: typeof Sparkles;
}> = [
  { id: 'tool', label: 'AI & SaaS Tools', href: '/?tab=tool', icon: Sparkles },
  { id: 'job', label: 'Tech & Relocation Jobs', href: '/?tab=job', icon: Briefcase },
  { id: 'agency', label: 'Vetted B2B Agencies', href: '/?tab=agency', icon: Building2 },
];

export function Navbar({ activeVertical }: NavbarProps) {
  const pathname = usePathname();
  const [homeVertical, setHomeVertical] = useState<ListingVertical>('tool');

  useEffect(() => {
    if (pathname !== '/') return;

    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const parsed = parseVerticalParam(params);
      setHomeVertical(parsed ?? 'tool');
    };

    const onTabChange = (e: Event) => {
      const detail = (e as CustomEvent<{ vertical?: ListingVertical }>).detail;
      if (detail?.vertical) {
        setHomeVertical(detail.vertical);
      }
    };

    syncFromUrl();
    window.addEventListener(TAB_CHANGE_EVENT, onTabChange);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener(TAB_CHANGE_EVENT, onTabChange);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, [pathname]);

  const resolvedVertical: ListingVertical | undefined = (() => {
    if (activeVertical) return activeVertical;
    if (pathname.startsWith('/tools')) return 'tool';
    if (pathname.startsWith('/jobs')) return 'job';
    if (pathname.startsWith('/agencies')) return 'agency';
    if (pathname === '/') return homeVertical;
    return undefined;
  })();

  const handleTabClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    vertical: ListingVertical
  ) => {
    if (pathname !== '/') return; // Allow standard navigation back to "/" from subpages
    e.preventDefault();
    const params = new URLSearchParams(window.location.search);
    params.set('tab', vertical);
    params.delete('category');
    params.delete('tags');
    params.delete('visa');
    params.delete('pricing');
    window.history.replaceState(null, '', `/?${params.toString()}`);
    setHomeVertical(vertical);
    emitTabChange(vertical);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo-craftcrew.svg"
              alt="CraftCrew logo"
              width={40}
              height={40}
              priority
              className="h-10 w-10 rounded-lg object-contain shadow-xs"
            />
            <div className="leading-tight">
              <span className="flex items-center text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
                CraftCrew
                <span className="ml-1 rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-600 dark:bg-orange-950/70 dark:text-orange-400">
                  .in
                </span>
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                India &amp; Global Tech Ecosystem
              </span>
            </div>
          </Link>

          <nav aria-label="Primary Verticals" className="hidden items-center gap-1 md:flex">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = resolvedVertical === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  onClick={(e) => handleTabClick(e, tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              pathname === '/admin'
                ? 'border-slate-900 bg-slate-100 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Admin
          </Link>

          <ThemeToggle />

          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-orange-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Submit a Listing
          </Link>
        </div>
      </div>

      {/* Mobile vertical switcher */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 dark:border-slate-800 md:hidden">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = resolvedVertical === tab.id;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              onClick={(e) => handleTabClick(e, tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                isActive
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Icon className="h-3 w-3" />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
