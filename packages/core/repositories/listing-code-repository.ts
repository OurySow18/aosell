import { doc, getDoc } from 'firebase/firestore';

import { db } from '../lib/firebase/config';
import { normalizeListingCode } from '../listing-codes';

export type ListingCodeTarget = { code: string; listingId: string; sellerId: string; title?: string };

// Codes never move to another listing, so a lookup is cached for the session.
const cache = new Map<string, Promise<ListingCodeTarget | null>>();

async function lookup(code: string): Promise<ListingCodeTarget | null> {
  try {
    const snapshot = await getDoc(doc(db, 'listing_codes', code));
    if (!snapshot.exists()) return null;
    const data = snapshot.data() as { listingId?: string; sellerId?: string; title?: string };
    if (!data.listingId || !data.sellerId) return null;
    return { code, listingId: data.listingId, sellerId: data.sellerId, title: data.title };
  } catch {
    cache.delete(code);
    return null;
  }
}

export const ListingCodeRepository = {
  /** The listing behind a code typed by someone (any case), or null. */
  resolve(value: string): Promise<ListingCodeTarget | null> {
    const code = normalizeListingCode(value);
    if (!code) return Promise.resolve(null);
    let pending = cache.get(code);
    if (!pending) {
      pending = lookup(code);
      cache.set(code, pending);
    }
    return pending;
  },
};
