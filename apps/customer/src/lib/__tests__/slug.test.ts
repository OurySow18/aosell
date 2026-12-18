import { dishSlug, listingSlug, slugifyName } from '@aosell/core/slug';

describe('slugifyName', () => {
  it('lower-cases, strips accents and punctuation', () => {
    expect(slugifyName("Poulet Yassa à l'oignon !")).toBe('poulet-yassa-a-l-oignon');
    expect(slugifyName('Große Soße')).toBe('grosse-sosse');
    expect(slugifyName('  Mafé  ')).toBe('mafe');
  });

  it('keeps long names short, on a word boundary', () => {
    const slug = slugifyName('Riz gras au poulet braisé avec bananes plantains frites et sauce piment maison');
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('listingSlug', () => {
  it('uses the public code once assigned', () => {
    expect(listingSlug('Poulet Yassa', { id: 'AbC123xyz', shortCode: 'DGT8MH' })).toBe('poulet-yassa-dgt8mh');
  });

  it('falls back to the id before the code exists', () => {
    expect(listingSlug('Poulet Yassa', { id: 'AbC123xyz' })).toBe('poulet-yassa-AbC123xyz');
  });

  it('never gives two listings with the same name the same slug', () => {
    const a = listingSlug('Thiéboudienne', { id: 'a', shortCode: 'DGT8MH' });
    const b = listingSlug('Thiéboudienne', { id: 'b', shortCode: 'K4P2QZ' });
    expect(a).not.toBe(b);
  });

  it('still works for a name without letters or digits', () => {
    expect(listingSlug('🔥🔥', { id: 'x', shortCode: 'DGT8MH' })).toBe('article-dgt8mh');
  });
});

describe('dishSlug', () => {
  it('appends the dish id', () => {
    expect(dishSlug('Mafé', 'Q1w2E3')).toBe('mafe-Q1w2E3');
  });
});
