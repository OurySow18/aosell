import { collection, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';

import { db } from '../lib/firebase/config';
import { logFirestoreListenerError } from '../lib/firebase/listener-errors';
import { createTimestamp } from '../lib/firebase/mappers';
import type { ProductDetails } from '../product';
import type { ListingStatus } from '../types';

/** The fields the admin product review needs from a shop listing. */
export interface AdminProductListing {
  id: string;
  sellerId: string;
  title: string;
  status: ListingStatus;
  categories: string[];
  product?: ProductDetails;
}

// Admin review of shop products: labelling gaps and banned cosmetics.
export const ProductAdminRepository = {
  subscribeAll(onChange: (products: AdminProductListing[]) => void) {
    return onSnapshot(
      query(collection(db, 'listings'), where('type', '==', 'product')),
      (snapshot) => {
        onChange(
          snapshot.docs.map((item) => {
            const data = item.data();
            return {
              id: item.id,
              sellerId: data.sellerId,
              title: data.title ?? item.id,
              status: data.status,
              categories: data.categories ?? [],
              product: data.product,
            };
          })
        );
      },
      (error) => {
        logFirestoreListenerError('products.all', error);
        onChange([]);
      }
    );
  },

  /** Takes a product offline; the seller fixes it and publishes again. */
  async hide(listingId: string) {
    await updateDoc(doc(db, 'listings', listingId), { status: 'hidden', updatedAt: createTimestamp() });
  },
};
