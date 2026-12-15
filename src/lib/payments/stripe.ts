import Stripe from 'stripe';

let stripeInstance: Stripe | null = null;

export function getStripeClient(): Stripe {
  if (stripeInstance) return stripeInstance;

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error('Missing STRIPE_SECRET_KEY in environment.');
  }

  stripeInstance = new Stripe(secretKey);
  return stripeInstance;
}

export function verifyStripeWebhookEvent(
  rawBody: string,
  signature: string | null
): Stripe.Event {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    throw new Error('Missing STRIPE_WEBHOOK_SECRET in environment.');
  }
  if (!signature) {
    throw new Error('Missing stripe-signature header.');
  }

  return getStripeClient().webhooks.constructEvent(rawBody, signature, webhookSecret);
}
