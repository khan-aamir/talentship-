import { revalidatePath } from 'next/cache';
import { Timestamp } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';
import { FEATURED_DURATION_MS } from '@/lib/payments/pricing';

export interface FulfillOrderResult {
  alreadyPaid: boolean;
  orderId: string;
  listingId: string;
  listingSlug: string | null;
  featuredUntilIso: string;
}

/**
 * Idempotently marks an `orders` document as `paid` and promotes the target
 * `listings` document to `is_featured: true` with a 30-day `featured_until` timestamp
 * inside a single atomic Firestore transaction.
 */
export async function fulfillFeaturedOrder(params: {
  orderId?: string | null;
  providerOrderId?: string | null;
  providerPaymentId: string;
  webhookEventId?: string | null;
}): Promise<FulfillOrderResult> {
  const db = getAdminDb();

  let targetOrderId = params.orderId?.trim() || null;

  if (!targetOrderId && params.providerOrderId) {
    const orderQuery = await db
      .collection('orders')
      .where('provider_order_id', '==', params.providerOrderId)
      .limit(1)
      .get();

    if (!orderQuery.empty) {
      targetOrderId = orderQuery.docs[0].id;
    }
  }

  if (!targetOrderId) {
    throw new Error('Order could not be resolved for fulfillment.');
  }

  const orderRef = db.collection('orders').doc(targetOrderId);

  const txResult = await db.runTransaction(async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) {
      throw new Error(`Order ${targetOrderId} not found.`);
    }

    const orderData = orderSnap.data()!;
    const listingId = String(orderData.listing_id ?? '');
    const listingSlug = (orderData.listing_slug as string | null) ?? null;
    if (!listingId) {
      throw new Error(`Order ${targetOrderId} is missing listing_id.`);
    }

    const listingRef = db.collection('listings').doc(listingId);
    const listingSnap = await tx.get(listingRef);
    if (!listingSnap.exists) {
      throw new Error(`Listing ${listingId} not found.`);
    }

    // Idempotency guard: avoid extending featured_until on duplicate webhooks
    if (orderData.status === 'paid') {
      const existingFeaturedUntil = listingSnap.data()?.featured_until;
      const existingIso =
        existingFeaturedUntil instanceof Timestamp
          ? existingFeaturedUntil.toDate().toISOString()
          : new Date(Date.now() + FEATURED_DURATION_MS).toISOString();

      return {
        alreadyPaid: true,
        orderId: orderSnap.id,
        listingId,
        listingSlug,
        featuredUntilIso: existingIso,
      };
    }

    const now = Timestamp.now();
    const featuredUntil = Timestamp.fromMillis(Date.now() + FEATURED_DURATION_MS);

    tx.update(orderRef, {
      status: 'paid',
      provider_payment_id: params.providerPaymentId,
      ...(params.webhookEventId ? { webhook_event_id: params.webhookEventId } : {}),
      paid_at: now,
    });

    tx.update(listingRef, {
      is_featured: true,
      featured_until: featuredUntil,
      payment_status: 'paid',
      updated_at: now,
    });

    return {
      alreadyPaid: false,
      orderId: orderSnap.id,
      listingId,
      listingSlug,
      featuredUntilIso: featuredUntil.toDate().toISOString(),
    };
  });

  if (!txResult.alreadyPaid) {
    revalidatePath('/');
    revalidatePath('/admin');
    if (txResult.listingSlug) {
      revalidatePath(`/listing/${txResult.listingSlug}`);
    }
  }

  return txResult;
}
