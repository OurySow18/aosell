import { TranscoderServiceClient } from '@google-cloud/video-transcoder';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { defineSecret, projectID } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onDocumentCreated, onDocumentUpdated, onDocumentWritten } from 'firebase-functions/v2/firestore';
import { logger, setGlobalOptions } from 'firebase-functions/v2';
import { getStorage } from 'firebase-admin/storage';
import { onRequest } from 'firebase-functions/v2/https';
import { onObjectFinalized } from 'firebase-functions/v2/storage';
import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import Stripe from 'stripe';

import { assignListingCode } from './listing-codes';
import { listingSlug } from './slug';
import {
  buildPostVideoJob,
  isMissingAudioError,
  parseGsUri,
  parsePostVideoPath,
  POSTER_FILE_PREFIX,
  TRANSCODER_JOB_TOPIC,
  type PostVideoJobInput,
} from './video-transcode';
import { assertDishTiming } from './dish-timing';
import { assertWeeklyPortions, countOrderPortions } from './weekly-portions';

export { sendQueuedMail } from './send-mail';
import {
  contentRemovedText,
  mailLocale,
  orderConfirmationMail,
  queueMail,
  reportDecisionMail,
  reportReceiptMail,
  sellerIdentity,
  withdrawalReceiptMail,
  type MailLocale,
} from './mail';

// Firestore lives in eur3 (Europe): functions run next to it, in Belgium.
// Exception: the two Storage triggers stay in us-central1 because the
// default Storage bucket was created there and a trigger must sit in its
// bucket's region (see docs/juridique.md to move the bucket).
setGlobalOptions({ region: 'europe-west1' });

initializeApp();

const db = getFirestore();

// Firebase Functions v2 only injects a secret into process.env for a given
// function when that function's options list it in `secrets: [...]` — these
// params are how that declaration ties back to the value set via
// `firebase functions:secrets:set`.
const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');

function getStripeClient() {
  const secretKey = stripeSecretKey.value();
  if (!secretKey) {
    throw new Error('Missing STRIPE_SECRET_KEY');
  }

  return new Stripe(secretKey);
}

export const createPaymentIntent = onCall({ secrets: [stripeSecretKey] }, async (request) => {
  if (!request.auth) {
    throw new Error('Must be signed in.');
  }

  const orderId = String(request.data?.orderId ?? '');
  if (!orderId) {
    throw new Error('Missing orderId');
  }

  // The amount and seller are read from the order document itself, never
  // trusted from the client — a caller could otherwise request a PaymentIntent
  // for any amount by passing a different amountCents.
  const orderSnap = await db.collection('orders').doc(orderId).get();
  const order = orderSnap.data();
  if (!order) {
    throw new Error('Order not found');
  }
  if (order.buyerUserId !== request.auth.uid) {
    throw new Error('This order does not belong to you.');
  }
  if (order.status !== 'created' && order.status !== 'pending_payment') {
    throw new Error('This order is not payable.');
  }

  const amount = Number(order.totalAmountCents ?? 0);
  if (!amount || amount < 0) {
    throw new Error('Invalid order total');
  }

  await assertSlotCapacity(orderId, order);
  await assertWeeklyPortions(db, order);
  await assertDishTiming(db, order);

  const stripe = getStripeClient();
  const intent = await stripe.paymentIntents.create({
    amount,
    currency: 'eur',
    automatic_payment_methods: { enabled: true },
    metadata: {
      orderId,
      sellerId: String(order.sellerId ?? ''),
    },
  });

  return {
    clientSecret: intent.client_secret,
    paymentIntentId: intent.id,
  };
});

// Paid or in-progress orders count towards a seller's capacity.
const CAPACITY_STATUSES = ['paid', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];

// Pre-order capacity (cook.capacity in packages/core/culinary/cook.ts):
// checked before taking the money, so a full slot or day is never charged.
async function assertSlotCapacity(orderId: string, order: Record<string, any>) {
  const startsAt = order.scheduledSlot?.startsAt?.toDate?.() as Date | undefined;
  if (!startsAt) return;
  const seller = (await db.collection('seller_profiles').doc(String(order.sellerId ?? '')).get()).data();
  const capacity = seller?.cook?.capacity ?? {};
  const perSlot = Number(capacity.maxOrdersPerSlot ?? 0);
  const perDay = Number(capacity.maxOrdersPerDay ?? 0);
  if (!perSlot && !perDay) return;

  // The seller's local day (Germany): Europe/Berlin midnight to midnight.
  const day = startsAt.toLocaleDateString('en-CA', { timeZone: 'Europe/Berlin' });
  const offset = startsAt.toLocaleString('en-US', { timeZone: 'Europe/Berlin', timeZoneName: 'shortOffset' }).match(/GMT([+-]\d+)/)?.[1] ?? '+1';
  const dayStart = new Date(`${day}T00:00:00${offset.startsWith('-') ? '-' : '+'}${offset.replace(/[+-]/, '').padStart(2, '0')}:00`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 3_600_000);

  const sameDay = await db
    .collection('orders')
    .where('sellerId', '==', order.sellerId)
    .where('scheduledSlot.startsAt', '>=', dayStart)
    .where('scheduledSlot.startsAt', '<', dayEnd)
    .get();
  const taken = sameDay.docs.filter((doc) => doc.id !== orderId && CAPACITY_STATUSES.includes(String(doc.data().status)));
  const inSlot = taken.filter((doc) => doc.data().scheduledSlot?.startsAt?.toMillis?.() === startsAt.getTime());

  if (perSlot && inSlot.length >= perSlot) throw new HttpsError('resource-exhausted', 'slotFull');
  if (perDay && taken.length >= perDay) throw new HttpsError('resource-exhausted', 'dayFull');
}

