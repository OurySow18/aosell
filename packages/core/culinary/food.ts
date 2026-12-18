import type { AdditiveDeclaration } from './additives';
import { ADDITIVE_DECLARATIONS } from './additives';
import type { Allergen, AllergenMatch } from './allergens';
import { allergenMatch, sortAllergens } from './allergens';
import type { Cuisine } from './cuisines';
import type { DietTag, SpiceLevel } from './diets';
import { DIET_TAGS } from './diets';
import type { IngredientKey } from './ingredients';
import { ingredientInfo, isIngredientKey } from './ingredients';
import type { Localized } from './labels';

export type Course =
  | 'starter'
  | 'soup'
  | 'main'
  | 'side'
  | 'sauce'
  | 'streetFood'
  | 'snack'
  | 'pastry'
  | 'dessert'
  | 'drink'
  | 'breakfast'
  | 'condiment';

export const COURSES: readonly Course[] = ['starter', 'soup', 'main', 'side', 'sauce', 'streetFood', 'snack', 'pastry', 'dessert', 'drink', 'breakfast', 'condiment'];

export const COURSE_LABELS: Record<Course, Localized> = {
  starter: { en: 'Starter', fr: 'Entrée', de: 'Vorspeise' },
  soup: { en: 'Soup', fr: 'Soupe', de: 'Suppe' },
  main: { en: 'Main dish', fr: 'Plat principal', de: 'Hauptgericht' },
  side: { en: 'Side / staple', fr: 'Accompagnement', de: 'Beilage' },
  sauce: { en: 'Sauce / stew', fr: 'Sauce', de: 'Sauce / Eintopf' },
  streetFood: { en: 'Street food', fr: 'Street food', de: 'Streetfood' },
  snack: { en: 'Snack', fr: 'Snack / amuse-bouche', de: 'Snack' },
  pastry: { en: 'Pastry', fr: 'Pâtisserie', de: 'Gebäck' },
  dessert: { en: 'Dessert', fr: 'Dessert', de: 'Dessert' },
  drink: { en: 'Drink', fr: 'Boisson', de: 'Getränk' },
  breakfast: { en: 'Breakfast', fr: 'Petit-déjeuner', de: 'Frühstück' },
  condiment: { en: 'Condiment / jar', fr: 'Condiment / bocal', de: 'Würzsauce / Glas' },
};

export type ServingTemperature = 'hot' | 'cold' | 'ambient' | 'frozen';

export const SERVING_TEMPERATURE_LABELS: Record<ServingTemperature, Localized> = {
  hot: { en: 'Served hot', fr: 'Servi chaud', de: 'Warm serviert' },
  cold: { en: 'Served cold', fr: 'Servi froid', de: 'Kalt serviert' },
  ambient: { en: 'Room temperature', fr: 'Température ambiante', de: 'Zimmertemperatur' },
  frozen: { en: 'Frozen', fr: 'Surgelé', de: 'Tiefgekühlt' },
};

export type StorageMode = 'ambient' | 'refrigerated' | 'frozen';

export const STORAGE_LABELS: Record<StorageMode, Localized> = {
  ambient: { en: 'Store in a cool, dry place', fr: 'À conserver au sec, à l’abri de la chaleur', de: 'Kühl und trocken lagern' },
  refrigerated: { en: 'Keep refrigerated (max. 7 °C)', fr: 'À conserver au réfrigérateur (max. 7 °C)', de: 'Gekühlt lagern (max. 7 °C)' },
  frozen: { en: 'Keep frozen (−18 °C)', fr: 'À conserver congelé (−18 °C)', de: 'Tiefgekühlt lagern (−18 °C)' },
};

export interface PortionInfo {
  /** People it feeds. */
  servings?: number;
  weightGrams?: number;
  volumeMl?: number;
  /** Pieces (pastels, accras, puff-puff…). */
  pieces?: number;
}

export interface PreparationInfo {
  /** Cooked when ordered, vs. prepared in batches. */
  madeToOrder: boolean;
  /** Time from order acceptance to ready for pickup. */
  prepTimeMinutes?: number;
  /** Must be ordered this many hours ahead (e.g. 24 h for thieboudienne). */
  preorderHours?: number;
}

/**
 * Everything a buyer needs to know about a meal or a homemade food product,
 * stored on the listing (`Listing.food`). Ingredients come from the shared
 * catalog where possible so allergens can be derived; free-text extras
 * cover the rest. `allergens`, `mayContain`, `additives` and `diets` are
 * the cook's confirmed declaration — derivation only pre-fills them.
 */
