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

  const existingSnap = await db.collection('listings').select('id').get();
  const existingIds = new Set(existingSnap.docs.map((d) => d.id));

  console.log(
    `Found ${existingIds.size} existing listings. Processing ${SEED_LISTINGS.length} seed listings idempotently...`
  );

  let insertedCount = 0;
  let preservedCount = 0;

  // Chunk writes well below Firestore's 500-op WriteBatch limit
  const operations: Array<(batch: FirebaseFirestore.WriteBatch) => void> = [];

  for (const listing of SEED_LISTINGS) {
    const docRef = db.collection('listings').doc(listing.id);
    const contactRef = docRef.collection('private').doc('contact');

    if (existingIds.has(listing.id)) {
      preservedCount += 1;
      // Preserve live clicks_count, is_featured, featured_until, status, is_verified, payment_status
      operations.push((batch) => {
        batch.set(
          docRef,
          {
            id: listing.id,
            vertical: listing.vertical,
            title: listing.title,
            slug: listing.slug,
            tagline: listing.tagline,
            description: listing.description,
            website_url: listing.website_url,
            logo_url: listing.logo_url ?? null,
            region: listing.region,
            tags: listing.tags,
            metadata: listing.metadata,
          },
          { merge: true }
        );
      });
    } else {
      insertedCount += 1;
      operations.push((batch) => {
        batch.set(
          docRef,
          {
            ...listing,
            featured_until: toTimestamp(listing.featured_until),
            created_at: toTimestamp(listing.created_at) ?? Timestamp.now(),
            updated_at: toTimestamp(listing.updated_at) ?? Timestamp.now(),
            published_at: toTimestamp(listing.published_at),
          },
          { merge: true }
        );
      });
      operations.push((batch) => {
        batch.set(
          contactRef,
          {
            contact_email: 'seed@talentship.example',
            seeded: true,
            created_at: Timestamp.now(),
          },
          { merge: true }
        );
      });
    }
  }

  // Seed sample Featured Upgrade order doc idempotently
  const sampleOrderRef = db.collection('orders').doc('seed-order-sarvam-ai');
  const existingOrder = await sampleOrderRef.get();
  if (!existingOrder.exists) {
    operations.push((batch) => {
      batch.set(
        sampleOrderRef,
        {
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
        },
        { merge: true }
      );
    });
  }

  // Seed initial newsletter subscriber idempotently
  const sampleSubRef = db
    .collection('newsletter_subscribers')
    .doc('founder@talentship.example');
  const existingSub = await sampleSubRef.get();
  if (!existingSub.exists) {
    operations.push((batch) => {
      batch.set(
        sampleSubRef,
        {
          email: 'founder@talentship.example',
          preferred_vertical: 'all',
          status: 'active',
          source: 'seed',
          subscribed_at: Timestamp.now(),
        },
        { merge: true }
      );
    });
  }

  const CHUNK_SIZE = 400;
  for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
    const batch = db.batch();
    for (const op of operations.slice(i, i + CHUNK_SIZE)) {
      op(batch);
    }
    await batch.commit();
  }

  const [totalSnap, approvedToolsSnap, approvedJobsSnap, approvedAgenciesSnap] =
    await Promise.all([
      db.collection('listings').count().get(),
      db
        .collection('listings')
        .where('status', '==', 'approved')
        .where('vertical', '==', 'tool')
        .count()
        .get(),
      db
        .collection('listings')
        .where('status', '==', 'approved')
        .where('vertical', '==', 'job')
        .count()
        .get(),
      db
        .collection('listings')
        .where('status', '==', 'approved')
        .where('vertical', '==', 'agency')
        .count()
        .get(),
    ]);

  console.log(
    `Seed complete! Inserted: ${insertedCount}, Preserved existing: ${preservedCount}`
  );
  console.log(
    `Firestore counts -> Total: ${totalSnap.data().count} | Approved Tools: ${approvedToolsSnap.data().count} | Approved Jobs: ${approvedJobsSnap.data().count} | Approved Agencies: ${approvedAgenciesSnap.data().count}`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
