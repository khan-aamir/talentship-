import { Suspense } from 'react';
import { directoryStore } from '@/lib/data/store';
import { DirectoryClient } from '@/components/directory/DirectoryClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const listings = await directoryStore.getApprovedListings();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 text-sm text-slate-500 dark:text-slate-400">
          Loading directory...
        </div>
      }
    >
      <DirectoryClient listings={listings} initialVertical="tool" />
    </Suspense>
  );
}
