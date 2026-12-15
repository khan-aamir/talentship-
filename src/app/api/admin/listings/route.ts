import { NextRequest, NextResponse } from 'next/server';
import { directoryStore } from '@/lib/data/store';
import { getVerifiedAdmin } from '@/lib/firebase/auth-server';

export async function GET(req: NextRequest) {
  const admin = await getVerifiedAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: admin claim required' }, { status: 401 });
  }

  const [listings, subscriberCount] = await Promise.all([
    directoryStore.getAllListings(),
    directoryStore.getSubscriberCount(),
  ]);

  return NextResponse.json({ listings, subscriberCount });
}
