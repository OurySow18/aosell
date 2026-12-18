import type { Localized } from './labels';

/**
 * The 14 allergens that must be declared in the EU — Regulation (EU)
 * No 1169/2011 (LMIV/FIC), Annex II. Since 13 Dec 2014 this also applies to
 * non-prepacked food (in Germany via § 4 LMIDV), and for food sold online
 * the information must be available before the purchase is concluded.
 */
export type Allergen =
  | 'gluten'
  | 'crustaceans'
  | 'eggs'
  | 'fish'
  | 'peanuts'
  | 'soybeans'
  | 'milk'
  | 'treeNuts'
  | 'celery'
  | 'mustard'
  | 'sesame'
  | 'sulphites'
  | 'lupin'
  | 'molluscs';

export const ALLERGENS: readonly Allergen[] = [
  'gluten',
  'crustaceans',
  'eggs',
  'fish',
  'peanuts',
  'soybeans',
  'milk',
  'treeNuts',
  'celery',
  'mustard',
  'sesame',
  'sulphites',
  'lupin',
  'molluscs',
];

type AllergenInfo = {
  /** Number in Annex II of Regulation (EU) 1169/2011. */
  annexIINumber: number;
  /** Code commonly printed on German menus (Allergenkennzeichnung A–N). */
  menuCode: string;
  label: Localized;
  /** What it covers, with the African-kitchen sources cooks most often miss. */
  hint: Localized;
};

