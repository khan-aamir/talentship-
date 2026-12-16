import { DirectoryClient } from '@/components/directory/DirectoryClient';
import { directoryStore } from '@/lib/data/store';

export const revalidate = 60;

export default async function HomePage() {
  const listings = await directoryStore.getApprovedListings();

  return <DirectoryClient listings={listings} initialVertical="tool" />;
}
