import { NextRequest, NextResponse } from 'next/server';
import { fulfillFeaturedOrder } from '@/lib/payments/fulfillment';
import { verifyRazorpayWebhookSignature } from '@/lib/payments/razorpay';

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        notes?: Record<string, string>;
      };
    };
    order?: {
      entity?: {
        id?: string;
        notes?: Record<string, string>;
      };
    };
  };
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature');

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid Razorpay webhook signature' }, { status: 400 });
  }

  let body: RazorpayWebhookPayload;
  try {
    body = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  const eventName = body.event ?? '';
  if (eventName !== 'payment.captured' && eventName !== 'order.paid') {
    return NextResponse.json({ received: true, ignored: eventName });
  }

  const paymentEntity = body.payload?.payment?.entity;
  const orderEntity = body.payload?.order?.entity;

  const providerOrderId = paymentEntity?.order_id || orderEntity?.id || null;
  const providerPaymentId = paymentEntity?.id || providerOrderId || 'razorpay_webhook';
  const orderId =
    paymentEntity?.notes?.orderId || orderEntity?.notes?.orderId || null;

  try {
    const result = await fulfillFeaturedOrder({
      orderId,
      providerOrderId,
      providerPaymentId,
      webhookEventId: `${eventName}:${providerPaymentId}`,
    });

    return NextResponse.json({ received: true, ...result });
  } catch (err) {
    console.error('Razorpay webhook fulfillment failed:', err);
    const message = err instanceof Error ? err.message : 'Fulfillment error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
