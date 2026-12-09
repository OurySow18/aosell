// "Buy the ingredients of a dish": for each African shop, which ingredients
// of the dish it sells, which are sold out and which it does not stock.
// The cart holds one shop per order, so baskets are built shop by shop and
// ranked by how many ingredients each one can supply.

import { ingredientInfo, isIngredientKey, type IngredientKey } from './culinary/ingredients';
import { fromPriceCents, type ProductDetails, type ProductVariant } from './product';
import type { Inventory, ListingStatus, ListingType, Money } from './types';

/** An ingredient of the dish: from the catalog, or written freely by the cook. */
export type BasketIngredient = { key: IngredientKey; label?: undefined } | { key?: undefined; label: string };

/** The fields of a listing the basket needs. */
export interface ShoppableListing {
  id: string;
  sellerId: string;
  type: ListingType;
  title: string;
  price: Money;
  status: ListingStatus;
  inventory: Inventory;
  product?: ProductDetails;
}

export type BasketLineState = 'available' | 'soldOut' | 'notStocked';

export interface BasketLine {
  ingredient: BasketIngredient;
  state: BasketLineState;
  /** The product chosen for this ingredient (also set when sold out, to show it). */
  listing?: ShoppableListing;
  /** Default variant: the cheapest one in stock. */
  variant?: ProductVariant;
  /** Price of one unit of the chosen product or variant. */
  unitPriceCents?: number;
}

export interface ShopBasket {
  sellerId: string;
  lines: BasketLine[];
  availableCount: number;
  /** Sum of the available lines, one unit each. */
  totalCents: number;
}

/** The ingredients of a dish, catalog keys first, then free-text ones. */
export function dishIngredients(food: { ingredientKeys: readonly string[]; extraIngredients: readonly string[] } | undefined): BasketIngredient[] {
  if (!food) return [];
  const keys = Array.from(new Set(food.ingredientKeys.filter(isIngredientKey))).map((key) => ({ key }));
  const extras = Array.from(new Set(food.extraIngredients.map((label) => label.trim()).filter(Boolean))).map((label) => ({ label }));
  return [...keys, ...extras];
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set(['the', 'and', 'with', 'les', 'des', 'aux', 'avec', 'pour', 'und', 'mit', 'der', 'die', 'das']);

function contentWords(value: string) {
  return normalize(value)
    .split(' ')
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
}

/**
 * The title names the ingredient: every important word of the ingredient
 * appears in it, allowing one missing qualifier when the name has three
 * words or more ("Palm oil 1 l" is "Red palm oil", "Huile de palme" is
 * "Huile de palme rouge").
 */
function titleNames(title: string, name: string) {
  const titleWords = new Set(contentWords(title));
  const words = contentWords(name);
  if (!words.length) return false;
  const found = words.filter((word) => titleWords.has(word)).length;
  return words.length >= 3 ? found >= words.length - 1 : found === words.length;
}

/**
 * How well a product matches an ingredient: 2 when the seller linked it
 * explicitly, 1 when its title names the ingredient (in any language),
 * 0 otherwise.
 */
export function ingredientMatchScore(listing: Pick<ShoppableListing, 'title' | 'product'>, ingredient: BasketIngredient): 0 | 1 | 2 {
  if (ingredient.key) {
    if (listing.product?.ingredientKeys?.includes(ingredient.key)) return 2;
    // Labels like "Cassava flour (fufu)": match the part before the bracket.
    const labels = Object.values(ingredientInfo(ingredient.key).label).map((label) => label.replace(/\s*\(.*\)\s*$/, ''));
    return labels.some((label) => titleNames(listing.title, label)) ? 1 : 0;
  }
  return titleNames(listing.title, ingredient.label) ? 1 : 0;
}

function inventoryInStock(inventory: Inventory) {
  return inventory.isUnlimited || (inventory.quantity ?? 0) > 0;
}

/** Cheapest variant in stock, or undefined when there are no variants. */
function defaultVariant(product: ProductDetails | undefined) {
  return (product?.variants ?? []).filter((variant) => variant.available).sort((a, b) => a.priceCents - b.priceCents)[0];
}

function isInStock(listing: ShoppableListing) {
  if (!inventoryInStock(listing.inventory)) return false;
  const variants = listing.product?.variants ?? [];
  return !variants.length || variants.some((variant) => variant.available);
}

function lineFor(ingredient: BasketIngredient, candidates: readonly ShoppableListing[]): BasketLine {
  const scored = candidates
    .map((listing) => ({ listing, score: ingredientMatchScore(listing, ingredient), inStock: isInStock(listing) }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        Number(b.inStock) - Number(a.inStock) ||
        b.score - a.score ||
        fromPriceCents(a.listing.price.amountCents, a.listing.product?.variants) - fromPriceCents(b.listing.price.amountCents, b.listing.product?.variants)
    );
  const best = scored[0];
  if (!best) return { ingredient, state: 'notStocked' };
  if (!best.inStock) return { ingredient, state: 'soldOut', listing: best.listing };
  const variant = defaultVariant(best.listing.product);
  return { ingredient, state: 'available', listing: best.listing, variant, unitPriceCents: variant?.priceCents ?? best.listing.price.amountCents };
}

/**
 * One basket per shop, best coverage first (then lowest total). Only
 * published products of the given shops are considered.
 */
export function buildShopBaskets(ingredients: readonly BasketIngredient[], shopIds: readonly string[], listings: readonly ShoppableListing[]): ShopBasket[] {
  return shopIds
    .map((sellerId) => {
      const candidates = listings.filter((listing) => listing.sellerId === sellerId && listing.type === 'product' && listing.status === 'active');
      const lines = ingredients.map((ingredient) => lineFor(ingredient, candidates));
      const available = lines.filter((line) => line.state === 'available');
      return {
        sellerId,
        lines,
        availableCount: available.length,
        totalCents: available.reduce((sum, line) => sum + (line.unitPriceCents ?? 0), 0),
      };
    })
    .sort((a, b) => b.availableCount - a.availableCount || a.totalCents - b.totalCents);
}