export const ALLERGEN_INFO: Record<Allergen, AllergenInfo> = {
  gluten: {
    annexIINumber: 1,
    menuCode: 'A',
    label: { en: 'Cereals containing gluten', fr: 'Céréales contenant du gluten', de: 'Glutenhaltiges Getreide' },
    hint: {
      en: 'Wheat, barley, rye, oats, spelt. Couscous, chapati, bread, pastries, bouillon cubes, injera cut with wheat.',
      fr: 'Blé, orge, seigle, avoine, épeautre. Couscous de blé, chapati, pain, pâtisseries, cubes de bouillon, injera coupée au blé.',
      de: 'Weizen, Gerste, Roggen, Hafer, Dinkel. Weizencouscous, Chapati, Brot, Gebäck, Brühwürfel, mit Weizen gestrecktes Injera.',
    },
  },
  crustaceans: {
    annexIINumber: 2,
    menuCode: 'B',
    label: { en: 'Crustaceans', fr: 'Crustacés', de: 'Krebstiere' },
    hint: {
      en: 'Prawns, crab, crayfish — including ground dried crayfish and shrimp powder in egusi, jollof, ndolé, shito.',
      fr: 'Crevettes, crabe, écrevisses — y compris crevettes séchées moulues dans l’egusi, le jollof, le ndolé, le shito.',
      de: 'Garnelen, Krabben, Flusskrebse — auch gemahlene getrocknete Krebse und Garnelenpulver in Egusi, Jollof, Ndolé, Shito.',
    },
  },
  eggs: {
    annexIINumber: 3,
    menuCode: 'C',
    label: { en: 'Eggs', fr: 'Œufs', de: 'Eier' },
    hint: {
      en: 'Boiled eggs in doro wat or jollof, doughs (chin chin, puff-puff), batters, pastilla, brik.',
      fr: 'Œufs durs du doro wat ou du jollof, pâtes (chin chin, puff-puff), beignets, pastilla, brick.',
      de: 'Gekochte Eier in Doro Wat oder Jollof, Teige (Chin Chin, Puff-Puff), Ausbackteig, Pastilla, Brik.',
    },
  },
  fish: {
    annexIINumber: 4,
    menuCode: 'D',
    label: { en: 'Fish', fr: 'Poisson', de: 'Fisch' },
    hint: {
      en: 'Fresh, smoked or dried fish, stockfish, fermented fish (guedj), fish powder used as seasoning.',
      fr: 'Poisson frais, fumé ou séché, stockfish, poisson fermenté (guedj), poudre de poisson utilisée en assaisonnement.',
      de: 'Frischer, geräucherter oder getrockneter Fisch, Stockfisch, fermentierter Fisch (Guedj), Fischpulver als Würze.',
    },
  },
  peanuts: {
    annexIINumber: 5,
    menuCode: 'E',
    label: { en: 'Peanuts', fr: 'Arachides', de: 'Erdnüsse' },
    hint: {
      en: 'Peanut paste (mafé, ndolé, groundnut soup), peanut oil, suya spice (yaji), kuli-kuli, ngalakh.',
      fr: 'Pâte d’arachide (mafé, ndolé, soupe d’arachide), huile d’arachide, épice suya (yaji), kuli-kuli, ngalakh.',
      de: 'Erdnusspaste (Mafé, Ndolé, Erdnusssuppe), Erdnussöl, Suya-Gewürz (Yaji), Kuli-Kuli, Ngalakh.',
    },
  },
  soybeans: {
    annexIINumber: 6,
    menuCode: 'F',
    label: { en: 'Soybeans', fr: 'Soja', de: 'Soja' },
    hint: {
      en: 'Soy sauce, soy flour, soya chunks, some bouillon cubes and spice blends.',
      fr: 'Sauce soja, farine de soja, protéines de soja, certains cubes de bouillon et mélanges d’épices.',
      de: 'Sojasauce, Sojamehl, Sojaschnetzel, manche Brühwürfel und Gewürzmischungen.',
    },
  },
  milk: {
    annexIINumber: 7,
    menuCode: 'G',
    label: { en: 'Milk (incl. lactose)', fr: 'Lait (y compris lactose)', de: 'Milch (einschließlich Laktose)' },
    hint: {
      en: 'Curdled milk (thiakry, dégué), butter, ghee and niter kibbeh, condensed milk in bouye, wagashi cheese.',
      fr: 'Lait caillé (thiakry, dégué), beurre, ghee et niter kibbeh, lait concentré du bouye, fromage wagashi.',
      de: 'Sauermilch (Thiakry, Dégué), Butter, Ghee und Niter Kibbeh, Kondensmilch im Bouye, Wagashi-Käse.',
    },
  },
  treeNuts: {
    annexIINumber: 8,
    menuCode: 'H',
    label: { en: 'Tree nuts', fr: 'Fruits à coque', de: 'Schalenfrüchte' },
    hint: {
      en: 'Almonds, hazelnuts, walnuts, cashews, pecans, Brazil nuts, pistachios, macadamias. (Coconut and egusi are not on this list.)',
      fr: 'Amandes, noisettes, noix, noix de cajou, pécan, du Brésil, pistaches, macadamia. (La noix de coco et l’egusi n’en font pas partie.)',
      de: 'Mandeln, Haselnüsse, Walnüsse, Cashewkerne, Pekan-, Paranüsse, Pistazien, Macadamia. (Kokosnuss und Egusi gehören nicht dazu.)',
    },
  },
  celery: {
    annexIINumber: 9,
    menuCode: 'I',
    label: { en: 'Celery', fr: 'Céleri', de: 'Sellerie' },
    hint: {
      en: 'Celery stalks, celeriac, celery seed and salt — common in harira, stocks and bouillon cubes.',
      fr: 'Céleri branche, céleri-rave, graines et sel de céleri — fréquent dans la harira, les fonds et cubes de bouillon.',
      de: 'Stangen- und Knollensellerie, Selleriesamen und -salz — häufig in Harira, Fonds und Brühwürfeln.',
    },
  },
  mustard: {
    annexIINumber: 10,
    menuCode: 'J',
    label: { en: 'Mustard', fr: 'Moutarde', de: 'Senf' },
    hint: {
      en: 'Mustard in yassa marinades and dressings, mustard seeds in spice blends.',
      fr: 'Moutarde des marinades de yassa et des sauces, graines de moutarde dans les mélanges d’épices.',
      de: 'Senf in Yassa-Marinaden und Dressings, Senfkörner in Gewürzmischungen.',
    },
  },
  sesame: {
    annexIINumber: 11,
    menuCode: 'K',
    label: { en: 'Sesame seeds', fr: 'Graines de sésame', de: 'Sesamsamen' },
    hint: {
      en: 'Benne seeds, sesame paste (tahini), sesame oil, toppings on breads and snacks.',
      fr: 'Graines de sésame (benne), pâte de sésame (tahini), huile de sésame, garnitures de pains et snacks.',
      de: 'Sesamsamen (Benne), Sesampaste (Tahini), Sesamöl, Toppings auf Brot und Snacks.',
    },
  },
  sulphites: {
    annexIINumber: 12,
    menuCode: 'L',
    label: { en: 'Sulphur dioxide & sulphites', fr: 'Anhydride sulfureux et sulfites', de: 'Schwefeldioxid und Sulphite' },
    hint: {
      en: 'Above 10 mg/kg or 10 mg/l: dried fruit (raisins, apricots), some wines and vinegars, preserved vegetables.',
      fr: 'Au-delà de 10 mg/kg ou 10 mg/l : fruits secs (raisins, abricots), certains vins et vinaigres, légumes conservés.',
      de: 'Über 10 mg/kg bzw. 10 mg/l: Trockenobst (Rosinen, Aprikosen), manche Weine und Essige, konserviertes Gemüse.',
    },
  },
  lupin: {
    annexIINumber: 13,
    menuCode: 'M',
    label: { en: 'Lupin', fr: 'Lupin', de: 'Lupinen' },
    hint: {
      en: 'Lupin flour in some breads and pastries, lupin beans (termes) in North African snacks.',
      fr: 'Farine de lupin dans certains pains et pâtisseries, graines de lupin (termes) en snack nord-africain.',
      de: 'Lupinenmehl in manchen Broten und Gebäck, Lupinenkerne (Termes) als nordafrikanischer Snack.',
    },
  },
  molluscs: {
    annexIINumber: 14,
    menuCode: 'N',
    label: { en: 'Molluscs', fr: 'Mollusques', de: 'Weichtiere' },
    hint: {
      en: 'Snails (escargot, giant African snail), periwinkles, oysters, squid, and yét (fermented sea snail).',
      fr: 'Escargots (dont escargot géant d’Afrique), bigorneaux, huîtres, calamars, et yét (mollusque fermenté).',
      de: 'Schnecken (auch Achatschnecke), Strandschnecken, Austern, Tintenfisch und Yét (fermentierte Meeresschnecke).',
    },
  },
};

/** "Contains" vs "may contain traces" (cross-contact). */
export type AllergenPresence = 'contains' | 'mayContain';

/** Result of checking a dish against a buyer's allergies. */
export type AllergenMatch = 'safe' | 'mayContain' | 'unknown' | 'contains';

export function allergenMatch(
  food: { allergens: readonly Allergen[]; mayContain: readonly Allergen[]; allergensUnknown?: boolean },
  avoid: readonly Allergen[]
): AllergenMatch {
  if (avoid.some((allergen) => food.allergens.includes(allergen))) return 'contains';
  if (avoid.some((allergen) => food.mayContain.includes(allergen))) return 'mayContain';
  // Not checked by the cook: never "safe" for someone with allergies.
  if (food.allergensUnknown && avoid.length) return 'unknown';
  return 'safe';
}

/** Keeps the official Annex II order, without duplicates. */
export function sortAllergens(list: Iterable<Allergen>): Allergen[] {
  const set = new Set(list);
  return ALLERGENS.filter((allergen) => set.has(allergen));
}
