'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Mail, X } from 'lucide-react';
import type { ListingVertical } from '@/types/listing';

export function StickyNewsletterBar() {
  const [dismissed, setDismissed] = useState(true);
  const [email, setEmail] = useState('');
  const [vertical, setVertical] = useState<'all' | ListingVertical>('all');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('talentship_newsletter_dismissed');
      if (!saved) {
        setDismissed(false);
      }
    } catch {
      setDismissed(false);
    }
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem('talentship_newsletter_dismissed', '1');
    } catch {
      // ignore storage failure
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('submitting');
    setMessage('');

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          preferred_vertical: vertical,
          company_fax: honeypot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || 'Could not subscribe');
        return;
      }
      setStatus('success');
      setMessage(
        `Subscribed to TalentShip Weekly! Joined ${data.count?.toLocaleString() ?? '1,420+'} builders.`
      );
      setEmail('');
      try {
        localStorage.setItem('talentship_newsletter_dismissed', '1');
      } catch {
        // ignore
      }
    } catch {
      setStatus('error');
      setMessage('Network error. Please retry.');
    }
  };

  if (dismissed) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 text-slate-900 shadow-2xl backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-50">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5 pr-6">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600 dark:bg-orange-950/70 dark:text-orange-400">
            <Mail className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold sm:text-sm">
              TalentShip Weekly Digest
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Curated AI Tools, Tech &amp; GCC Jobs, and Vetted B2B Agencies every Monday.
            </p>
          </div>
        </div>

        {status === 'success' ? (
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 sm:text-sm">
            <CheckCircle2 className="h-4 w-4" />
            <span>{message}</span>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close newsletter bar"
              className="ml-2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
            {/* Hidden honeypot field against spam bots */}
            <input
              type="text"
              name="company_fax"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
            />

            <select
              aria-label="Preferred digest vertical"
              value={vertical}
              onChange={(e) => setVertical(e.target.value as 'all' | ListingVertical)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="all">All Verticals</option>
              <option value="tool">AI &amp; SaaS Tools</option>
              <option value="job">Tech &amp; GCC Jobs</option>
              <option value="agency">B2B Agencies</option>
            </select>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-48 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 sm:w-56"
            />

            <button
              type="submit"
              disabled={status === 'submitting'}
              className="rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-orange-500 disabled:opacity-60"
            >
              {status === 'submitting' ? 'Joining...' : 'Join Digest'}
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss newsletter signup"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {status === 'error' && (
              <span className="w-full text-[11px] text-rose-600 dark:text-rose-400">
                {message}
              </span>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
