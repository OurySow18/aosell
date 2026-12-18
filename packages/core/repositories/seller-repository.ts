import { arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, onSnapshot, query, setDoc, updateDoc, where } from 'firebase/firestore';

import type { BusinessInfo } from '../business';
import type { ShopProfile } from '../shop';
import { stripUndefined, type CookProfile, type RestaurantProfile } from '../culinary';
import { db } from '../lib/firebase/config';
import { logFirestoreListenerError } from '../lib/firebase/listener-errors';
import {
  createTimestamp,
  fromFirestoreSellerProfileDoc,
  toFirestoreSellerProfileDoc,
} from '../lib/firebase/mappers';
import { initialVerificationStatus } from '../seller-types';
import { publicSellerLocation } from '../seller-location';
import type { AppUser, Cuisine, GeoPoint, PickupAddress, SellerProfile, VerificationStatus } from '../types';
import type { FirestoreSellerProfileDoc } from '../firestore_types';

export type SellerProfileInput = {
  type: SellerProfile['type'];
  brandName: string;
  description: string;
  city: string;
  countryCode: string;
  deliveryModes: SellerProfile['deliveryModes'];
  cuisineSpecialties: Cuisine[];
};

export const SellerRepository = {
  /** The private pickup address (owner and admins only), or null if none was set. */
  async getPickupAddress(sellerId: string): Promise<PickupAddress | null> {
    const snap = await getDoc(doc(db, 'seller_profiles', sellerId, 'private', 'pickup'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      street: String(data.street ?? ''),
      postalCode: String(data.postalCode ?? ''),
      city: String(data.city ?? ''),
      ...(data.instructions ? { instructions: String(data.instructions) } : {}),
    };
  },

  /** Saves (or, with null, removes) the private pickup address; checked again by firestore.rules. */
  async savePickupAddress(sellerId: string, address: PickupAddress | null) {
    const ref = doc(db, 'seller_profiles', sellerId, 'private', 'pickup');
    if (!address) {
      await deleteDoc(ref);
      return;
    }
    await setDoc(ref, {
      street: address.street.trim(),
      postalCode: address.postalCode.trim(),
      city: address.city.trim(),
      ...(address.instructions?.trim() ? { instructions: address.instructions.trim() } : {}),
      updatedAt: createTimestamp(),
    });
  },

  /** Every seller profile. fallback is shown if the read fails (the customer app passes its demo shops). */
  subscribeAll(onChange: (sellers: SellerProfile[]) => void, fallback: SellerProfile[] = []) {
    return onSnapshot(
      collection(db, 'seller_profiles'),
      (snapshot) => {
        onChange(
          snapshot.docs.map((item) =>
            fromFirestoreSellerProfileDoc(item.id, item.data() as FirestoreSellerProfileDoc)
          )
        );
      },
      (error) => {
        logFirestoreListenerError('seller.all', error);
        onChange(fallback);
      }
    );
  },

  subscribeOwned(ownerUserId: string, onChange: (seller: SellerProfile | null) => void) {
    return onSnapshot(
      query(collection(db, 'seller_profiles'), where('ownerUserId', '==', ownerUserId)),
      (snapshot) => {
        if (!snapshot.docs.length) {
          onChange(null);
          return;
        }

        onChange(
          fromFirestoreSellerProfileDoc(
            snapshot.docs[0].id,
            snapshot.docs[0].data() as FirestoreSellerProfileDoc
          )
        );
      },
      (error) => {
        logFirestoreListenerError('seller.owned', error);
        onChange(null);
      }
    );
  },

  async create(user: AppUser, input: SellerProfileInput): Promise<SellerProfile> {
    const ref = doc(collection(db, 'seller_profiles'));
    const profile: SellerProfile = {
      id: ref.id,
      ownerUserId: user.id,
      type: input.type,
      brandName: input.brandName,
      description: input.description,
      email: user.email,
      countryCode: input.countryCode.toUpperCase(),
      city: input.city,
      deliveryModes: input.deliveryModes,
      verificationStatus: initialVerificationStatus(input.type),
      tags: [input.type, input.city.toLowerCase()],
      cuisineSpecialties: input.cuisineSpecialties,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await setDoc(ref, toFirestoreSellerProfileDoc(profile));
    return profile;
  },

  /**
   * Turns an existing profile (typically the auto-created "individual" one)
   * into a restaurant or shop application. It goes back to 'pending' until an
   * admin approves it — firestore.rules only lets the owner write 'pending'.
   */
  async applyAsBusiness(seller: SellerProfile, input: SellerProfileInput): Promise<SellerProfile> {
    const verificationStatus = initialVerificationStatus(input.type);
    const tags = [input.type, input.city.toLowerCase()];
    const countryCode = input.countryCode.toUpperCase();

    await updateDoc(doc(db, 'seller_profiles', seller.id), {
      type: input.type,
      brandName: input.brandName,
      description: input.description,
      city: input.city,
      countryCode,
      deliveryModes: input.deliveryModes,
      cuisineSpecialties: input.cuisineSpecialties,
      verificationStatus,
      tags,
      updatedAt: createTimestamp(),
    });

    return {
      ...seller,
      ...input,
      countryCode,
      verificationStatus,
      tags,
      updatedAt: new Date().toISOString(),
    };
  },

  async setOpenStatus(sellerId: string, isOpen: boolean) {
    await updateDoc(doc(db, 'seller_profiles', sellerId), { isOpen });
  },

  /** Public cook profile; cuisines stay mirrored in cuisineSpecialties for search. */
  async updateCook(sellerId: string, cook: CookProfile) {
    await updateDoc(doc(db, 'seller_profiles', sellerId), {
      cook: stripUndefined(cook),
      cuisineSpecialties: cook.cuisines,
      updatedAt: createTimestamp(),
    });
  },

  /** Adds cuisines to the shop's specialties (and to the cook profile, which they mirror). */
  async addCuisineSpecialties(sellerId: string, cuisines: Cuisine[], hasCook: boolean) {
    if (!cuisines.length) return;
    await updateDoc(doc(db, 'seller_profiles', sellerId), {
      cuisineSpecialties: arrayUnion(...cuisines),
      ...(hasCook ? { 'cook.cuisines': arrayUnion(...cuisines) } : {}),
      updatedAt: createTimestamp(),
    });
  },

  async updateRestaurant(sellerId: string, restaurant: RestaurantProfile) {
    await updateDoc(doc(db, 'seller_profiles', sellerId), {
      restaurant: stripUndefined(restaurant),
      updatedAt: createTimestamp(),
    });
  },

  async updateShop(sellerId: string, shop: ShopProfile) {
    await updateDoc(doc(db, 'seller_profiles', sellerId), {
      shop: stripUndefined(shop),
      updatedAt: createTimestamp(),
    });
  },

  /** Public Impressum data; private papers go to compliance documents. */
  async updateBusiness(sellerId: string, business: BusinessInfo) {
    await updateDoc(doc(db, 'seller_profiles', sellerId), {
      business: stripUndefined({ ...business, representatives: business.representatives.map((name) => name.trim()).filter(Boolean) }),
      updatedAt: createTimestamp(),
    });
  },

  /** Where the seller appears on the map; private cooks are snapped to ~500 m (seller-location.ts). */
  async updateLocation(seller: Pick<SellerProfile, 'id' | 'type' | 'business'>, point: GeoPoint | null) {
    await updateDoc(doc(db, 'seller_profiles', seller.id), {
      location: point ? publicSellerLocation(point, seller) : deleteField(),
      updatedAt: createTimestamp(),
    });
  },

  /** Admin only (firestore.rules). */
  async setVerificationStatus(sellerId: string, status: VerificationStatus) {
    await updateDoc(doc(db, 'seller_profiles', sellerId), {
      verificationStatus: status,
      updatedAt: createTimestamp(),
    });
  },
};
