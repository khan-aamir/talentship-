import { NextRequest, NextResponse } from 'next/server';
import { Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { directoryStore } from '@/lib/data/store';
import { getAdminDb } from '@/lib/firebase/admin';
import { FEATURED_PRICING, getAppUrl } from '@/lib/payments/pricing';
import { getStripeClient } from '@/lib/payments/stripe';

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
    const stripe = getStripeClient();
    const appUrl = getAppUrl();

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      billing_address_collection: 'required',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            unit_amount: FEATURED_PRICING.USD.amountMinorUnits,
            product_data: {
              name: 'TalentShip 30-Day Featured Listing',
              description: `Featured Spotlight for "${listing.title}" (${listing.vertical})`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        orderId: orderRef.id,
        listingId: listing.id,
        listingSlug: listing.slug,
      },
      success_url: `${appUrl}/submit/success?provider=stripe&orderId=${orderRef.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/submit?canceled=1`,
    });

    await orderRef.set({
      id: orderRef.id,
      listing_id: listing.id,
      listing_slug: listing.slug,
      provider: 'stripe',
      currency: 'USD',
      amount_minor_units: FEATURED_PRICING.USD.amountMinorUnits,
      status: 'created',
      provider_order_id: session.id,
      provider_payment_id: null,
      webhook_event_id: null,
      submitted_by_uid: null,
      created_at: Timestamp.now(),
      paid_at: null,
    });

    return NextResponse.json({
      ok: true,
      orderId: orderRef.id,
      sessionId: session.id,
      url: session.url,
    });
  } catch (err) {
    console.error('POST /api/checkout/stripe failed:', err);
    const message = err instanceof Error ? err.message : 'Failed to create Stripe session';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
