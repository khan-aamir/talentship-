import type { Metadata } from 'next';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { StickyNewsletterBar } from '@/components/layout/StickyNewsletterBar';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import './globals.css';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://craftcrew.in';
const TAGLINE =
  'Curated AI Tools, Tech & GCC Jobs, and Vetted B2B Agencies across India & Global Markets';

export const metadata: Metadata = {
  metadataBase: new URL('https://craftcrew.in'),
  title: {
    default: `CraftCrew — ${TAGLINE}`,
    template: '%s | CraftCrew',
  },
  description: TAGLINE,
  openGraph: {
    title: `CraftCrew — ${TAGLINE}`,
    description: TAGLINE,
    url: SITE_URL,
    siteName: 'CraftCrew',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `CraftCrew — ${TAGLINE}`,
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
          <Navbar />
          <main className="flex-1 pb-24">{children}</main>
          <Footer />
          <StickyNewsletterBar />
        </ThemeProvider>
      </body>
    </html>
  );
}
