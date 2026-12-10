import { GERMAN_CITIES, findGermanCity, isGermanCity, searchGermanCities } from '@aosell/core/places';
import { validateShopDetails, sellerProfileFromApplication, emptyShopApplication } from '@aosell/core/seller-onboarding';

describe('German cities', () => {
  it('has no duplicates', () => {
    expect(new Set(GERMAN_CITIES).size).toBe(GERMAN_CITIES.length);
  });

  it('finds a city however it is typed', () => {
    expect(findGermanCity('bremen')).toBe('Bremen');
    expect(findGermanCity('  MÜNCHEN ')).toBe('München');
    expect(findGermanCity('Muenchen')).toBe('München');
    expect(findGermanCity('Munchen')).toBe('München');
    expect(findGermanCity('Munich')).toBe('München');
    expect(findGermanCity('Cologne')).toBe('Köln');
    expect(findGermanCity('Frankfurt')).toBe('Frankfurt am Main');
    expect(findGermanCity('Brême')).toBe('Bremen');
    expect(findGermanCity('Bremn')).toBeNull();
    expect(findGermanCity('')).toBeNull();
  });

  it('only exact list spellings count as picked', () => {
    expect(isGermanCity('Bremen')).toBe(true);
    expect(isGermanCity('bremen')).toBe(false);
  });

  it('suggests cities while typing', () => {
    // Names starting with the text come first, then names containing it.
    expect(searchGermanCities('Bre')).toEqual(['Bremen', 'Bremerhaven', 'Freiburg im Breisgau']);
    expect(searchGermanCities('mun')).toEqual(expect.arrayContaining(['München', 'Münster']));
    expect(searchGermanCities('munich')[0]).toBe('München');
    expect(searchGermanCities('')).toEqual([]);
  });
});

describe('shop city', () => {
  const base = { ...emptyShopApplication('restaurant'), brandName: 'Chez Awa', description: 'Cuisine sénégalaise maison.' };

  it('refuses a city outside the list', () => {
    expect(validateShopDetails({ ...base, city: 'Bremn' })).toEqual(['cityUnknown']);
    expect(validateShopDetails({ ...base, city: '' })).toEqual(['cityTooShort']);
    expect(validateShopDetails({ ...base, city: 'munich' })).toEqual([]);
  });

  it('stores the official spelling', () => {
    const profile = sellerProfileFromApplication({ ...base, city: 'munich' }, { id: 'u', email: 'e@example.com' }, 's');
    expect(profile.city).toBe('München');
    expect(profile.tags).toEqual(['restaurant', 'münchen']);
  });
});
