import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { directoryStore } from '@/lib/data/store';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import { submitListingSchema } from '@/lib/validation/listing-schema';
import type { ListingVertical } from '@/types/listing';

export async function GET(req: NextRequest) {
  const vertical = req.nextUrl.searchParams.get('vertical') as ListingVertical | null;
  const items = await directoryStore.getApprovedListings(
    vertical && ['tool', 'job', 'agency'].includes(vertical) ? vertical : undefined
  );
  return NextResponse.json({ listings: items });
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';

  const rate = checkRateLimit(`submit:${ip}`, 5, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many submissions. Please try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await req.json();

    // Silent honeypot rejection: bots filling hidden field get a clean 200 without storing
    if (typeof raw?.website_confirm === 'string' && raw.website_confirm.trim().length > 0) {
      return NextResponse.json({ ok: true, id: 'accepted', status: 'pending' });
    }

    const parsed = submitListingSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const created = await directoryStore.createListing(parsed.data);
    revalidatePath('/admin');

    return NextResponse.json(
      {
        ok: true,
        listing: created,
        checkout_mode: parsed.data.upgrade_featured
          ? parsed.data.featured_currency === 'INR'
            ? 'razorpay_preview'
            : 'stripe_preview'
          : 'free',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/listings failed:', err);
    return NextResponse.json({ error: 'Failed to submit listing' }, { status: 400 });
  }
}
