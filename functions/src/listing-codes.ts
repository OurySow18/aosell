import { FieldValue, type Firestore } from 'firebase-admin/firestore';

import { listingSlug } from './slug';

// Mirrors packages/core/listing-codes.ts (functions cannot import the app
// packages): 6 characters, no 0/O/1/I/L, always letters AND digits.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const LENGTH = 6;
const MAX_ATTEMPTS = 20;

export function generateListingCode(): string {
  for (;;) {
    let code = '';
    for (let i = 0; i < LENGTH; i += 1) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    if (/[2-9]/.test(code) && /[A-Z]/.test(code)) return code;
  }
}

/**
 * Gives a listing its permanent code, reserved in listing_codes/{code} in the
 * same transaction so two listings can never share one. Also keeps the title
 * stored next to the code current, and the listing's slug equal to
 * "name-code" (unique because the code is; a seller never sets it). Returns the listing's code, or null when
 * the listing no longer exists.
 */
export async function assignListingCode(db: Firestore, listingId: string): Promise<string | null> {
  const listingRef = db.collection('listings').doc(listingId);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const result = await db.runTransaction(async (tx) => {
      const listing = await tx.get(listingRef);
      if (!listing.exists) return { done: true, code: null as string | null };
      const data = listing.data() ?? {};
      const title = typeof data.title === 'string' ? data.title : '';

      if (typeof data.shortCode === 'string' && data.shortCode) {
        const codeRef = db.collection('listing_codes').doc(data.shortCode);
        const reserved = await tx.get(codeRef);
        if (!reserved.exists || reserved.get('title') !== title) {
          tx.set(codeRef, { listingId, sellerId: data.sellerId, title, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        }
        const slug = listingSlug(title, data.shortCode);
        if (data.slug !== slug) tx.update(listingRef, { slug });
        return { done: true, code: data.shortCode as string };
      }

      const code = generateListingCode();
      const codeRef = db.collection('listing_codes').doc(code);
      if ((await tx.get(codeRef)).exists) return { done: false, code: null };
      tx.create(codeRef, {
        listingId,
        sellerId: data.sellerId,
        title,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      tx.update(listingRef, { shortCode: code, slug: listingSlug(title, code) });
      return { done: true, code };
    });
    if (result.done) return result.code;
  }
  throw new Error(`Could not find a free code for listing ${listingId}`);
}