export const stripeWebhook = onRequest({ secrets: [stripeSecretKey, stripeWebhookSecret] }, async (req, res) => {
  const secret = stripeWebhookSecret.value();
  if (!secret) {
    res.status(500).send('Missing STRIPE_WEBHOOK_SECRET');
    return;
  }

  const stripe = getStripeClient();
  const signature = req.headers['stripe-signature'];
  if (!signature || Array.isArray(signature)) {
    res.status(400).send('Missing Stripe signature');
    return;
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.rawBody, signature, secret);
  } catch (error) {
    res.status(400).send(`Webhook error: ${(error as Error).message}`);
    return;
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const orderId = paymentIntent.metadata.orderId;

    if (orderId) {
      await db.collection('orders').doc(orderId).set(
        {
          status: 'paid',
          // Kept so a refused order can be refunded (see refundCanceledOrder).
          paymentIntentId: paymentIntent.id,
          updatedAt: new Date(),
        },
        { merge: true }
      );
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const orderId = paymentIntent.metadata.orderId;

    if (orderId) {
      await db.collection('orders').doc(orderId).set(
        {
          status: 'pending_payment',
          updatedAt: new Date(),
        },
        { merge: true }
      );
    }
  }

  res.status(200).send('ok');
});

// Statuses an order can only reach after the buyer paid.
const PAID_STATUSES = new Set(['paid', 'confirmed', 'preparing', 'out_for_delivery', 'delivered']);

// A seller refusing or cancelling a paid order refunds the buyer in full
// (decided 2026-12-09). Idempotent: Stripe dedupes on the key, and the order
// is marked 'refunded' so a second trigger does nothing.
export const refundCanceledOrder = onDocumentUpdated({ document: 'orders/{orderId}', secrets: [stripeSecretKey] }, async (event) => {
  const orderId = event.params.orderId;
  const before = event.data?.before.data();
  const after = event.data?.after.data();

  if (!before || !after || after.status !== 'canceled' || before.status === 'canceled') {
    return;
  }
  if (!PAID_STATUSES.has(String(before.status))) {
    return;
  }

  const stripe = getStripeClient();
  // The stored id is checked against Stripe's own metadata: the buyer can
  // write to their order, so it is never trusted on its own.
  let paymentIntent: Stripe.PaymentIntent | null = null;
  if (typeof after.paymentIntentId === 'string' && after.paymentIntentId) {
    const candidate = await stripe.paymentIntents.retrieve(after.paymentIntentId);
    if (candidate.metadata.orderId === orderId) paymentIntent = candidate;
  }
  if (!paymentIntent) {
    const found = await stripe.paymentIntents.search({ query: `metadata['orderId']:'${orderId}' AND status:'succeeded'`, limit: 1 });
    paymentIntent = found.data[0] ?? null;
  }
  if (!paymentIntent || paymentIntent.status !== 'succeeded') {
    console.error(`refundCanceledOrder: no succeeded payment found for order ${orderId}`);
    return;
  }

  await stripe.refunds.create(
    { payment_intent: paymentIntent.id, reason: 'requested_by_customer', metadata: { orderId } },
    { idempotencyKey: `refund-order-${orderId}` }
  );

  const timeline = Array.isArray(after.timeline) ? after.timeline : [];
  await db.collection('orders').doc(orderId).set(
    {
      status: 'refunded',
      refundedAt: new Date(),
      updatedAt: new Date(),
      timeline: [...timeline, { status: 'refunded', at: new Date() }],
    },
    { merge: true }
  );
});