export interface FoodDetails {
  /** Reference dish from the shared catalog (AFRICAN_DISHES), if any. */
  dishKey?: string;
  cuisine?: Cuisine;
  course?: Course;
  ingredientKeys: IngredientKey[];
  /** Ingredients that are not in the catalog, as written by the cook. */
  extraIngredients: string[];
  allergens: Allergen[];
  /** "May contain traces" — cross-contact in the kitchen. */
  mayContain: Allergen[];
  additives: AdditiveDeclaration[];
  diets: DietTag[];
  /** The cook holds a halal certificate (vs. simply declaring halal). */
  halalCertified?: boolean;
  spiceLevel: SpiceLevel;
  /** Chili can be served on the side. */
  chiliOnSide?: boolean;
  portion?: PortionInfo;
  preparation: PreparationInfo;
  servingTemperature?: ServingTemperature;
  /** For jars, drinks and frozen meals. */
  storage?: StorageMode;
  shelfLifeDays?: number;
  reheatingInstructions?: string;
  /** When the cook last confirmed the allergen declaration. */
  allergensConfirmedAt?: string;
  /**
   * The cook answered "I don't know" to the allergen question: the dish can
   * be published, buyers are told the allergens are not checked, and it is
   * never shown as safe to someone avoiding allergens. Allergens coming from
   * catalog ingredients are still listed.
   */
  allergensUnknown?: boolean;
}

export function emptyFoodDetails(overrides: Partial<FoodDetails> = {}): FoodDetails {
  return {
    ingredientKeys: [],
    extraIngredients: [],
    allergens: [],
    mayContain: [],
    additives: [],
    diets: [],
    spiceLevel: 0,
    preparation: { madeToOrder: true },
    ...overrides,
  };
}

export type DerivedFoodFacts = {
  allergens: Allergen[];
  mayContain: Allergen[];
  additives: AdditiveDeclaration[];
  /** Diet tags the catalog ingredients allow (halal is never derived). */
  diets: DietTag[];
};

/** What the catalog says about a list of ingredients. */
export function deriveFromIngredients(keys: readonly string[]): DerivedFoodFacts {
  const allergens = new Set<Allergen>();
  const mayContain = new Set<Allergen>();
  const additives = new Set<AdditiveDeclaration>();
  let meat = false;
  let seafood = false;
  let dairy = false;
  let egg = false;
  let honey = false;
  let pork = false;
  let alcohol = false;

  for (const key of keys) {
    if (!isIngredientKey(key)) continue;
    const info = ingredientInfo(key);
    info.allergens?.forEach((allergen) => allergens.add(allergen));
    info.mayContain?.forEach((allergen) => mayContain.add(allergen));
    info.additives?.forEach((additive) => additives.add(additive));
    meat ||= info.animal === 'meat';
    seafood ||= info.animal === 'seafood';
    dairy ||= info.animal === 'dairy';
    egg ||= info.animal === 'egg';
    honey ||= info.animal === 'honey';
    pork ||= Boolean(info.pork);
    alcohol ||= Boolean(info.alcohol);
  }

  allergens.forEach((allergen) => mayContain.delete(allergen));

  const diets = new Set<DietTag>();
  if (!meat && !seafood) diets.add('vegetarian');
  if (!meat && !seafood && !dairy && !egg && !honey) diets.add('vegan');
  if (!meat && seafood) diets.add('pescatarian');
  if (!pork) diets.add('noPork');
  if (!alcohol) diets.add('alcoholFree');
  if (!allergens.has('gluten') && !mayContain.has('gluten')) diets.add('glutenFree');
  if (!allergens.has('milk') && !mayContain.has('milk')) diets.add('dairyFree');

  return {
    allergens: sortAllergens(allergens),
    mayContain: sortAllergens(mayContain),
    additives: ADDITIVE_DECLARATIONS.filter((additive) => additives.has(additive)),
    diets: DIET_TAGS.filter((diet) => diets.has(diet)),
  };
}

/** Pre-fills a declaration from the ingredients, keeping what the cook added. */
export function applyDerivedFacts(food: FoodDetails): FoodDetails {
  const derived = deriveFromIngredients(food.ingredientKeys);
  const allergens = sortAllergens([...food.allergens, ...derived.allergens]);
  return {
    ...food,
    allergens,
    mayContain: sortAllergens([...food.mayContain, ...derived.mayContain]).filter((allergen) => !allergens.includes(allergen)),
    additives: ADDITIVE_DECLARATIONS.filter((additive) => food.additives.includes(additive) || derived.additives.includes(additive)),
  };
}

export type FoodIssueCode =
  | 'allergensNotConfirmed'
  | 'undeclaredAllergen'
  | 'undeclaredAdditive'
  | 'dietConflict'
  | 'noIngredients'
  | 'portionMissing'
  | 'storageMissing';

