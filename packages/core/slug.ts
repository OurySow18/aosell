// Slugs are never typed by a seller: they are built from the name and made
// unique by construction, so no two dishes, products or catalog dishes ever
// share one. functions/src/slug.ts mirrors slugifyName and listingSlug.

const MAX_BASE_LENGTH = 60;

/** "Poulet Yassa à l'oignon !" → "poulet-yassa-a-l-oignon". */
export function slugifyName(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  if (base.length <= MAX_BASE_LENGTH) return base;
  // Cut on a word boundary when there is one.
  const cut = base.slice(0, MAX_BASE_LENGTH);
  const lastDash = cut.lastIndexOf('-');
  return (lastDash > 20 ? cut.slice(0, lastDash) : cut).replace(/-$/, '');
}

/**
 * A listing's slug: its name plus its permanent public code
 * ("poulet-yassa-dgt8mh"). Codes are unique and only use capitals and digits,
 * so the lower-cased code is unique too. Until the server has assigned the
 * code (a few seconds after creation), the Firestore id stands in; the server
 * then rewrites the slug with the code.
 */
export function listingSlug(title: string, ids: { id: string; shortCode?: string }): string {
  const suffix = ids.shortCode ? ids.shortCode.toLowerCase() : ids.id;
  return `${slugifyName(title) || 'article'}-${suffix}`;
}

/** A catalog dish's slug: its name plus its Firestore id, unique by construction. */
export function dishSlug(name: string, id: string): string {
  return `${slugifyName(name) || 'plat'}-${id}`;
}
