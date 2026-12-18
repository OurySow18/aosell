import { Timestamp, collection, deleteField, doc, onSnapshot, orderBy, query, setDoc, updateDoc, where } from 'firebase/firestore';

import { COMPLIANCE_DOCUMENT_TYPES, type ComplianceDocument } from '../culinary';
import { db } from '../lib/firebase/config';
import { logFirestoreListenerError } from '../lib/firebase/listener-errors';
import { createTimestamp, fromFirestoreOrderDoc, fromFirestoreSellerProfileDoc } from '../lib/firebase/mappers';
import { SellerActionError, canListingGoLive, sellerOrderChange, type SellerOrderAction } from '../seller-orders';
import { sellerProfileFromApplication, validateShopApplication, type ShopApplication } from '../seller-onboarding';
import type { FirestoreOrderDoc, FirestoreSellerProfileDoc } from '../firestore_types';
import type { Listing, Order, SellerProfile } from '../types';

/** The listing fields the seller screens need. */
export type SellerListing = Pick<
  Listing,
  'id' | 'sellerId' | 'type' | 'title' | 'shortCode' | 'status' | 'price' | 'categories' | 'inventory' | 'weekSales' | 'food' | 'product' | 'options' | 'createdAt'
> & { imageUrl?: string };

function toSellerListing(id: string, data: Record<string, any>): SellerListing {
  return {
    id,
    sellerId: data.sellerId,
    type: data.type,
    title: data.title ?? id,
    shortCode: data.shortCode,
    status: data.status,
    price: data.price ?? { amountCents: 0, currency: 'EUR' },
    categories: data.categories ?? [],
    inventory: data.inventory ?? { isUnlimited: true },
    weekSales: data.weekSales,
    food: data.food,
    product: data.product,
    options: data.options,
    imageUrl: data.primaryImageUrl ?? data.media?.[0]?.url,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : String(data.createdAt ?? ''),
  };
}

// Everything a seller does day to day: live orders, availability and stock,
// open/closed. Used by apps/seller and the customer app's seller center.
export const SellerWorkspaceRepository = {
  subscribeOwnedSeller(ownerUserId: string, onChange: (seller: SellerProfile | null) => void) {
    return onSnapshot(
      query(collection(db, 'seller_profiles'), where('ownerUserId', '==', ownerUserId)),
      (snapshot) => {
        const first = snapshot.docs[0];
        onChange(first ? fromFirestoreSellerProfileDoc(first.id, first.data() as FirestoreSellerProfileDoc) : null);
      },
      (error) => {
        logFirestoreListenerError('workspace.seller', error);
        onChange(null);
      }
    );
  },

  subscribeOrders(sellerId: string, onChange: (orders: Order[]) => void) {
    return onSnapshot(
      query(collection(db, 'orders'), where('sellerId', '==', sellerId), orderBy('createdAt', 'desc')),
      (snapshot) => onChange(snapshot.docs.map((item) => fromFirestoreOrderDoc(item.id, item.data() as FirestoreOrderDoc))),
      (error) => {
        logFirestoreListenerError('workspace.orders', error);
        onChange([]);
      }
    );
  },

  subscribeListings(sellerId: string, onChange: (listings: SellerListing[]) => void) {
    return onSnapshot(
      query(collection(db, 'listings'), where('sellerId', '==', sellerId), orderBy('createdAt', 'desc')),
      (snapshot) => onChange(snapshot.docs.map((item) => toSellerListing(item.id, item.data()))),
      (error) => {
        logFirestoreListenerError('workspace.listings', error);
        onChange([]);
      }
    );
  },

  subscribeCompliance(sellerId: string, onChange: (documents: ComplianceDocument[]) => void) {
    return onSnapshot(
      collection(db, 'seller_profiles', sellerId, 'compliance'),
      (snapshot) =>
        onChange(
          snapshot.docs.map((item) => item.data() as ComplianceDocument).filter((item) => COMPLIANCE_DOCUMENT_TYPES.includes(item.type))
        ),
      (error) => {
        logFirestoreListenerError('workspace.compliance', error);
        onChange([]);
      }
    );
  },

  /** Applies one seller action; firestore.rules checks the status transition again. */
  async applyOrderAction(
    order: Order,
    action: SellerOrderAction,
    options: { prepMinutes?: number; reason?: string; actorUserId?: string } = {}
  ) {
    const now = new Date();
    const change = sellerOrderChange(order, action, { now, prepMinutes: options.prepMinutes, reason: options.reason });
    const update: Record<string, unknown> = { updatedAt: createTimestamp() };
    if (change.status !== order.status) {
      update.status = change.status;
      update.timeline = [
        ...order.timeline.map((entry) => ({
          status: entry.status,
          at: Timestamp.fromDate(new Date(entry.at)),
          ...(entry.note !== undefined && { note: entry.note }),
          ...(entry.actorUserId !== undefined && { actorUserId: entry.actorUserId }),
        })),
        {
          status: change.status,
          at: Timestamp.fromDate(now),
          ...(change.note !== undefined && { note: change.note }),
          ...(options.actorUserId !== undefined && { actorUserId: options.actorUserId }),
        },
      ];
    }
    if (change.prepMinutes !== undefined) update.prepMinutes = change.prepMinutes;
    if (change.estimatedReadyAt) update.estimatedReadyAt = Timestamp.fromDate(new Date(change.estimatedReadyAt));
    if (change.readyAt) update.readyAt = Timestamp.fromDate(new Date(change.readyAt));
    await updateDoc(doc(db, 'orders', order.id), update);
  },

  /** Creates the account's seller profile (one per account; rules fix the verification status). */
  async createSeller(owner: { id: string; email: string }, input: ShopApplication): Promise<SellerProfile> {
    if (validateShopApplication(input).length) throw new SellerActionError('Invalid shop application.');
    const ref = doc(collection(db, 'seller_profiles'));
    const profile = sellerProfileFromApplication(input, owner, ref.id);
    const { id: _id, followerCount: _followers, createdAt, updatedAt, ...fields } = profile;
    await setDoc(ref, {
      ...fields,
      createdAt: Timestamp.fromDate(new Date(createdAt)),
      updatedAt: Timestamp.fromDate(new Date(updatedAt)),
    });
    return profile;
  },

  async setOpen(sellerId: string, isOpen: boolean) {
    await updateDoc(doc(db, 'seller_profiles', sellerId), { isOpen, updatedAt: createTimestamp() });
  },

  /**
   * Online ('active') or offline ('paused'). Going online needs a valid
   * declaration and a verified seller; rules check the seller part again.
   */
  async setListingAvailable(listing: SellerListing, available: boolean, sellerIsPublic: boolean) {
    if (available && (!sellerIsPublic || !canListingGoLive(listing))) {
      throw new SellerActionError('This listing cannot go online yet.');
    }
    await updateDoc(doc(db, 'listings', listing.id), {
      status: available ? 'active' : 'paused',
      updatedAt: createTimestamp(),
    });
  },

  /** Units in stock; null means unlimited. */
  async setStock(listingId: string, quantity: number | null) {
    // Field paths, not a new map: the weekly portion limit must survive.
    await updateDoc(doc(db, 'listings', listingId), {
      'inventory.isUnlimited': quantity === null,
      'inventory.quantity': quantity === null ? deleteField() : Math.max(0, Math.round(quantity)),
      updatedAt: createTimestamp(),
    });
  },
};
