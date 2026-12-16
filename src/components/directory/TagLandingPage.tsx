import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/detail/JsonLd';
import { DirectoryClient } from '@/components/directory/DirectoryClient';
import { directoryStore } from '@/lib/data/store';
import { buildTagCollectionJsonLd } from '@/lib/seo/jsonld';
import { VERTICAL_CONFIG, type ListingVertical } from '@/types/listing';

export async function buildTagPageMetadata(
  vertical: ListingVertical,
  rawTag: string
): Promise<Metadata> {
  const tag = decodeURIComponent(rawTag).toLowerCase();
  const cfg = VERTICAL_CONFIG[vertical];
  const matches = await directoryStore.getApprovedByTag(vertical, tag);
  const titleTag = tag.toUpperCase();

  return {
    title: `Best ${titleTag} ${cfg.label} (India & Global)`,
    description: `TalentShip index of ${matches.length} curated ${tag} ${cfg.label.toLowerCase()} across India, GCC hubs, and Global Remote markets.`,
    alternates: {
      canonical: `/${cfg.routePrefix}/${encodeURIComponent(tag)}`,
    },
    openGraph: {
      title: `Best ${titleTag} ${cfg.label} | TalentShip`,
      description: `Curated ${tag} ${cfg.label.toLowerCase()} across India & Global Markets.`,
    },
  };
}

export async function TagLandingPage({
  vertical,
  rawTag,
}: {
  vertical: ListingVertical;
  rawTag: string;
}) {
  const tag = decodeURIComponent(rawTag).toLowerCase();
  const cfg = VERTICAL_CONFIG[vertical];
  const [allVerticalListings, tagMatches] = await Promise.all([
    directoryStore.getApprovedListings(vertical),
    directoryStore.getApprovedByTag(vertical, tag),
  ]);

  if (tagMatches.length === 0) {
    notFound();
  }

  return (
    <>
      <JsonLd data={buildTagCollectionJsonLd(vertical, tag, tagMatches.length)} />
      <DirectoryClient
        listings={allVerticalListings}
        initialVertical={vertical}
        lockedTag={tag}
        heading={`#${tag} — ${cfg.label}`}
        subheading={`TalentShip curated index of ${tagMatches.length} verified ${tag} listings across India & Global Markets.`}
      />
    </>
  );
}
