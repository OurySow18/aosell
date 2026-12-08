import type { Localized } from './labels';

export type DietTag = 'vegetarian' | 'vegan' | 'pescatarian' | 'halal' | 'noPork' | 'alcoholFree' | 'glutenFree' | 'dairyFree';

export const DIET_TAGS: readonly DietTag[] = ['halal', 'noPork', 'alcoholFree', 'vegetarian', 'vegan', 'pescatarian', 'glutenFree', 'dairyFree'];

export const DIET_LABELS: Record<DietTag, Localized> = {
  vegetarian: { en: 'Vegetarian', fr: 'Végétarien', de: 'Vegetarisch' },
  vegan: { en: 'Vegan', fr: 'Végan', de: 'Vegan' },
  pescatarian: { en: 'Pescatarian', fr: 'Pescétarien', de: 'Pescetarisch' },
  halal: { en: 'Halal', fr: 'Halal', de: 'Halal' },
  noPork: { en: 'No pork', fr: 'Sans porc', de: 'Ohne Schwein' },
  alcoholFree: { en: 'Alcohol-free', fr: 'Sans alcool', de: 'Alkoholfrei' },
  glutenFree: { en: 'Gluten-free recipe', fr: 'Recette sans gluten', de: 'Glutenfreies Rezept' },
  dairyFree: { en: 'Dairy-free', fr: 'Sans lactose ni lait', de: 'Milchfrei' },
};

/** Tags that can only be declared by the cook, never inferred from ingredients. */
export const DECLARED_ONLY_DIETS: readonly DietTag[] = ['halal'];

/** 0 = no chili … 4 = very hot. */
export type SpiceLevel = 0 | 1 | 2 | 3 | 4;

export const SPICE_LEVELS: readonly SpiceLevel[] = [0, 1, 2, 3, 4];

export const SPICE_LABELS: Record<SpiceLevel, Localized> = {
  0: { en: 'Not spicy', fr: 'Non pimenté', de: 'Nicht scharf' },
  1: { en: 'Mild', fr: 'Doux', de: 'Mild' },
  2: { en: 'Medium', fr: 'Relevé', de: 'Mittelscharf' },
  3: { en: 'Hot', fr: 'Pimenté', de: 'Scharf' },
  4: { en: 'Very hot', fr: 'Très pimenté', de: 'Sehr scharf' },
};
