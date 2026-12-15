import { NextResponse } from 'next/server';
import { directoryStore } from '@/lib/data/store';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const nextCount = await directoryStore.incrementClicks(id);
  if (nextCount === null) {
    return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, clicks_count: nextCount });
}