export const deleteAccount = onCall(async (request) => {
  if (!request.auth) {
    throw new Error('Must be signed in.');
  }
  const uid = request.auth.uid;

  // Delete subcollections first (Firestore doesn't cascade-delete them when
  // their parent document is deleted).
  const addressesSnap = await db.collection('user_profiles').doc(uid).collection('addresses').get();
  const followsSnap = await db.collection('user_profiles').doc(uid).collection('follows').get();
  const notificationsSnap = await db.collection('notifications').doc(uid).collection('items').get();

  const batch = db.batch();
  addressesSnap.forEach((doc) => batch.delete(doc.ref));
  followsSnap.forEach((doc) => batch.delete(doc.ref));
  notificationsSnap.forEach((doc) => batch.delete(doc.ref));
  // Allergies/diets (health data) — see firestore.rules.
  batch.delete(db.collection('user_profiles').doc(uid).collection('private').doc('dietary'));
  batch.delete(db.collection('user_profiles').doc(uid));
  batch.delete(db.collection('users').doc(uid));
  batch.delete(db.collection('carts').doc(uid));
  await batch.commit();

  // Seller side: proof documents (IDs, health certificates) and their files
  // are erased, listings are archived and posts deleted. The seller profile
  // and past orders stay: other users' order history and the 10-year
  // accounting duty (§ 147 AO, § 257 HGB) need them.
  const ownedSellers = await db.collection('seller_profiles').where('ownerUserId', '==', uid).get();
  for (const seller of ownedSellers.docs) {
    const [compliance, listings, posts] = await Promise.all([
      seller.ref.collection('compliance').get(),
      db.collection('listings').where('sellerId', '==', seller.id).get(),
      db.collection('posts').where('sellerId', '==', seller.id).get(),
    ]);
    const sellerBatch = db.batch();
    compliance.forEach((doc) => sellerBatch.delete(doc.ref));
    listings.forEach((doc) => sellerBatch.update(doc.ref, { status: 'archived', updatedAt: new Date() }));
    posts.forEach((doc) => sellerBatch.delete(doc.ref));
    sellerBatch.update(seller.ref, { isOpen: false, accountDeletedAt: new Date() });
    await sellerBatch.commit();
  }
  await getStorage().bucket().deleteFiles({ prefix: `compliance/${uid}/` }).catch(() => undefined);
  await getStorage().bucket().deleteFiles({ prefix: `avatars/${uid}/` }).catch(() => undefined);

  // Comments written by this user under any post.
  const comments = await db.collectionGroup('comments').where('authorUserId', '==', uid).get();
  for (let start = 0; start < comments.docs.length; start += 400) {
    const commentBatch = db.batch();
    comments.docs.slice(start, start + 400).forEach((doc) => commentBatch.delete(doc.ref));
    await commentBatch.commit();
  }

  await getAuth().deleteUser(uid);

  return { ok: true };
});

export const sendOrderNotification = onDocumentUpdated('orders/{orderId}', async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();

  if (!after) {
    return;
  }
  const pickup = after.fulfilment === 'pickup';
  // A pickup order stays 'preparing' when ready: the buyer must still hear about it.
  const pickupJustReady = pickup && after.status === 'preparing' && Boolean(after.readyAt) && !before?.readyAt;
  if (before?.status === after.status && !pickupJustReady) {
    return;
  }

  const buyerUserId = String(after.buyerUserId ?? '');
  if (!buyerUserId) {
    return;
  }

  const locale = await userLocale(buyerUserId);
  const text = ORDER_STATUS_TEXT[locale];
  const status = String(after.status);
  const key = pickupJustReady ? 'pickup_ready' : pickup && status === 'delivered' ? 'pickup_collected' : status;
  await db.collection('notifications').doc(buyerUserId).collection('items').add({
    userId: buyerUserId,
    type: 'order_status_changed',
    title: text.title,
    body: text.statuses[key] ?? text.fallback.replace('{status}', status.replaceAll('_', ' ')),
    isRead: false,
    data: { orderId: event.params.orderId },
    createdAt: new Date(),
  });
});

const ORDER_STATUS_TEXT: Record<MailLocale, { title: string; fallback: string; statuses: Record<string, string> }> = {
  de: {
    title: 'Bestellung aktualisiert',
    fallback: 'Deine Bestellung hat jetzt den Status: {status}.',
    statuses: {
      paid: 'Zahlung erhalten. Der Verkäufer prüft deine Bestellung.',
      confirmed: 'Der Verkäufer hat deine Bestellung angenommen.',
      preparing: 'Deine Bestellung wird vorbereitet.',
      out_for_delivery: 'Deine Bestellung ist unterwegs.',
      delivered: 'Deine Bestellung wurde zugestellt.',
      canceled: 'Deine Bestellung wurde storniert.',
      refunded: 'Deine Zahlung wurde erstattet.',
      pickup_ready: 'Deine Bestellung ist fertig und kann abgeholt werden.',
      pickup_collected: 'Deine Bestellung wurde abgeholt. Guten Appetit!',
    },
  },
  en: {
    title: 'Order updated',
    fallback: 'Your order is now {status}.',
    statuses: {
      paid: 'Payment received. The seller is reviewing your order.',
      confirmed: 'The seller accepted your order.',
      preparing: 'Your order is being prepared.',
      out_for_delivery: 'Your order is on its way.',
      delivered: 'Your order was delivered.',
      canceled: 'Your order was cancelled.',
      refunded: 'Your payment was refunded.',
      pickup_ready: 'Your order is ready to collect.',
      pickup_collected: 'Your order was collected. Enjoy!',
    },
  },
  fr: {
    title: 'Commande mise à jour',
    fallback: 'Votre commande est maintenant : {status}.',
    statuses: {
      paid: 'Paiement reçu. Le vendeur examine votre commande.',
      confirmed: 'Le vendeur a accepté votre commande.',
      preparing: 'Votre commande est en préparation.',
      out_for_delivery: 'Votre commande est en route.',
      delivered: 'Votre commande a été livrée.',
      canceled: 'Votre commande a été annulée.',
      refunded: 'Votre paiement a été remboursé.',
      pickup_ready: 'Votre commande est prête : vous pouvez venir la retirer.',
      pickup_collected: 'Votre commande a été retirée. Bon appétit !',
    },
  },
};

