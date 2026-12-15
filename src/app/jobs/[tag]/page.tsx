import type { Metadata } from 'next';
import { buildTagPageMetadata, TagLandingPage } from '@/components/directory/TagLandingPage';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const { tag } = await params;
  return buildTagPageMetadata('job', tag);
}

export default async function JobsByTagPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = await params;
  return <TagLandingPage vertical="job" rawTag={tag} />;
}
