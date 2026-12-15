import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';
import { ensureUniqueSlug } from '@/lib/utils/slugify';
import type { SubmitListingInput } from '@/lib/validation/listing-schema';
import {
  isActiveFeatured,
  type Listing,
  type ListingStatus,
  type ListingVertical,
  type PaymentStatus,
} from '@/types/listing';

export interface NewsletterSubscriber {
  email: string;
  preferred_vertical: 'all' | ListingVertical;
  subscribed_at: string;
}

export interface OrderRecord {
  id: string;
  listing_id: string;
  listing_slug: string;
  provider: 'razorpay' | 'stripe';
  currency: 'INR' | 'USD';
  amount_minor_units: number;
  status: 'created' | 'paid' | 'failed';
  provider_order_id: string;
  provider_payment_id?: string | null;
  webhook_event_id?: string | null;
  submitted_by_uid?: string | null;
  created_at: string;
  paid_at?: string | null;
}

function toIsoString(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return null;
}

function docToListing(id: string, data: Record<string, unknown>): Listing {
  const nowIso = new Date().toISOString();
  return {
    id,
    vertical: data.vertical as ListingVertical,
    title: String(data.title ?? ''),
    slug: String(data.slug ?? id),
    tagline: String(data.tagline ?? ''),
    description: String(data.description ?? ''),
    website_url: String(data.website_url ?? ''),
    logo_url: (data.logo_url as string | null | undefined) ?? null,
    region: data.region as Listing['region'],
    tags: Array.isArray(data.tags) ? data.tags.map((t) => String(t).toLowerCase()) : [],
    is_verified: Boolean(data.is_verified),
    is_featured: Boolean(data.is_featured),
    featured_until: toIsoString(data.featured_until),
    clicks_count: typeof data.clicks_count === 'number' ? data.clicks_count : 0,
    status: (data.status as ListingStatus) ?? 'pending',
    payment_status: (data.payment_status as PaymentStatus) ?? 'none',
    created_at: toIsoString(data.created_at) ?? nowIso,
    updated_at: toIsoString(data.updated_at) ?? nowIso,
    published_at: toIsoString(data.published_at),
    metadata: data.metadata as Listing['metadata'],
  } as Listing;
}

function sortPublicListings(items: Listing[]): Listing[] {
  return [...items].sort((a, b) => {
    const aFeat = isActiveFeatured(a) ? 1 : 0;
    const bFeat = isActiveFeatured(b) ? 1 : 0;
    if (aFeat !== bFeat) return bFeat - aFeat;
    return (
      new Date(b.published_at ?? b.created_at).getTime() -
      new Date(a.published_at ?? a.created_at).getTime()
    );
  });
}

class FirestoreDirectoryStore {
  private get db() {
    return getAdminDb();
  }

  async getApprovedListings(vertical?: ListingVertical): Promise<Listing[]> {
    let q = this.db.collection('listings').where('status', '==', 'approved');
    if (vertical) {
      q = q.where('vertical', '==', vertical);
    }

    const snap = await q.get();
    const items = snap.docs.map((doc) => docToListing(doc.id, doc.data()));
    return sortPublicListings(items);
  }

