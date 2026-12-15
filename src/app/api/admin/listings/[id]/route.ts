import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { directoryStore } from '@/lib/data/store';
import { getVerifiedAdmin } from '@/lib/firebase/auth-server';

const adminPatchSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  is_verified: z.boolean().optional(),
  is_featured: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getVerifiedAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: admin claim required' }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const raw = await req.json();
    const parsed = adminPatchSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid update payload' }, { status: 400 });
    }

    const updated = await directoryStore.updateListingAdmin(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    revalidatePath('/');
    revalidatePath(`/listing/${updated.slug}`);
    revalidatePath('/admin');
    revalidatePath('/sitemap.xml');

    return NextResponse.json({ ok: true, listing: updated });
  } catch (err) {
    console.error('PATCH /api/admin/listings/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to update listing' }, { status: 400 });
  }
}
