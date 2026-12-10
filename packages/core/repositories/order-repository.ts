import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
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