async function userLocale(userId: string): Promise<MailLocale> {
  const profile = await db.collection('user_profiles').doc(userId).get();
  return mailLocale(profile.data()?.preferredLanguage);
}

async function userEmail(userId: string): Promise<string | undefined> {
  const user = await db.collection('users').doc(userId).get();
  const email = user.data()?.email;
  return typeof email === 'string' && !email.endsWith('@anonymous.aosell.app') ? email : undefined;
}

export const onPostLikeWritten = onDocumentWritten('posts/{postId}/likes/{userId}', async (event) => {
  const postId = event.params.postId;
  const existedBefore = event.data?.before.exists ?? false;
  const existsAfter = event.data?.after.exists ?? false;

  if (existedBefore === existsAfter) {
    return;
  }

  const delta = existsAfter ? 1 : -1;
  await db.collection('posts').doc(postId).set(
    { likeCount: FieldValue.increment(delta) },
    { merge: true }
  );
});

export const onPostCommentWritten = onDocumentWritten('posts/{postId}/comments/{commentId}', async (event) => {
  const postId = event.params.postId;
  const existedBefore = event.data?.before.exists ?? false;
  const existsAfter = event.data?.after.exists ?? false;

  if (existedBefore === existsAfter) {
    return;
  }

  const delta = existsAfter ? 1 : -1;
  await db.collection('posts').doc(postId).set(
    { commentCount: FieldValue.increment(delta) },
    { merge: true }
  );
  // A reply also counts on its thread's top-level comment.
  const parentId = (existsAfter ? event.data?.after.data() : event.data?.before.data())?.parentId;
  if (typeof parentId === 'string' && parentId) {
    const parent = db.collection('posts').doc(postId).collection('comments').doc(parentId);
    if ((await parent.get()).exists) await parent.update({ replyCount: FieldValue.increment(delta) });
  }
});

export const onCommentLikeWritten = onDocumentWritten('posts/{postId}/comments/{commentId}/likes/{userId}', async (event) => {
  const existedBefore = event.data?.before.exists ?? false;
  const existsAfter = event.data?.after.exists ?? false;
  if (existedBefore === existsAfter) return;
  const comment = db.collection('posts').doc(event.params.postId).collection('comments').doc(event.params.commentId);
  if (!(await comment.get()).exists) return;
  await comment.update({ likeCount: FieldValue.increment(existsAfter ? 1 : -1) });
});

// Follows are stored per-follower, at user_profiles/{userId}/follows/{sellerId}
// (there's no reverse index on the seller side), so the seller's own
// follower count has to be kept as a denormalized counter here instead.
export const onSellerFollowWritten = onDocumentWritten('user_profiles/{userId}/follows/{sellerId}', async (event) => {
  const sellerId = event.params.sellerId;
  const existedBefore = event.data?.before.exists ?? false;
  const existsAfter = event.data?.after.exists ?? false;

  if (existedBefore === existsAfter) {
    return;
  }

  const delta = existsAfter ? 1 : -1;
  await db.collection('seller_profiles').doc(sellerId).set(
    { followerCount: FieldValue.increment(delta) },
    { merge: true }
  );
});

// Google Cloud's supported Transcoder API regions include us-central1, which
// is also this project's default Functions region — no cross-region calls.
const TRANSCODER_LOCATION = 'us-central1';
const transcoderClient = new TranscoderServiceClient();

// post/create.tsx uploads raw, untranscoded video to post-media/{uid}/{postId}.{ext}
// (phone footage is usually .mov/HEVC, not the mp4/H.264 most players expect).
// This fires on every object finalized in the whole default bucket — not just
// video uploads — so it bails out early for anything outside that path/type.
export const onPostVideoUploaded = onObjectFinalized({ region: 'us-central1' }, async (event) => {
  const filePath = event.data.name;
  const parsed = event.data.contentType?.startsWith('video/') ? parsePostVideoPath(filePath) : null;
  if (!parsed) {
    return;
  }
  await startPostVideoJob({ bucket: event.data.bucket, filePath, ...parsed, withAudio: true });
});

async function startPostVideoJob(input: Omit<PostVideoJobInput, 'projectId'>) {
  await transcoderClient.createJob({
    parent: transcoderClient.locationPath(projectID.value(), TRANSCODER_LOCATION),
    job: buildPostVideoJob({ ...input, projectId: projectID.value() }),
  });
}

