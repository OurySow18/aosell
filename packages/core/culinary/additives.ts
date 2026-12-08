import type { Localized } from './labels';

/**
 * Additives that must be flagged on non-prepacked food in Germany
 * (§ 5 Lebensmittelzusatzstoff-Durchführungsverordnung, LMZDV 2021). The
 * German wording is the legal one to print next to the dish.
 * Bouillon cubes — ubiquitous in African cooking — usually trigger
 * "mit Geschmacksverstärker".
 */
export type AdditiveDeclaration =
  | 'colouring'
  | 'preservative'
  | 'antioxidant'
  | 'flavourEnhancer'
  | 'sulphured'
  | 'blackened'
  | 'waxed'
  | 'phosphate'
  | 'nitritePickled'
  | 'nitrate'
  | 'sweetener'
  | 'phenylalanine'
  | 'caffeine'
  | 'quinine';

export const ADDITIVE_DECLARATIONS: readonly AdditiveDeclaration[] = [
  'colouring',
  'preservative',
  'antioxidant',
  'flavourEnhancer',
  'sulphured',
  'blackened',
  'waxed',
  'phosphate',
  'nitritePickled',
  'nitrate',
  'sweetener',
  'phenylalanine',
  'caffeine',
  'quinine',
];

type AdditiveInfo = {
  /** E numbers concerned, for the cook's reference. */
  eNumbers: string;
  label: Localized;
};

export const ADDITIVE_INFO: Record<AdditiveDeclaration, AdditiveInfo> = {
  colouring: { eNumbers: 'E 100–E 180', label: { en: 'with colouring', fr: 'avec colorant', de: 'mit Farbstoff' } },
  preservative: { eNumbers: 'E 200–E 219, E 230–E 235, E 239, E 249–E 252, E 280–E 285, E 1105', label: { en: 'with preservative', fr: 'avec conservateur', de: 'mit Konservierungsstoff' } },
  antioxidant: { eNumbers: 'E 300–E 321, E 586', label: { en: 'with antioxidant', fr: 'avec antioxydant', de: 'mit Antioxidationsmittel' } },
  flavourEnhancer: { eNumbers: 'E 620–E 635', label: { en: 'with flavour enhancer', fr: 'avec exhausteur de goût', de: 'mit Geschmacksverstärker' } },
  sulphured: { eNumbers: 'E 220–E 228', label: { en: 'sulphured', fr: 'soufré', de: 'geschwefelt' } },
  blackened: { eNumbers: 'E 579, E 585', label: { en: 'blackened (olives)', fr: 'noirci (olives)', de: 'geschwärzt' } },
  waxed: { eNumbers: 'E 901–E 905', label: { en: 'waxed (fruit)', fr: 'ciré (fruits)', de: 'gewachst' } },
  phosphate: { eNumbers: 'E 338–E 341, E 343, E 450–E 452', label: { en: 'with phosphate', fr: 'avec phosphate', de: 'mit Phosphat' } },
  nitritePickled: { eNumbers: 'E 249–E 250', label: { en: 'with nitrite curing salt', fr: 'avec sel nitrité', de: 'mit Nitritpökelsalz' } },
  nitrate: { eNumbers: 'E 251–E 252', label: { en: 'with nitrate', fr: 'avec nitrate', de: 'mit Nitrat' } },
  sweetener: { eNumbers: 'E 950–E 969', label: { en: 'with sweetener', fr: 'avec édulcorant', de: 'mit Süßungsmittel' } },
  phenylalanine: { eNumbers: 'E 951, E 962', label: { en: 'contains a source of phenylalanine', fr: 'contient une source de phénylalanine', de: 'enthält eine Phenylalaninquelle' } },
  caffeine: { eNumbers: '—', label: { en: 'contains caffeine', fr: 'contient de la caféine', de: 'koffeinhaltig' } },
  quinine: { eNumbers: '—', label: { en: 'contains quinine', fr: 'contient de la quinine', de: 'chininhaltig' } },
};
