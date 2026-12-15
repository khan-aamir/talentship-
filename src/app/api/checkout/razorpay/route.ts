import { NextRequest, NextResponse } from 'next/server';
import { Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { directoryStore } from '@/lib/data/store';
import { getAdminDb } from '@/lib/firebase/admin';
import { FEATURED_PRICING } from '@/lib/payments/pricing';
import { getRazorpayClient, getRazorpayKeyId } from '@/lib/payments/razorpay';

const bodySchema = z.object({
  listingId: z.string().trim().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid listingId' }, { status: 400 });
    }

    const listing = await directoryStore.getListingById(parsed.data.listingId);
    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    const db = getAdminDb();
    const orderRef = db.collection('orders').doc();
    const razorpay = getRazorpayClient();

    const rzpOrder = await razorpay.orders.create({
      amount: FEATURED_PRICING.INR.amountMinorUnits,
      currency: FEATURED_PRICING.INR.currency,
      receipt: orderRef.id,
      notes: {
        orderId: orderRef.id,
        listingId: listing.id,
        listingSlug: listing.slug,
      },
    });

    await orderRef.set({
      id: orderRef.id,
      listing_id: listing.id,
      listing_slug: listing.slug,
      provider: 'razorpay',
      currency: 'INR',
      amount_minor_units: FEATURED_PRICING.INR.amountMinorUnits,
      status: 'created',
      provider_order_id: rzpOrder.id,
      provider_payment_id: null,
      webhook_event_id: null,
      submitted_by_uid: null,
      created_at: Timestamp.now(),
      paid_at: null,
    });

    return NextResponse.json({
      ok: true,
      orderId: orderRef.id,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: getRazorpayKeyId(),
    });
  } catch (err) {
    console.error('POST /api/checkout/razorpay failed:', err);
    const message = err instanceof Error ? err.message : 'Failed to create Razorpay order';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