// The Transcoder posts here when a job ends. A video filmed without sound
// fails as long as the job asks for an audio stream: it is started again
// without one. Any other failure leaves the raw upload in place (it still
// plays) and clears the "processing" badge instead of leaving it forever.
export const onTranscoderJobDone = onMessagePublished({ topic: TRANSCODER_JOB_TOPIC, region: 'us-central1' }, async (event) => {
  const job = (event.data.message.json as { job?: { name?: string; state?: string; failureReason?: string } } | undefined)?.job;
  if (!job?.name || job.state !== 'FAILED') {
    return;
  }

  const [details] = await transcoderClient.getJob({ name: job.name });
  // The API moves inputUri into config.inputs once the job is created.
  const source = parseGsUri(details.inputUri || details.config?.inputs?.[0]?.uri);
  const parsed = source ? parsePostVideoPath(source.filePath) : null;
  if (!source || !parsed) {
    logger.warn('Transcoder job: not a post video', { name: job.name });
    return;
  }

  const reason = details.error?.message ?? job.failureReason;
  if (details.labels?.audio === 'yes' && isMissingAudioError(reason)) {
    await startPostVideoJob({ ...source, ...parsed, withAudio: false });
    return;
  }

  logger.error('Post video conversion failed', { postId: parsed.postId, reason });
  await db.collection('posts').doc(parsed.postId).set({ mediaProcessingStatus: 'failed' }, { merge: true });
});

// Reacts to the files the job above writes: the converted video replaces the
// raw upload, and the cover image becomes the post's poster.
export const onPostVideoTranscoded = onObjectFinalized({ region: 'us-central1' }, async (event) => {
  const filePath = event.data.name;
  const match = /^post-media-transcoded\/[^/]+\/([^/]+)\/([^/]+)$/.exec(filePath);
  if (!match) {
    return;
  }
  const [, postId, fileName] = match;
  const isVideo = fileName === 'output.mp4' && event.data.contentType?.startsWith('video/');
  const isPoster = fileName.startsWith(POSTER_FILE_PREFIX) && fileName.endsWith('.jpeg');
  if (!isVideo && !isPoster) {
    return;
  }

  // storage.googleapis.com serves objects per GCS IAM/bucket ACLs, which
  // ignore storage.rules entirely — using it 403s unless the bucket grants
  // allUsers read at the IAM level. firebasestorage.googleapis.com is the
  // endpoint that actually enforces storage.rules, which already allows
  // public read on this path.
  const url = `https://firebasestorage.googleapis.com/v0/b/${event.data.bucket}/o/${encodeURIComponent(filePath)}?alt=media`;
  await db.collection('posts').doc(postId).set(
    isVideo ? { mediaUrl: url, mediaProcessingStatus: 'ready' } : { posterUrl: url },
    { merge: true }
  );
});

// Placeholder rate — the real commission structure hasn't been decided yet;
// this just needs to exist so the rest of the courier flow has a number to
// compute with. Change this one constant once the real rate is set.
const COURIER_COMMISSION_RATE = 0.15;

function haversineDistanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

// Picks the closest available, verified courier to a pickup point (the
// seller's own location — no live courier GPS tracking in this v1, just
// whatever location a courier last reported when going "available").
// Straight-line distance, not road distance — fine at this scale.
async function findNearestAvailableCourier(
  sellerLocation: { lat: number; lng: number },
  countryCode: string,
  excludeCourierIds: string[]
): Promise<{ id: string; ownerUserId: string } | null> {
  const candidates = await db
    .collection('courier_profiles')
    .where('countryCode', '==', countryCode)
    .where('availability', '==', 'available')
    .where('verificationStatus', '==', 'verified')
    .get();

  let nearest: { id: string; ownerUserId: string; distanceKm: number } | null = null;

  candidates.forEach((candidate) => {
    if (excludeCourierIds.includes(candidate.id)) {
      return;
    }

    const location = candidate.data().location;
    if (!location) {
      return;
    }

    const distanceKm = haversineDistanceKm(sellerLocation, location);
    if (!nearest || distanceKm < nearest.distanceKm) {
      nearest = { id: candidate.id, ownerUserId: candidate.data().ownerUserId, distanceKm };
    }
  });

  return nearest;
}

// Assigns (or re-assigns, after a decline) the nearest available courier to
// an "aosell"-delivery order once it's ready to be picked up. Triggered by
// either the order entering 'preparing', or a courier declining their offer.
export const onOrderReadyForDelivery = onDocumentUpdated('orders/{orderId}', async (event) => {
  const orderId = event.params.orderId;
  const before = event.data?.before.data();
  const after = event.data?.after.data();

  if (!after || after.deliveryMode !== 'aosell' || after.fulfilment === 'pickup') {
    return;
  }

  const justEnteredPreparing = after.status === 'preparing' && before?.status !== 'preparing' && !after.courierId;
  const courierJustDeclined =
    after.courierAssignmentStatus === 'declined' && before?.courierAssignmentStatus !== 'declined';

  if (!justEnteredPreparing && !courierJustDeclined) {
    return;
  }

  const sellerSnap = await db.collection('seller_profiles').doc(String(after.sellerId)).get();
  const seller = sellerSnap.data();
  if (!seller?.location || !seller?.countryCode) {
    return;
  }

  const declinedCourierIds: string[] = after.declinedCourierIds ?? [];
  const nearest = await findNearestAvailableCourier(seller.location, seller.countryCode, declinedCourierIds);

  if (!nearest) {
    return;
  }

  await db.collection('orders').doc(orderId).set(
    { courierId: nearest.id, courierAssignmentStatus: 'offered' },
    { merge: true }
  );

  await db.collection('notifications').doc(nearest.ownerUserId).collection('items').add({
    userId: nearest.ownerUserId,
    type: 'delivery_offered',
    title: 'New delivery available',
    body: 'A nearby order is ready for pickup.',
    isRead: false,
    createdAt: new Date(),
  });
});

