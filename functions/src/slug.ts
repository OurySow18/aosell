// Mirrors packages/core/slug.ts (functions cannot import the app packages):
// keep slugifyName and listingSlug identical in both files.

const MAX_BASE_LENGTH = 60;

export function slugifyName(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  if (base.length <= MAX_BASE_LENGTH) return base;
  const cut = base.slice(0, MAX_BASE_LENGTH);
  const lastDash = cut.lastIndexOf('-');
  return (lastDash > 20 ? cut.slice(0, lastDash) : cut).replace(/-$/, '');
}

/** "poulet-yassa-dgt8mh": the name plus the listing's unique public code. */
export function listingSlug(title: string, shortCode: string): string {
  return `${slugifyName(title) || 'article'}-${shortCode.toLowerCase()}`;
}
