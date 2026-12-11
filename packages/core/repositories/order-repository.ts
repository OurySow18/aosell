import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

import { db } from '../lib/firebase/config';
import { logFirestoreListenerError } from '../lib/firebase/listener-errors';
import { createTimestamp, fromFirestoreOrderDoc, toFirestoreOrderDoc } from '../lib/firebase/mappers';
import type { Order } from '../types';
import type { FirestoreOrderDoc } from '../firestore_types';

// One repository for every app: buyers and sellers (customer, seller), the
// admin (subscribeAll) and couriers (subscribeForCourier, respondToAssignment).
export const OrderRepository = {
  subscribeAll(onChange: (orders: Order[]) => void) {
    return onSnapshot(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        onChange(snapshot.docs.map((item) => fromFirestoreOrderDoc(item.id, item.data() as FirestoreOrderDoc)));
      },
      (error) => {
        logFirestoreListenerError('orders.all', error);
        onChange([]);
      }
    );
  },

  subscribeForCourier(courierId: string, onChange: (orders: Order[]) => void) {
    return onSnapshot(
      query(collection(db, 'orders'), where('courierId', '==', courierId), orderBy('createdAt', 'desc')),
      (snapshot) => {
        onChange(snapshot.docs.map((item) => fromFirestoreOrderDoc(item.id, item.data() as FirestoreOrderDoc)));
      },
      (error) => {
        logFirestoreListenerError('orders.courier', error);
        onChange([]);
      }
    );
  },

  subscribeForBuyer(userId: string, onChange: (orders: Order[]) => void) {
    return onSnapshot(
      query(collection(db, 'orders'), where('buyerUserId', '==', userId), orderBy('createdAt', 'desc')),
      (snapshot) => {
        onChange(
          snapshot.docs.map((item) => fromFirestoreOrderDoc(item.id, item.data() as FirestoreOrderDoc))
        );
      },
      (error) => {
        logFirestoreListenerError('orders.buyer', error);
        onChange([]);
      }
    );
  },

  subscribeForSeller(sellerId: string, onChange: (orders: Order[]) => void) {
    return onSnapshot(
      query(collection(db, 'orders'), where('sellerId', '==', sellerId), orderBy('createdAt', 'desc')),
      (snapshot) => {
        onChange(
          snapshot.docs.map((item) => fromFirestoreOrderDoc(item.id, item.data() as FirestoreOrderDoc))
        );
      },
      (error) => {
        logFirestoreListenerError('orders.seller', error);
        onChange([]);
      }
    );
  },

  async create(order: Order) {
    const ref = doc(collection(db, 'orders'));
    const nextOrder = { ...order, id: ref.id };
    await setDoc(ref, toFirestoreOrderDoc(nextOrder));
    return nextOrder;
  },

  async advanceStatus(order: Order, nextStatus: Order['status']) {
    const nextOrder: Order = {
      ...order,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
      timeline: [...order.timeline, { status: nextStatus, at: new Date().toISOString() }],
    };

    await updateDoc(doc(db, 'orders', order.id), {
      status: nextStatus,
      updatedAt: createTimestamp(),
      // updateDoc() rejects a literal undefined field value just like
      // setDoc() does — most timeline entries have no note/actor set.
      timeline: nextOrder.timeline.map((entry) => ({
        status: entry.status,
        at: Timestamp.fromDate(new Date(entry.at)),
        ...(entry.note !== undefined && { note: entry.note }),
        ...(entry.actorUserId !== undefined && { actorUserId: entry.actorUserId }),
      })),
    });

    return nextOrder;
  },

  /**
   * The buyer withdraws through the withdrawal button (§ 356a BGB). Firestore
   * rules accept this once, from the buyer, while the order is withdrawable;
   * a Cloud Function then e-mails the receipt and tells the seller.
   */
  async declareWithdrawal(order: Order, input: { itemIds: string[]; name: string; email: string; message?: string }): Promise<Order> {
    const declaredAt = new Date().toISOString();
    const message = input.message?.trim();
    await updateDoc(doc(db, 'orders', order.id), {
      withdrawal: {
        declaredAt: Timestamp.fromDate(new Date(declaredAt)),
        itemIds: input.itemIds,
        name: input.name.trim(),
        email: input.email.trim(),
        ...(message ? { message } : {}),
      },
      updatedAt: createTimestamp(),
    });
    return { ...order, withdrawal: { declaredAt, itemIds: input.itemIds, name: input.name.trim(), email: input.email.trim(), message }, updatedAt: declaredAt };
  },

  /**
   * The assigned courier's live position while on the way (tracking.ts).
   * Only the position and updatedAt change; firestore.rules check both.
   */
  async updateCourierPosition(orderId: string, position: { lat: number; lng: number }) {
    await updateDoc(doc(db, 'orders', orderId), {
      courierPosition: { lat: position.lat, lng: position.lng, at: serverTimestamp() },
      updatedAt: createTimestamp(),
    });
  },

  // The courier accepting/declining a delivery offer — doesn't touch
  // order.status itself, only the assignment side-channel. Declining adds
  // this courier to declinedCourierIds so the Cloud Function doesn't re-offer
  // it to them when it looks for the next-nearest courier.
  async respondToAssignment(order: Order, accept: boolean) {
    await updateDoc(doc(db, 'orders', order.id), {
      courierAssignmentStatus: accept ? 'accepted' : 'declined',
      updatedAt: createTimestamp(),
      ...(!accept && order.courierId !== undefined && {
        declinedCourierIds: [...(order.declinedCourierIds ?? []), order.courierId],
      }),
    });
  },
};