// Computes the courier's cut once an "aosell"-delivery order is marked
// delivered, and credits it to their running (denormalized) total — the
// actual payout itself is handled manually/outside the app for now.
export const onOrderDelivered = onDocumentUpdated('orders/{orderId}', async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();

  if (!after || after.deliveryMode !== 'aosell' || !after.courierId) {
    return;
  }
  if (after.status !== 'delivered' || before?.status === 'delivered') {
    return;
  }

  const commissionCents = Math.round(Number(after.totalAmountCents ?? 0) * COURIER_COMMISSION_RATE);

  await db.collection('orders').doc(event.params.orderId).set(
    { courierCommissionAmountCents: commissionCents },
    { merge: true }
  );
  await db.collection('courier_profiles').doc(String(after.courierId)).set(
    { totalEarnedCents: FieldValue.increment(commissionCents) },
    { merge: true }
  );
});

// Every listing (dish or product) gets a permanent public code like "DGT8MH"
// that people type in posts or the search bar to open it. Runs on every write
// so a new listing is coded within seconds and the title stored next to the
// code stays current; once coded, a write only touches listing_codes when the
// title changed, so this does not loop.
// Portions per week (packages/core/weekly-portions.ts): paid orders count
// towards each dish's weekly portions, cancelled or refunded ones give them back.
export const countWeeklyPortions = onDocumentWritten('orders/{orderId}', async (event) => {
  await countOrderPortions(db, event.data?.before.data(), event.data?.after.data());
});

export const assignListingCodeOnWrite = onDocumentWritten('listings/{listingId}', async (event) => {
  if (!event.data?.after.exists) return;
  const after = event.data.after.data() ?? {};
  const before = event.data.before.exists ? event.data.before.data() ?? {} : null;
  const slugIsCurrent = typeof after.shortCode === 'string' && after.slug === listingSlug(String(after.title ?? ''), after.shortCode);
  if (after.shortCode && before?.shortCode === after.shortCode && before?.title === after.title && slugIsCurrent) return;
  await assignListingCode(db, event.params.listingId);
});

// The courier's live position is only for the buyer while the order is on
// its way (packages/core/tracking.ts): removed as soon as it is delivered or
// cancelled.
export const clearCourierPosition = onDocumentUpdated('orders/{orderId}', async (event) => {
  const after = event.data?.after.data();
  if (!after?.courierPosition || after.status === 'out_for_delivery') return;
  await db.collection('orders').doc(event.params.orderId).update({ courierPosition: FieldValue.delete() });
});

// ── Pickup (mirrors packages/core/fulfilment.ts) ───────────────────────

type PickupAddressDoc = { street: string; postalCode: string; city: string; instructions?: string };

/** The seller's private pickup address, else the address of their Impressum. */
async function loadPickupAddress(sellerId: string, seller: Record<string, any> | undefined): Promise<PickupAddressDoc | undefined> {
  const snap = await db.collection('seller_profiles').doc(sellerId).collection('private').doc('pickup').get();
  const own = snap.data();
  if (own?.street && own?.postalCode && own?.city) {
    return {
      street: String(own.street),
      postalCode: String(own.postalCode),
      city: String(own.city),
      ...(own.instructions ? { instructions: String(own.instructions) } : {}),
    };
  }
  const business = seller?.business?.address;
  if (business?.street && business?.city) {
    return { street: String(business.street), postalCode: String(business.postalCode ?? ''), city: String(business.city) };
  }
  return undefined;
}

const SLOT_LOCALES: Record<MailLocale, string> = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR' };

/** "Di., 15. Dez., 12:00–12:30" in German time. */
function formatSlotText(slot: Record<string, any> | undefined, locale: MailLocale) {
  const start = slot?.startsAt?.toDate?.() as Date | undefined;
  const end = slot?.endsAt?.toDate?.() as Date | undefined;
  if (!start || !end) return undefined;
  const options = { timeZone: 'Europe/Berlin' } as const;
  const time = (date: Date) => date.toLocaleTimeString('en-GB', { ...options, hour: '2-digit', minute: '2-digit', hour12: false });
  // Home cooks: a whole-day slot (00:00–23:59, packages/core/preorder.ts) is just the day.
  if (time(start) === '00:00' && time(end) === '23:59') {
    return start.toLocaleDateString(SLOT_LOCALES[locale], { ...options, weekday: 'long', day: 'numeric', month: 'long' });
  }
  const day = start.toLocaleDateString(SLOT_LOCALES[locale], { ...options, weekday: 'short', day: 'numeric', month: 'short' });
  const localTime = (date: Date) => date.toLocaleTimeString(SLOT_LOCALES[locale], { ...options, hour: '2-digit', minute: '2-digit' });
  return `${day}, ${localTime(start)}–${localTime(end)}`;
}

