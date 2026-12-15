import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { directoryStore } from '@/lib/data/store';
import { fulfillFeaturedOrder } from '@/lib/payments/fulfillment';
import { verifyRazorpayPaymentSignature } from '@/lib/payments/razorpay';

const verifySchema = z.object({
  orderId: z.string().trim().min(1),
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = verifySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid verification payload' }, { status: 400 });
    }

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;

    const order = await directoryStore.getOrderById(orderId);
    if (!order || order.provider !== 'razorpay') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.provider_order_id !== razorpay_order_id) {
      return NextResponse.json({ error: 'Order mismatch' }, { status: 400 });
    }

    const isValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid Razorpay signature' }, { status: 400 });
    }

    const result = await fulfillFeaturedOrder({
      orderId,
      providerOrderId: razorpay_order_id,
      providerPaymentId: razorpay_payment_id,
    });

    return NextResponse.json({
      ok: true,
      orderId: result.orderId,
      listingId: result.listingId,
      featuredUntil: result.featuredUntilIso,
    });
  } catch (err) {
    console.error('POST /api/checkout/razorpay/verify failed:', err);
    const message = err instanceof Error ? err.message : 'Verification failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
