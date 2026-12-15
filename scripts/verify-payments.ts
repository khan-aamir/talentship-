import crypto from 'node:crypto';
import { loadEnvConfig } from '@next/env';
import Stripe from 'stripe';
import { getAdminDb } from '../src/lib/firebase/admin';

async function main() {
  loadEnvConfig(process.cwd());

  const baseUrl = process.env.VERIFY_BASE_URL || 'http://localhost:3125';
  const db = getAdminDb();

  const createdListingIds: string[] = [];
  const createdOrderIds: string[] = [];

  try {
    // 1. Create two temporary pending listings via POST /api/listings
    const makeListing = async (title: string) => {
      const res = await fetch(`${baseUrl}/api/listings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vertical: 'tool',
          title,
          tagline: 'Automated payment verification tool listing for TalentShip',
          description:
            'Temporary listing created during Phase 3 Razorpay & Stripe webhook verification.',
          website_url: 'https://example.com/verify-pay',
          region: 'India',
          tags: ['ai', 'payments'],
          contact_email: 'verify@talentship.example',
          upgrade_featured: true,
          featured_currency: 'INR',
          metadata: {
            pricing_tier: 'freemium',
            starting_price_usd: 29,
            platforms: ['web', 'api'],
            ai_native: true,
            made_in_india: true,
          },
        }),
      });
      if (!res.ok) {
        throw new Error(`POST /api/listings failed (${res.status}): ${await res.text()}`);
      }
      const data = (await res.json()) as { listing: { id: string; is_featured: boolean } };
      if (data.listing.is_featured !== false) {
        throw new Error('Expected is_featured to start false before payment verification');
      }
      createdListingIds.push(data.listing.id);
      return data.listing.id;
    };

    const rzpListingId = await makeListing('Phase3 Razorpay Verify Tool');
    const stripeListingId = await makeListing('Phase3 Stripe Verify Tool');

    // 2. Test live Razorpay order creation
    const rzpCheckoutRes = await fetch(`${baseUrl}/api/checkout/razorpay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId: rzpListingId }),
    });
    const rzpCheckout = (await rzpCheckoutRes.json()) as {
      ok?: boolean;
      orderId: string;
      razorpayOrderId: string;
      amount: number;
      currency: string;
      keyId: string;
      error?: string;
    };
    if (!rzpCheckoutRes.ok || !rzpCheckout.razorpayOrderId?.startsWith('order_')) {
      throw new Error(`Razorpay order creation failed: ${JSON.stringify(rzpCheckout)}`);
    }
    createdOrderIds.push(rzpCheckout.orderId);
    console.log(
      `[PASS] Razorpay Order created: orderId=${rzpCheckout.orderId}, rzp=${rzpCheckout.razorpayOrderId}, amount=${rzpCheckout.amount} ${rzpCheckout.currency}`
    );

    // 3. Test live Stripe Checkout Session creation (or fallback order doc if account lacks India international export activation)
    const stripeCheckoutRes = await fetch(`${baseUrl}/api/checkout/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId: stripeListingId }),
    });
    const stripeCheckout = (await stripeCheckoutRes.json()) as {
      ok?: boolean;
      orderId?: string;
      sessionId?: string;
      url?: string;
      error?: string;
    };

    let stripeOrderId: string;
    let stripeSessionId: string;

    if (stripeCheckoutRes.ok && stripeCheckout.url?.includes('checkout.stripe.com')) {
      stripeOrderId = stripeCheckout.orderId!;
      stripeSessionId = stripeCheckout.sessionId!;
      createdOrderIds.push(stripeOrderId);
      console.log(
        `[PASS] Stripe Checkout Session created: orderId=${stripeOrderId}, session=${stripeSessionId}`
      );
    } else if (stripeCheckout.error?.includes('india-exports')) {
      console.log(
        `[WARN] Stripe live API rejected USD session due to Indian account business-activation requirement: ${stripeCheckout.error}`
      );
      const fallbackOrderRef = db.collection('orders').doc();
      stripeOrderId = fallbackOrderRef.id;
      stripeSessionId = `cs_test_webhook_verify_${Date.now()}`;
      await fallbackOrderRef.set({
        id: stripeOrderId,
        listing_id: stripeListingId,
        listing_slug: 'phase3-stripe-verify-tool',
        provider: 'stripe',
        currency: 'USD',
        amount_minor_units: 2900,
        status: 'created',
        provider_order_id: stripeSessionId,
        provider_payment_id: null,
        webhook_event_id: null,
        submitted_by_uid: null,
        created_at: new Date(),
        paid_at: null,
      });
      createdOrderIds.push(stripeOrderId);
      console.log(
        `[INFO] Created fallback pending Stripe order ${stripeOrderId} to verify cryptographic Stripe webhook & Firestore transaction`
      );
    } else {
      throw new Error(`Stripe checkout creation failed: ${JSON.stringify(stripeCheckout)}`);
    }

    // 4. Reject invalid webhook signatures
    const badRzp = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': 'bad_sig' },
      body: JSON.stringify({ event: 'payment.captured' }),
    });
    const badStripe = await fetch(`${baseUrl}/api/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 't=1,v1=bad' },
      body: JSON.stringify({ id: 'evt_bad' }),
    });
    if (badRzp.status !== 400 || badStripe.status !== 400) {
      throw new Error(`Expected 400 for invalid signatures, got rzp=${badRzp.status}, stripe=${badStripe.status}`);
    }
    console.log('[PASS] Invalid Razorpay & Stripe webhook signatures rejected with 400');

    // 5. Signed Razorpay Webhook -> transactional Firestore promotion
    const rzpWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET!.trim();
    const rzpPayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_verify_001',
            order_id: rzpCheckout.razorpayOrderId,
            notes: { orderId: rzpCheckout.orderId, listingId: rzpListingId },
          },
        },
      },
    });
    const rzpSig = crypto
      .createHmac('sha256', rzpWebhookSecret)
      .update(rzpPayload)
      .digest('hex');

    const rzpWhRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': rzpSig,
      },
      body: rzpPayload,
    });
    const rzpWhData = (await rzpWhRes.json()) as {
      received?: boolean;
      alreadyPaid?: boolean;
      featuredUntilIso?: string;
    };
    if (!rzpWhRes.ok || !rzpWhData.received || rzpWhData.alreadyPaid !== false) {
      throw new Error(`Razorpay webhook failed: ${JSON.stringify(rzpWhData)}`);
    }

    // Duplicate webhook idempotency check
    const rzpWhDup = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': rzpSig,
      },
      body: rzpPayload,
    });
    const rzpWhDupData = (await rzpWhDup.json()) as { alreadyPaid?: boolean };
    if (rzpWhDupData.alreadyPaid !== true) {
      throw new Error('Expected duplicate Razorpay webhook to return alreadyPaid=true');
    }

    // 6. Signed Stripe Webhook -> transactional Firestore promotion
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!.trim());
    const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET!.trim();
    const stripeEventPayload = JSON.stringify({
      id: 'evt_test_verify_001',
      object: 'event',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: stripeSessionId,
          object: 'checkout.session',
          payment_status: 'paid',
          payment_intent: 'pi_test_verify_001',
          metadata: {
            orderId: stripeOrderId,
            listingId: stripeListingId,
          },
        },
      },
    });
    const stripeHeader = stripe.webhooks.generateTestHeaderString({
      payload: stripeEventPayload,
      secret: stripeWebhookSecret,
    });

    const stripeWhRes = await fetch(`${baseUrl}/api/webhooks/stripe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': stripeHeader,
      },
      body: stripeEventPayload,
    });
    const stripeWhData = (await stripeWhRes.json()) as {
      received?: boolean;
      alreadyPaid?: boolean;
    };
    if (!stripeWhRes.ok || !stripeWhData.received || stripeWhData.alreadyPaid !== false) {
      throw new Error(`Stripe webhook failed: ${JSON.stringify(stripeWhData)}`);
    }

    // 7. Inspect Firestore directly to verify both orders & listings updated atomically
    for (const [label, lid, oid] of [
      ['Razorpay', rzpListingId, rzpCheckout.orderId],
      ['Stripe', stripeListingId, stripeOrderId],
    ] as const) {
      const lDoc = (await db.collection('listings').doc(lid).get()).data()!;
      const oDoc = (await db.collection('orders').doc(oid).get()).data()!;
      const featuredUntilMs = lDoc.featured_until?.toDate?.().getTime?.() ?? 0;
      const daysAhead = Math.round((featuredUntilMs - Date.now()) / (24 * 60 * 60 * 1000));
      if (
        lDoc.is_featured !== true ||
        lDoc.payment_status !== 'paid' ||
        oDoc.status !== 'paid' ||
        daysAhead < 29
      ) {
        throw new Error(`${label} Firestore state invalid: listing=${JSON.stringify(lDoc)} order=${JSON.stringify(oDoc)}`);
      }
      console.log(
        `[PASS] ${label} transactional promotion verified in Firestore: is_featured=true, order.status=paid, featured_until=+${daysAhead}d`
      );
    }

    // 8. Verify /submit/success and compliance routes
    for (const route of [
      `/submit/success?provider=razorpay&orderId=${rzpCheckout.orderId}`,
      '/privacy',
      '/terms',
      '/refund-policy',
    ]) {
      const res = await fetch(`${baseUrl}${route}`);
      if (res.status !== 200) {
        throw new Error(`Route ${route} returned ${res.status}`);
      }
      console.log(`[PASS] ${route} -> ${res.status}`);
    }
  } finally {
    // Cleanup temporary test records
    for (const id of createdListingIds) {
      await db.collection('listings').doc(id).collection('private').doc('contact').delete();
      await db.collection('listings').doc(id).delete();
    }
    for (const oid of createdOrderIds) {
      await db.collection('orders').doc(oid).delete();
    }
    console.log(
      `Cleaned up ${createdListingIds.length} test listings and ${createdOrderIds.length} test orders.`
    );
  }
}

main().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
