import type { Cuisine } from './culinary/cuisines';

type DishLike = { id: string; cuisine: Cuisine };
type ListingLike = { dishId?: string; sellerId: string };
type SellerLike = { id: string; cuisineSpecialties: Cuisine[] };

/**
 * The cuisines a listing belongs to for the cuisine filter: a dish counts
 * for its own cuisine (a Senegalese cook's Ivorian dish is Ivorian, not
 * Senegalese); anything without a dish (products) counts for its shop's
 * specialties.
 */
export function listingCuisines(listing: ListingLike, dishById: Map<string, DishLike>, sellerById: Map<string, SellerLike>): Cuisine[] {
  const dish = listing.dishId ? dishById.get(listing.dishId) : undefined;
  if (dish) return [dish.cuisine];
  return sellerById.get(listing.sellerId)?.cuisineSpecialties ?? [];
}

/** Everything the cuisine filter needs, computed once per render. */
export function buildCuisineFilter<L extends ListingLike, S extends SellerLike>(listings: L[], sellers: S[], dishes: DishLike[]) {
  const dishById = new Map(dishes.map((dish) => [dish.id, dish]));
  const sellerById = new Map(sellers.map((seller) => [seller.id, seller]));
  const cuisinesOf = (listing: L) => listingCuisines(listing, dishById, sellerById);

  /** Cuisines offered as filter chips: specialties plus the cuisines of listed dishes. */
  const available = Array.from(new Set([...sellers.flatMap((seller) => seller.cuisineSpecialties), ...listings.flatMap(cuisinesOf)]));

  return {
    available,
    listingMatches: (listing: L, cuisine: Cuisine) => cuisinesOf(listing).includes(cuisine),
    /** A seller matches through a specialty or through a dish they list. */
    sellerMatches: (seller: S, cuisine: Cuisine) =>
      seller.cuisineSpecialties.includes(cuisine) ||
      listings.some((listing) => listing.sellerId === seller.id && cuisinesOf(listing).includes(cuisine)),
  };
}