  async getAllListings(): Promise<Listing[]> {
    const snap = await this.db.collection('listings').get();
    const items = snap.docs.map((doc) => docToListing(doc.id, doc.data()));
    return items.sort((a, b) => {
      const aPriority = a.status === 'pending' && a.payment_status === 'paid' ? 1 : 0;
      const bPriority = b.status === 'pending' && b.payment_status === 'paid' ? 1 : 0;
      if (aPriority !== bPriority) return bPriority - aPriority;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }

  async getApprovedBySlug(slug: string): Promise<Listing | undefined> {
    const snap = await this.db
      .collection('listings')
      .where('status', '==', 'approved')
      .where('slug', '==', slug)
      .limit(1)
      .get();

    if (snap.empty) return undefined;
    const doc = snap.docs[0];
    return docToListing(doc.id, doc.data());
  }

  async getApprovedByTag(vertical: ListingVertical, tag: string): Promise<Listing[]> {
    const normalized = tag.toLowerCase();
    const snap = await this.db
      .collection('listings')
      .where('status', '==', 'approved')
      .where('vertical', '==', vertical)
      .where('tags', 'array-contains', normalized)
      .get();

    const items = snap.docs.map((doc) => docToListing(doc.id, doc.data()));
    return sortPublicListings(items);
  }

  async getAllUniqueVerticalTagPairs(): Promise<
    Array<{ vertical: ListingVertical; tag: string }>
  > {
    const approved = await this.getApprovedListings();
    const seen = new Set<string>();
    const pairs: Array<{ vertical: ListingVertical; tag: string }> = [];
    for (const item of approved) {
      for (const tag of item.tags) {
        const key = `${item.vertical}:${tag.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          pairs.push({ vertical: item.vertical, tag: tag.toLowerCase() });
        }
      }
    }
    return pairs;
  }

  async getListingById(id: string): Promise<Listing | undefined> {
    const snap = await this.db.collection('listings').doc(id).get();
    if (!snap.exists) return undefined;
    return docToListing(snap.id, snap.data()!);
  }

  async getOrderById(id: string): Promise<OrderRecord | undefined> {
    const snap = await this.db.collection('orders').doc(id).get();
    if (!snap.exists) return undefined;
    const d = snap.data()!;
    return {
      id: snap.id,
      listing_id: String(d.listing_id ?? ''),
      listing_slug: String(d.listing_slug ?? ''),
      provider: d.provider as OrderRecord['provider'],
      currency: d.currency as OrderRecord['currency'],
      amount_minor_units: Number(d.amount_minor_units ?? 0),
      status: d.status as OrderRecord['status'],
      provider_order_id: String(d.provider_order_id ?? ''),
      provider_payment_id: (d.provider_payment_id as string | null) ?? null,
      webhook_event_id: (d.webhook_event_id as string | null) ?? null,
      submitted_by_uid: (d.submitted_by_uid as string | null) ?? null,
      created_at: toIsoString(d.created_at) ?? new Date().toISOString(),
      paid_at: toIsoString(d.paid_at),
    };
  }

  async createListing(
    input: SubmitListingInput,
    submittedByUid: string | null = null
  ): Promise<Listing> {
    const existingSnap = await this.db.collection('listings').select('slug').get();
    const existingSlugs = new Set(existingSnap.docs.map((d) => String(d.data().slug ?? '')));
    const slug = ensureUniqueSlug(input.title, existingSlugs);

    const docRef = this.db.collection('listings').doc();
    const now = Timestamp.now();
    const nowIso = now.toDate().toISOString();

    const cleanMetadata =
      input.vertical === 'agency'
        ? {
            ...input.metadata,
            case_study_url: input.metadata.case_study_url || null,
          }
        : input.metadata;

    // Paid featured status is ALWAYS promoted exclusively via verified payment/webhook.
    const publicPayload = {
      id: docRef.id,
      vertical: input.vertical,
      title: input.title,
      slug,
      tagline: input.tagline,
      description: input.description,
      website_url: input.website_url,
      logo_url: input.logo_url || null,
      region: input.region,
      tags: Array.from(new Set(input.tags.map((t) => t.toLowerCase()))),
      is_verified: false,
      is_featured: false,
      featured_until: null,
      clicks_count: 0,
      status: 'pending' as const,
      payment_status: input.upgrade_featured ? ('pending' as const) : ('none' as const),
      submitted_by_uid: submittedByUid,
      created_at: now,
      updated_at: now,
      published_at: null,
      metadata: cleanMetadata,
    };

    const batch = this.db.batch();
    batch.set(docRef, publicPayload);
    batch.set(docRef.collection('private').doc('contact'), {
      contact_email: input.contact_email,
      submitted_by_uid: submittedByUid,
      created_at: now,
    });
    await batch.commit();

    return {
      ...publicPayload,
      featured_until: null,
      created_at: nowIso,
      updated_at: nowIso,
      published_at: null,
    } as Listing;
  }

  async updateListingAdmin(
    id: string,
    patch: {
      status?: ListingStatus;
      is_verified?: boolean;
      is_featured?: boolean;
    }
  ): Promise<Listing | null> {
    const docRef = this.db.collection('listings').doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;

    const current = docToListing(snap.id, snap.data()!);
    const now = Timestamp.now();
    const nextStatus = patch.status ?? current.status;
    const nextFeatured = patch.is_featured ?? current.is_featured;

    let nextFeaturedUntil: Timestamp | null = current.featured_until
      ? Timestamp.fromDate(new Date(current.featured_until))
      : null;

    if (patch.is_featured === true && !current.featured_until) {
      nextFeaturedUntil = Timestamp.fromMillis(Date.now() + 30 * 24 * 60 * 60 * 1000);
    } else if (patch.is_featured === false) {
      nextFeaturedUntil = null;
    }

    const updateFields: Record<string, unknown> = {
      status: nextStatus,
      is_verified: patch.is_verified ?? current.is_verified,
      is_featured: nextFeatured,
      featured_until: nextFeaturedUntil,
      updated_at: now,
    };

    if (nextStatus === 'approved' && !current.published_at) {
      updateFields.published_at = now;
    }

    await docRef.update(updateFields);
    const refreshed = await docRef.get();
    return docToListing(refreshed.id, refreshed.data()!);
  }

  async incrementClicks(id: string): Promise<number | null> {
    const docRef = this.db.collection('listings').doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return null;

    await docRef.update({
      clicks_count: FieldValue.increment(1),
    });

    const updated = await docRef.get();
    return Number(updated.data()?.clicks_count ?? 0);
  }

  async createOrder(
    order: Omit<OrderRecord, 'id' | 'created_at' | 'paid_at'>
  ): Promise<OrderRecord> {
    const docRef = this.db.collection('orders').doc();
    const now = Timestamp.now();
    const record = {
      id: docRef.id,
      ...order,
      created_at: now,
      paid_at: null,
    };
    await docRef.set(record);
    return {
      ...order,
      id: docRef.id,
      created_at: now.toDate().toISOString(),
      paid_at: null,
    };
  }

  async addSubscriber(
    email: string,
    preferred_vertical: 'all' | ListingVertical
  ): Promise<NewsletterSubscriber> {
    const key = email.toLowerCase().trim();
    const now = Timestamp.now();
    await this.db
      .collection('newsletter_subscribers')
      .doc(key)
      .set(
        {
          email: key,
          preferred_vertical,
          status: 'active',
          source: 'sticky_bar',
          subscribed_at: now,
        },
        { merge: true }
      );

    return {
      email: key,
      preferred_vertical,
      subscribed_at: now.toDate().toISOString(),
    };
  }

  async getSubscriberCount(): Promise<number> {
    const agg = await this.db
      .collection('newsletter_subscribers')
      .where('status', '==', 'active')
      .count()
      .get();
    return agg.data().count;
  }
}

export const directoryStore = new FirestoreDirectoryStore();
