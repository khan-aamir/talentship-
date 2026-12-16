import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { StickyNewsletterBar } from '@/components/layout/StickyNewsletterBar';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { getAppUrl } from '@/lib/payments/pricing';
import './globals.css';

const SITE_URL = getAppUrl();
const TAGLINE =
  'Curated AI Tools, Tech & GCC Jobs, and Vetted B2B Agencies across India & Global Markets';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `TalentShip — ${TAGLINE}`,
    template: '%s | TalentShip',
  },
  description: TAGLINE,
  openGraph: {
    title: `TalentShip — ${TAGLINE}`,
    description: TAGLINE,
    siteName: 'TalentShip',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TalentShip',
    description: TAGLINE,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="flex min-h-screen flex-col bg-[#FAFAFA] font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-50"
      >
        <ThemeProvider>
          <Suspense
            fallback={
              <div className="h-14 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950" />
            }
          >
            <Navbar />
          </Suspense>
          <main className="flex-1 pb-24">{children}</main>
          <Footer />
          <StickyNewsletterBar />
        </ThemeProvider>
      </body>
    </html>
  );
}
