import { NextRequest, NextResponse } from 'next/server';
import { directoryStore } from '@/lib/data/store';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import { newsletterSchema } from '@/lib/validation/listing-schema';

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';

  const rate = checkRateLimit(`newsletter:${ip}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Retry in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await req.json();

    // Silent honeypot drop for bots
    if (typeof raw?.company_fax === 'string' && raw.company_fax.trim().length > 0) {
      return NextResponse.json({ ok: true, count: await directoryStore.getSubscriberCount() });
    }

    const parsed = newsletterSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid email' },
        { status: 400 }
      );
    }

    await directoryStore.addSubscriber(parsed.data.email, parsed.data.preferred_vertical);
    const count = await directoryStore.getSubscriberCount();
    return NextResponse.json({
      ok: true,
      count,
    });
  } catch (err) {
    console.error('POST /api/newsletter failed:', err);
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
