import { loadEnvConfig } from '@next/env';
import { Timestamp } from 'firebase-admin/firestore';
import { SEED_LISTINGS } from '../src/lib/data/seed-listings';
import { getAdminDb } from '../src/lib/firebase/admin';

function toTimestamp(iso?: string | null): Timestamp | null {
  if (!iso) return null;
  return Timestamp.fromDate(new Date(iso));
}

async function main() {
  loadEnvConfig(process.cwd());
  const db = getAdminDb();

  console.log(`Seeding ${SEED_LISTINGS.length} listings into Firestore...`);

  const batch = db.batch();
  for (const listing of SEED_LISTINGS) {
    const docRef = db.collection('listings').doc(listing.id);
    batch.set(docRef, {
      ...listing,
      featured_until: toTimestamp(listing.featured_until),
      created_at: toTimestamp(listing.created_at) ?? Timestamp.now(),
      updated_at: toTimestamp(listing.updated_at) ?? Timestamp.now(),
      published_at: toTimestamp(listing.published_at),
    });

    const contactRef = docRef.collection('private').doc('contact');
    batch.set(contactRef, {
      contact_email: 'seed@talentship.example',
      seeded: true,
      created_at: Timestamp.now(),
    });
  }

  // Seed a sample Featured Upgrade order doc
  const sampleOrderRef = db.collection('orders').doc('seed-order-sarvam-ai');
  batch.set(sampleOrderRef, {
    id: 'seed-order-sarvam-ai',
    listing_id: 'tool-sarvam-ai',
    listing_slug: 'sarvam-ai',
    provider: 'razorpay',
    currency: 'INR',
    amount_minor_units: 249900,
    status: 'paid',
    provider_order_id: 'order_seed_sarvam_01',
    submitted_by_uid: null,
    created_at: Timestamp.now(),
    paid_at: Timestamp.now(),
  });

  // Seed an initial newsletter subscriber
  const sampleSubRef = db
    .collection('newsletter_subscribers')
    .doc('founder@talentship.example');
  batch.set(sampleSubRef, {
    email: 'founder@talentship.example',
    preferred_vertical: 'all',
    status: 'active',
    source: 'seed',
    subscribed_at: Timestamp.now(),
  });

  await batch.commit();

  const snap = await db.collection('listings').count().get();
  console.log(`Seed complete! Total listings in Firestore: ${snap.data().count}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
