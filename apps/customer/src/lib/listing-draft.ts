import AsyncStorage from '@react-native-async-storage/async-storage';

import type { FoodDetails, ListingAvailability, OptionGroup } from '@aosell/core/culinary';
import type { ProductDetails } from '@aosell/core/product';
import type { PickedPhoto } from '@/lib/listing-photos';
import type { Cuisine, ListingStatus, ListingType } from '@/types/domain';

/**
 * What a seller typed in the "new listing" wizard, kept on the device so
 * leaving the screen (or the app) loses nothing. Cleared once the listing
 * is saved, or with "Start over". Edits of an existing listing have no draft.
 */
export type ListingDraft = {
  version: 1;
  stepIndex: number;
  title: string;
  description: string;
  priceInput: string;
  type: ListingType;
  deliveryMode: 'aosell' | 'seller';
  city: string;
  countryCode: string;
  status: ListingStatus;
  tags: string;
  categories: string[];
  photos: { key: string; local: PickedPhoto }[];
  limitInput: string;
  isLimited: boolean;
  hasVideo: boolean;
  dishMode: 'none' | 'catalog-picked' | 'creating-new';
  selectedDishId?: string;
  newDishCuisine?: Cuisine;
  condimentInputs: string[];
  food: FoodDetails;
  options: OptionGroup[];
  availability?: ListingAvailability;
  handoverInput?: string;
  product: ProductDetails;
};

const keyFor = (sellerId: string) => `aosell.listingDraft.${sellerId}`;

export async function loadListingDraft(sellerId: string): Promise<ListingDraft | undefined> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(sellerId));
    const draft = raw ? (JSON.parse(raw) as ListingDraft) : undefined;
    return draft?.version === 1 ? draft : undefined;
  } catch {
    return undefined;
  }
}

export function saveListingDraft(sellerId: string, draft: ListingDraft) {
  return AsyncStorage.setItem(keyFor(sellerId), JSON.stringify(draft)).catch(() => undefined);
}

export function clearListingDraft(sellerId: string) {
  return AsyncStorage.removeItem(keyFor(sellerId)).catch(() => undefined);
}
