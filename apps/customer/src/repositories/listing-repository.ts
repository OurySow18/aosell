import { Timestamp, collection, deleteField, doc, onSnapshot, orderBy, query, setDoc, updateDoc, where } from 'firebase/firestore';

import { buildSearchTokens } from '@/lib/firebase/search-tokens';
import { db } from '@aosell/core/lib/firebase/config';
import { logFirestoreListenerError } from '@aosell/core/lib/firebase/listener-errors';
import { fromFirestoreListingDoc, toFirestoreListingDoc } from '@aosell/core/lib/firebase/mappers';
import { demoListings } from '@/services/mock-data';
import type { FoodDetails, ListingAvailability, OptionGroup } from '@aosell/core/culinary';
import type { Inventory, Listing, ListingCondimentEntry, ListingMedia, SellerProfile } from '@/types/domain';
import type { FirestoreListingDoc } from '@/types/firestore';
import type { ProductDetails } from '@aosell/core/product';
import { listingSlug } from '@aosell/core/slug';

export const ListingRepository = {
  subscribePublicActive(onChange: (listings: Listing[]) => void) {
    return onSnapshot(
      query(collection(db, 'listings'), where('status', '==', 'active'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        onChange(
          snapshot.docs.map((item) => fromFirestoreListingDoc(item.id, item.data() as FirestoreListingDoc))
        );
      },
      (error) => {
        logFirestoreListenerError('listing.publicActive', error);
        onChange(demoListings.filter((item) => item.status === 'active'));
      }
    );
  },

  subscribeBySeller(sellerId: string, onChange: (listings: Listing[]) => void) {
    return onSnapshot(
      query(collection(db, 'listings'), where('sellerId', '==', sellerId), orderBy('createdAt', 'desc')),
      (snapshot) => {
        onChange(
          snapshot.docs.map((item) => fromFirestoreListingDoc(item.id, item.data() as FirestoreListingDoc))
        );
      },
      (error) => {
        logFirestoreListenerError('listing.bySeller', error);
        onChange([]);
      }
    );
  },

  async save(
    seller: SellerProfile,
    input: {
      id?: string;
      title: string;
      description: string;
      amountCents: number;
      type: Listing['type'];
      deliveryMode: Listing['deliveryMode'];
      city: string;
      countryCode: string;
      status: Listing['status'];
      tags: string[];
      categories: string[];
      hasVideo: boolean;
      dishId?: string;
      condiments: ListingCondimentEntry[];
      food?: FoodDetails;
      options?: OptionGroup[];
      availability?: ListingAvailability;
      product?: ProductDetails;
      /** Stock and weekly portions; the server-side weekly count is never sent. */
      inventory?: Inventory;
      /** Photos, first = cover. Absent = keep the current ones. */
      media?: ListingMedia[];
    },
    existing?: Listing
  ) {
    const ref = input.id ? doc(db, 'listings', input.id) : doc(collection(db, 'listings'));
    const listing: Listing = {
      id: ref.id,
      sellerId: seller.id,
      type: input.type,
      title: input.title,
      // Automatic and unique: name + public code (see packages/core/slug.ts).
      slug: listingSlug(input.title, { id: ref.id, shortCode: existing?.shortCode }),
      description: input.description,
      price: { amountCents: input.amountCents, currency: 'EUR' },
      status: input.status,
      deliveryMode: input.deliveryMode,
      countryCode: input.countryCode.toUpperCase(),
      city: input.city,
      tags: input.tags,
      categories: input.categories,
      media: (input.media ?? existing?.media ?? []).map((item, index) => ({ ...item, sortOrder: index })),
      attributes: existing?.attributes ?? [],
      inventory: input.inventory ?? existing?.inventory ?? { isUnlimited: true },
      dishId: input.dishId,
      condiments: input.condiments,
      food: input.food,
      options: input.options?.length ? input.options : undefined,
      availability: input.availability,
      product: input.product,
      linkedVideoUrl: input.hasVideo ? existing?.linkedVideoUrl ?? 'https://example.com/listing-video.mp4' : undefined,
      isFeatured: existing?.isFeatured ?? false,
      publishedAt: input.status === 'active' ? existing?.publishedAt ?? new Date().toISOString() : undefined,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const searchTokens = buildSearchTokens(
      listing.title,
      listing.slug,
      listing.tags,
      listing.categories,
      listing.city
    );

    // merge: true keeps fields that are simply absent, so anything the seller
    // removed (all options, the availability window…) is deleted explicitly.
    const document: Record<string, unknown> = { ...toFirestoreListingDoc(listing, searchTokens) };
    for (const key of ['food', 'options', 'availability', 'product'] as const) {
      if (listing[key] === undefined && existing?.[key] !== undefined) document[key] = deleteField();
    }
    // The inventory map is merged too: a limit the seller removed is deleted.
    const inventory: Record<string, unknown> = { ...listing.inventory };
    for (const key of ['quantity', 'weeklyPortions'] as const) {
      if (listing.inventory[key] === undefined && existing?.inventory[key] !== undefined) inventory[key] = deleteField();
    }
    document.inventory = inventory;
    await setDoc(ref, document, { merge: true });
    return listing;
  },

  /** Replaces a saved listing's photos (first = cover), e.g. right after uploading new ones. */
  async updateMedia(listing: Listing, media: ListingMedia[]): Promise<Listing> {
    const ordered = media.map((item, index) => ({ ...item, sortOrder: index }));
    await updateDoc(doc(db, 'listings', listing.id), {
      media: ordered,
      primaryImageUrl: ordered[0]?.url ?? deleteField(),
      updatedAt: Timestamp.now(),
    });
    return { ...listing, media: ordered, updatedAt: new Date().toISOString() };
  },
};