export type FoodIssue = {
  code: FoodIssueCode;
  /** Errors block publishing; warnings are advice. */
  severity: 'error' | 'warning';
  allergen?: Allergen;
  additive?: AdditiveDeclaration;
  diet?: DietTag;
};

/**
 * Checks a declaration before publishing. Allergen information is a legal
 * duty for food sold in the EU, so missing or contradictory allergens are
 * errors, not warnings.
 */
export function validateFoodDetails(food: FoodDetails): FoodIssue[] {
  const issues: FoodIssue[] = [];
  const derived = deriveFromIngredients(food.ingredientKeys);

  if (!food.ingredientKeys.length && !food.extraIngredients.length) {
    issues.push({ code: 'noIngredients', severity: 'error' });
  }
  // Unanswered "do you know the allergens?". Answering yes is confirmed when publishing.
  if (!allergensAnswered(food)) {
    issues.push({ code: 'allergensNotConfirmed', severity: 'error' });
  }
  for (const allergen of derived.allergens) {
    if (!food.allergens.includes(allergen)) {
      issues.push({ code: 'undeclaredAllergen', severity: 'error', allergen });
    }
  }
  for (const additive of derived.additives) {
    if (!food.additives.includes(additive)) {
      issues.push({ code: 'undeclaredAdditive', severity: 'warning', additive });
    }
  }

  const derivable: DietTag[] = ['vegetarian', 'vegan', 'pescatarian', 'noPork', 'alcoholFree', 'glutenFree', 'dairyFree'];
  for (const diet of food.diets) {
    if (derivable.includes(diet) && !derived.diets.includes(diet)) {
      issues.push({ code: 'dietConflict', severity: 'error', diet });
    }
  }
  if (food.diets.includes('glutenFree') && food.allergens.includes('gluten')) {
    issues.push({ code: 'dietConflict', severity: 'error', diet: 'glutenFree' });
  }
  if (food.diets.includes('dairyFree') && food.allergens.includes('milk')) {
    issues.push({ code: 'dietConflict', severity: 'error', diet: 'dairyFree' });
  }
  if (food.diets.includes('halal') && (!derived.diets.includes('noPork') || !derived.diets.includes('alcoholFree'))) {
    issues.push({ code: 'dietConflict', severity: 'error', diet: 'halal' });
  }

  if (!food.portion || Object.values(food.portion).every((value) => !value)) {
    issues.push({ code: 'portionMissing', severity: 'warning' });
  }
  if ((food.course === 'condiment' || food.course === 'drink' || food.servingTemperature === 'frozen') && !food.storage) {
    issues.push({ code: 'storageMissing', severity: 'warning' });
  }
  return issues;
}

/** The cook said they know the allergens (or confirmed them before the question existed). */
export function allergensKnown(food: Pick<FoodDetails, 'allergensUnknown' | 'allergensConfirmedAt'>) {
  return food.allergensUnknown === false || (!food.allergensUnknown && Boolean(food.allergensConfirmedAt));
}

export function allergensAnswered(food: Pick<FoodDetails, 'allergensUnknown' | 'allergensConfirmedAt'>) {
  return Boolean(food.allergensUnknown) || allergensKnown(food);
}

/** What is saved: a "yes, I know them" answer is stamped as confirmed now. */
export function foodWithConfirmation(food: FoodDetails, now = new Date()): FoodDetails {
  return allergensKnown(food)
    ? { ...food, allergensUnknown: false, allergensConfirmedAt: now.toISOString() }
    : { ...food, allergensConfirmedAt: undefined };
}

export function canPublishFood(food: FoodDetails) {
  return validateFoodDetails(food).every((issue) => issue.severity !== 'error');
}

/**
 * What a buyer declared about themselves. Allergies are health data (GDPR
 * Art. 9): store them only at user_profiles/{uid}/private/dietary, which
 * the owner alone can read — never on the public profile document.
 */
export interface DietaryPreferences {
  avoidAllergens: Allergen[];
  requiredDiets: DietTag[];
  maxSpiceLevel?: SpiceLevel;
}

export type FoodFit = {
  allergens: AllergenMatch;
  /** Required diets the dish does not meet. */
  missingDiets: DietTag[];
  tooSpicy: boolean;
};

export function foodFit(food: FoodDetails, preferences: DietaryPreferences): FoodFit {
  return {
    allergens: allergenMatch(food, preferences.avoidAllergens),
    missingDiets: preferences.requiredDiets.filter((diet) => !food.diets.includes(diet)),
    tooSpicy:
      preferences.maxSpiceLevel !== undefined && food.spiceLevel > preferences.maxSpiceLevel && !food.chiliOnSide,
  };
}
