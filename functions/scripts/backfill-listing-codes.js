#!/usr/bin/env node
// One-off script: gives every existing listing its public code ("DGT8MH").
// New listings get one from the assignListingCodeOnWrite Cloud Function; this
// covers the listings created before it was deployed. Safe to run again:
// listings that already have a code are left as they are.
//
// Usage (from the repo root, after `npm run build` in functions/):
//   node functions/scripts/backfill-listing-codes.js
// Needs credentials for the aosell-3f431 project — either run
// `gcloud auth application-default login` first, or set
// GOOGLE_APPLICATION_CREDENTIALS to a service account key JSON downloaded
// from Firebase Console > Project settings > Service accounts.

const admin = require('firebase-admin');

admin.initializeApp({ projectId: 'aosell-3f431' });

const { assignListingCode } = require('../lib/listing-codes');

async function main() {
  const db = admin.firestore();
  const snapshot = await db.collection('listings').get();
  const missing = snapshot.docs.filter((doc) => !doc.get('shortCode'));
  console.log(`${snapshot.size} listings, ${missing.length} without a code.`);

  let done = 0;
  for (const doc of missing) {
    const code = await assignListingCode(db, doc.id);
    done += 1;
    console.log(`${done}/${missing.length}  ${code ?? '(deleted)'}  ${doc.get('title') ?? doc.id}`);
  }
  console.log('Done.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