function pickupAddressText(address: PickupAddressDoc | undefined) {
  if (!address) return '';
  return [address.street, `${address.postalCode} ${address.city}`.trim(), address.instructions].filter(Boolean).join('\n');
}

// A home cook's address stays private until the buyer has paid: then it is
// copied into the order, where the buyer can read it.
export const attachPickupAddress = onDocumentUpdated('orders/{orderId}', async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!after || after.fulfilment !== 'pickup' || after.pickupAddress) return;
  if (before?.status === 'paid' || after.status !== 'paid') return;

  const sellerId = String(after.sellerId ?? '');
  const seller = (await db.collection('seller_profiles').doc(sellerId).get()).data();
  const address = await loadPickupAddress(sellerId, seller);
  if (!address) {
    logger.warn('Pickup order without a pickup address', { orderId: event.params.orderId, sellerId });
    return;
  }
  await db.collection('orders').doc(event.params.orderId).set({ pickupAddress: address }, { merge: true });
});

// ── Legal e-mails (see mail.ts) ────────────────────────────────────────

function orderAddress(address: Record<string, any> | undefined) {
  if (!address) return '';
  return [address.fullName, address.line1, address.line2, `${address.postalCode ?? ''} ${address.city ?? ''}`.trim()].filter(Boolean).join('\n');
}

const VAT_NOTES: Record<MailLocale, Record<'vatIncluded' | 'smallBusiness' | 'privateSeller', string>> = {
  de: { vatIncluded: 'Alle Preise inkl. MwSt.', smallBusiness: 'Kein Ausweis der Umsatzsteuer (Kleinunternehmer, § 19 UStG).', privateSeller: 'Privatverkauf, keine Umsatzsteuer.' },
  en: { vatIncluded: 'All prices include VAT.', smallBusiness: 'No VAT charged (small business, § 19 UStG).', privateSeller: 'Private sale, no VAT.' },
  fr: { vatIncluded: 'Tous les prix sont TTC.', smallBusiness: 'TVA non applicable (petite entreprise, § 19 UStG).', privateSeller: 'Vente entre particuliers, sans TVA.' },
};

// Order confirmation on a durable medium (§ 312f (2) BGB), once the
// payment went through.
export const sendOrderConfirmationEmail = onDocumentUpdated('orders/{orderId}', async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!after || before?.status === 'paid' || after.status !== 'paid') return;

  const buyerUserId = String(after.buyerUserId ?? '');
  const [email, locale, sellerSnap] = await Promise.all([
    userEmail(buyerUserId),
    userLocale(buyerUserId),
    db.collection('seller_profiles').doc(String(after.sellerId ?? '')).get(),
  ]);
  if (!email) return;

  const sellerData = sellerSnap.data();
  const seller = sellerIdentity(sellerData);
  // What the buyer was shown when ordering wins over the seller's current profile.
  if (after.sellerTraderStatus) seller.trader = after.sellerTraderStatus === 'trader';
  const vatKey = !seller.trader ? 'privateSeller' : sellerData?.business?.smallBusiness ? 'smallBusiness' : 'vatIncluded';
  const created = after.createdAt?.toDate ? after.createdAt.toDate() : new Date();

  const mail = orderConfirmationMail({
    locale,
    orderId: event.params.orderId,
    orderedAt: created,
    seller,
    lines: (after.items ?? []).map((item: Record<string, any>) => ({
      title: String(item.titleSnapshot ?? ''),
      quantity: Number(item.quantity ?? 1),
      unitCents: Number(item.unitAmountCents ?? 0),
      withdrawalRight: item.withdrawalRight === true,
      options: Array.isArray(item.selectedOptions) ? item.selectedOptions.map((option: Record<string, any>) => option.choiceLabel).join(', ') : undefined,
    })),
    subtotalCents: Number(after.subtotalAmountCents ?? 0),
    deliveryFeeCents: Number(after.deliveryFeeAmountCents ?? 0),
    totalCents: Number(after.totalAmountCents ?? 0),
    deliveryAddress: orderAddress(after.deliveryAddress),
    slot: formatSlotText(after.scheduledSlot, locale),
    pickupAddress: after.fulfilment === 'pickup' ? pickupAddressText(await loadPickupAddress(String(after.sellerId ?? ''), sellerData)) || '—' : undefined,
    vatNote: VAT_NOTES[locale][vatKey],
  });
  await queueMail(email, mail.subject, mail.text);
});

