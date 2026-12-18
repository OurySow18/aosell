#!/usr/bin/env node
// One-off script: gives every existing listing and catalog dish its automatic,
// unique slug (packages/core/slug.ts). Listings get "name-code"
// ("poulet-yassa-dgt8mh", and a code if they had none); catalog dishes get
// "name-id". Safe to run again: correct slugs are left as they are.
//
// Usage (from the repo root, after `npm run build` in functions/):
//   node functions/scripts/backfill-slugs.js
// Needs credentials for the aosell-3f431 project (see backfill-listing-codes.js).

const admin = require('firebase-admin');

admin.initializeApp({ projectId: 'aosell-3f431' });

const { assignListingCode } = require('../lib/listing-codes');
const { slugifyName } = require('../lib/slug');

async function main() {
  const db = admin.firestore();

  const listings = await db.collection('listings').get();
  console.log(`${listings.size} listings.`);
  let done = 0;
  for (const doc of listings.docs) {
    const code = await assignListingCode(db, doc.id);
    done += 1;
    const after = await doc.ref.get();
    console.log(`${done}/${listings.size}  ${code ?? '(deleted)'}  ${after.get('slug') ?? ''}`);
  }

  const dishes = await db.collection('dishes').get();
  console.log(`${dishes.size} catalog dishes.`);
  let fixed = 0;
  for (const doc of dishes.docs) {
    const slug = `${slugifyName(String(doc.get('name') ?? '')) || 'plat'}-${doc.id}`;
    if (doc.get('slug') !== slug) {
      await doc.ref.update({ slug });
      fixed += 1;
      console.log(`dish  ${slug}`);
    }
  }
  console.log(`Done. ${fixed} dish slug(s) updated.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
