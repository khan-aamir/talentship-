import { NextRequest, NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { fulfillFeaturedOrder } from '@/lib/payments/fulfillment';
import { verifyStripeWebhookEvent } from '@/lib/payments/stripe';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('stripe-signature');

  let event: Stripe.Event;
  try {
    event = verifyStripeWebhookEvent(rawBody, signature);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid Stripe signature';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (event.type !== 'checkout.session.completed') {
    return NextResponse.json({ received: true, ignored: event.type });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== 'paid') {
    return NextResponse.json({ received: true, status: session.payment_status });
  }

  const orderId = session.metadata?.orderId || null;
  const paymentId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.id;

  try {
    const result = await fulfillFeaturedOrder({
      orderId,
      providerOrderId: session.id,
      providerPaymentId: paymentId,
      webhookEventId: event.id,
    });

    return NextResponse.json({ received: true, ...result });
  } catch (err) {
    console.error('Stripe webhook fulfillment failed:', err);
    const message = err instanceof Error ? err.message : 'Fulfillment error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