// Withdrawal button (§ 356a BGB): receipt to the buyer without delay, and the
// seller learns about it in the app.
export const onOrderWithdrawn = onDocumentUpdated('orders/{orderId}', async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!after?.withdrawal || before?.withdrawal) return;

  const withdrawal = after.withdrawal as Record<string, any>;
  const orderId = event.params.orderId;
  const buyerUserId = String(after.buyerUserId ?? '');
  const sellerSnap = await db.collection('seller_profiles').doc(String(after.sellerId ?? '')).get();
  const seller = sellerIdentity(sellerSnap.data());
  const locale = await userLocale(buyerUserId);
  const ids = new Set<string>(withdrawal.itemIds ?? []);
  const items = (after.items ?? []).filter((item: Record<string, any>) => ids.has(item.id)).map((item: Record<string, any>) => `${item.quantity} × ${item.titleSnapshot}`);
  const declaredAt = withdrawal.declaredAt?.toDate ? withdrawal.declaredAt.toDate() : new Date();

  const mail = withdrawalReceiptMail({ locale, orderId, declaredAt, name: String(withdrawal.name ?? ''), seller, items, message: withdrawal.message });
  await queueMail(String(withdrawal.email ?? ''), mail.subject, mail.text);

  const ownerUserId = sellerSnap.data()?.ownerUserId;
  if (ownerUserId) {
    const sellerLocale = await userLocale(String(ownerUserId));
    const text = {
      de: { title: 'Widerruf erhalten', body: `Der Kunde hat die Bestellung ${orderId} widerrufen (${items.join(', ')}). Bitte die Rücksendung abstimmen; die Erstattung muss binnen 14 Tagen erfolgen.` },
      en: { title: 'Withdrawal received', body: `The customer withdrew from order ${orderId} (${items.join(', ')}). Please arrange the return; the refund is due within 14 days.` },
      fr: { title: 'Rétractation reçue', body: `Le client s’est rétracté de la commande ${orderId} (${items.join(', ')}). Organisez le retour ; le remboursement est dû sous 14 jours.` },
    }[sellerLocale];
    await db.collection('notifications').doc(String(ownerUserId)).collection('items').add({
      userId: ownerUserId,
      type: 'order_withdrawn',
      title: text.title,
      body: text.body,
      isRead: false,
      data: { orderId },
      createdAt: new Date(),
    });
  }
});

// Notice of illegal content: confirm receipt (Art. 16 (4) DSA).
export const onReportCreated = onDocumentCreated('reports/{reportId}', async (event) => {
  const report = event.data?.data();
  if (!report) return;
  const userId = report.reporterUserId ? String(report.reporterUserId) : undefined;
  const locale = userId ? await userLocale(userId) : 'de';
  const email = report.reporterEmail || (userId ? await userEmail(userId) : undefined);
  const mail = reportReceiptMail(locale, event.params.reportId);
  if (email) await queueMail(String(email), mail.subject, mail.text);
});

// Decision on a report: tell the reporter (Art. 16 (5) DSA) and give the
// owner of removed content a statement of reasons (Art. 17 DSA).
export const onReportDecided = onDocumentUpdated('reports/{reportId}', async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!after?.decision || before?.decision) return;

  const reportId = event.params.reportId;
  const removed = after.decision.action === 'removed';
  const statement = String(after.decision.statement ?? '');

  const reporterId = after.reporterUserId ? String(after.reporterUserId) : undefined;
  const reporterLocale = reporterId ? await userLocale(reporterId) : 'de';
  const reporterEmail = after.reporterEmail || (reporterId ? await userEmail(reporterId) : undefined);
  const mail = reportDecisionMail(reporterLocale, reportId, removed, statement);
  if (reporterEmail) await queueMail(String(reporterEmail), mail.subject, mail.text);

  if (!removed || !after.sellerId) return;
  const seller = await db.collection('seller_profiles').doc(String(after.sellerId)).get();
  const ownerUserId = seller.data()?.ownerUserId;
  if (!ownerUserId) return;
  const ownerLocale = await userLocale(String(ownerUserId));
  const labels: Record<string, Record<MailLocale, string>> = {
    post: { de: 'Beitrag', en: 'post', fr: 'publication' },
    comment: { de: 'Kommentar', en: 'comment', fr: 'commentaire' },
    listing: { de: 'Artikel', en: 'item', fr: 'article' },
    seller: { de: 'Shop', en: 'shop', fr: 'boutique' },
  };
  const text = contentRemovedText(ownerLocale, labels[String(after.targetType)]?.[ownerLocale] ?? String(after.targetType), statement);
  await db.collection('notifications').doc(String(ownerUserId)).collection('items').add({
    userId: ownerUserId,
    type: 'moderation_decision',
    title: text.title,
    body: text.body,
    isRead: false,
    data: { reportId },
    createdAt: new Date(),
  });
  const ownerEmail = await userEmail(String(ownerUserId));
  if (ownerEmail) await queueMail(ownerEmail, text.title, text.body);
});

export { postPreview } from './share-preview';
