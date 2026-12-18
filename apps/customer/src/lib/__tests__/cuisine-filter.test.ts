import { buildCuisineFilter } from '@aosell/core/cuisine-filter';

const sellers = [
  { id: 's1', cuisineSpecialties: ['senegalese' as const] },
  { id: 's2', cuisineSpecialties: ['guinean' as const] },
];
const dishes = [{ id: 'd1', cuisine: 'ivorian' as const }];
const listings = [
  { id: 'l1', sellerId: 's1', dishId: 'd1' }, // Ivorian dish from a Senegalese cook
  { id: 'l2', sellerId: 's2' }, // product, no dish
];

describe('cuisine filter', () => {
  const filter = buildCuisineFilter(listings, sellers, dishes);

  it('offers specialties and the cuisines of listed dishes', () => {
    expect(filter.available.sort()).toEqual(['guinean', 'ivorian', 'senegalese']);
  });

  it('matches a dish by its own cuisine, not the shop specialty', () => {
    expect(filter.listingMatches(listings[0], 'ivorian')).toBe(true);
    expect(filter.listingMatches(listings[0], 'senegalese')).toBe(false);
  });

  it('matches a listing without a dish by the shop specialties', () => {
    expect(filter.listingMatches(listings[1], 'guinean')).toBe(true);
  });

  it('matches a seller by specialty or by a listed dish', () => {
    expect(filter.sellerMatches(sellers[0], 'ivorian')).toBe(true);
    expect(filter.sellerMatches(sellers[0], 'senegalese')).toBe(true);
    expect(filter.sellerMatches(sellers[1], 'ivorian')).toBe(false);
  });
});
