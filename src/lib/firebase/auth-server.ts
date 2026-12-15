import { cookies } from 'next/headers';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { getAdminAuth } from '@/lib/firebase/admin';

export const SESSION_COOKIE_NAME = '__session';

export interface VerifiedAdmin {
  uid: string;
  email: string | undefined;
  claims: DecodedIdToken;
}

/**
 * Verifies the HttpOnly Firebase session cookie (for Server Components & browser requests)
 * or an Authorization: Bearer <idToken> header (for API clients), requiring `admin: true`.
 */
export async function getVerifiedAdmin(req?: Request): Promise<VerifiedAdmin | null> {
  const adminAuth = getAdminAuth();

  // 1. Check Bearer token if passed on API request
  const authHeader = req?.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const decoded = await adminAuth.verifyIdToken(token, true);
        if (decoded.admin === true) {
          return { uid: decoded.uid, email: decoded.email, claims: decoded };
        }
      } catch {
        return null;
      }
    }
  }

  // 2. Check HttpOnly session cookie
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!sessionCookie) return null;

    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    if (decoded.admin !== true) return null;

    return { uid: decoded.uid, email: decoded.email, claims: decoded };
  } catch {
    return null;
  }
}
