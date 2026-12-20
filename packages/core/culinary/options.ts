import type { Allergen } from './allergens';
import { sortAllergens } from './allergens';
import type { Weekday } from './cook';
import { WEEKDAYS } from './cook';
import { deriveFromIngredients } from './food';
import type { IngredientKey } from './ingredients';
import type { Localized } from './labels';

// Menu options on a meal listing (`Listing.options`): sides, size, spice,
// extras, drinks in a formula… Each group says how many choices the buyer
// must / may pick; each choice can change the price and add allergens.

export interface OptionChoice {
  id: string;
  /** As written by the seller, in their language. */
  label: string;
  /** Added to the listing price (0 for free choices). */
  priceDeltaCents: number;
  /** Catalog ingredients the choice adds; its allergens are derived from them. */
  ingredientKeys?: IngredientKey[];
  /** Allergens this choice adds to the dish (derived + declared). */
  allergens: Allergen[];
  available: boolean;
}

export interface OptionGroup {
  id: string;
  label: string;
  /** 0 = optional; 1+ = required. */
  minSelect: number;
  maxSelect: number;
  choices: OptionChoice[];
}

/** A buyer's pick, snapshotted on cart and order lines. */
export interface SelectedOption {
  groupId: string;
  groupLabel: string;
  choiceId: string;
  choiceLabel: string;
  priceDeltaCents: number;
}

/** groupId → chosen choice ids. */
export type OptionSelection = Record<string, string[]>;

export const MAX_OPTION_GROUPS = 8;
export const MAX_OPTION_CHOICES = 15;

let idCounter = 0;
/** Short local id, unique within a listing. */
export function newOptionId(prefix: 'g' | 'c') {
  idCounter += 1;
  return `${prefix}${Date.now().toString(36)}${idCounter.toString(36)}`;
}

export function isRequiredGroup(group: OptionGroup) {
  return group.minSelect > 0;
}

/** Allergens of a choice: from its ingredients plus anything declared. */
export function choiceAllergens(choice: Pick<OptionChoice, 'ingredientKeys' | 'allergens'>): Allergen[] {
  return sortAllergens([...(choice.allergens ?? []), ...deriveFromIngredients(choice.ingredientKeys ?? []).allergens]);
}

export type OptionGroupIssue = {
  groupId: string;
  code: 'emptyGroupLabel' | 'noChoices' | 'emptyChoiceLabel' | 'minAboveMax' | 'maxAboveChoices' | 'negativePrice';
};

/** Checks the seller's option setup before saving. */
export function validateOptionGroups(groups: readonly OptionGroup[]): OptionGroupIssue[] {
  const issues: OptionGroupIssue[] = [];
  for (const group of groups) {
    if (!group.label.trim()) issues.push({ groupId: group.id, code: 'emptyGroupLabel' });
    if (!group.choices.length) issues.push({ groupId: group.id, code: 'noChoices' });
    if (group.choices.some((choice) => !choice.label.trim())) issues.push({ groupId: group.id, code: 'emptyChoiceLabel' });
    if (group.minSelect > group.maxSelect) issues.push({ groupId: group.id, code: 'minAboveMax' });
    if (group.maxSelect > group.choices.length) issues.push({ groupId: group.id, code: 'maxAboveChoices' });
    if (group.choices.some((choice) => choice.priceDeltaCents < 0)) issues.push({ groupId: group.id, code: 'negativePrice' });
  }
  return issues;
}

export type SelectionIssue = { groupId: string; code: 'tooFew' | 'tooMany' | 'unavailable' | 'unknownChoice' };

/** Checks a buyer's selection against the groups. */
export function validateSelection(groups: readonly OptionGroup[], selection: OptionSelection): SelectionIssue[] {
  const issues: SelectionIssue[] = [];
  for (const group of groups) {
    const picked = selection[group.id] ?? [];
    if (picked.length < group.minSelect) issues.push({ groupId: group.id, code: 'tooFew' });
    if (picked.length > group.maxSelect) issues.push({ groupId: group.id, code: 'tooMany' });
    for (const choiceId of picked) {
      const choice = group.choices.find((entry) => entry.id === choiceId);
      if (!choice) issues.push({ groupId: group.id, code: 'unknownChoice' });
      else if (!choice.available) issues.push({ groupId: group.id, code: 'unavailable' });
    }
  }
  return issues;
}

/** Defaults: for single required groups with one available choice, pick it. */
export function defaultSelection(groups: readonly OptionGroup[]): OptionSelection {
  const selection: OptionSelection = {};
  for (const group of groups) {
    const available = group.choices.filter((choice) => choice.available);
    selection[group.id] = group.minSelect === 1 && group.maxSelect === 1 && available.length === 1 ? [available[0].id] : [];
  }
  return selection;
}

/** Toggles a choice, respecting maxSelect (single-choice groups swap). */
export function toggleChoice(group: OptionGroup, selection: OptionSelection, choiceId: string): OptionSelection {
  const picked = selection[group.id] ?? [];
  if (picked.includes(choiceId)) return { ...selection, [group.id]: picked.filter((id) => id !== choiceId) };
  if (group.maxSelect === 1) return { ...selection, [group.id]: [choiceId] };
  if (picked.length >= group.maxSelect) return selection;
  return { ...selection, [group.id]: [...picked, choiceId] };
}

export function buildSelectedOptions(groups: readonly OptionGroup[], selection: OptionSelection): SelectedOption[] {
  return groups.flatMap((group) =>
    (selection[group.id] ?? []).flatMap((choiceId) => {
      const choice = group.choices.find((entry) => entry.id === choiceId);
      return choice
        ? [{ groupId: group.id, groupLabel: group.label, choiceId: choice.id, choiceLabel: choice.label, priceDeltaCents: choice.priceDeltaCents }]
        : [];
    })
  );
}

export function optionsPriceCents(selected: readonly SelectedOption[] = []) {
  return selected.reduce((total, option) => total + option.priceDeltaCents, 0);
}

/** Stable key of a selection: two cart lines merge only if it matches. */
export function optionsKey(selected: readonly SelectedOption[] = []) {
  return selected
    .map((option) => `${option.groupId}:${option.choiceId}`)
    .sort()
    .join('|');
}

/** Allergens added by the chosen options. */
export function selectionAllergens(groups: readonly OptionGroup[], selected: readonly SelectedOption[] = []): Allergen[] {
  const allergens = selected.flatMap((option) => {
    const choice = groups.find((group) => group.id === option.groupId)?.choices.find((entry) => entry.id === option.choiceId);
    return choice ? choiceAllergens(choice) : [];
  });
  return sortAllergens(allergens);
}

/** Every allergen some option could add — shown before the buyer picks. */
export function possibleOptionAllergens(groups: readonly OptionGroup[] = []): Allergen[] {
  return sortAllergens(groups.flatMap((group) => group.choices.flatMap((choice) => choiceAllergens(choice))));
}

/** Human summary of a line's options: "Attiéké, Extra spicy". */
export function describeOptions(selected: readonly SelectedOption[] = []) {
  return selected.map((option) => option.choiceLabel).join(', ');
}

// ── Availability (plat du jour, lunch-only dishes…) ─────────────────────

export interface ListingAvailability {
  /** Days the item is served; empty/absent = every day. */
  days?: Weekday[];
  /** Local time window "HH:mm"; absent = whenever the kitchen is open. */
  from?: string;
  until?: string;
  /**
   * From what time ("HH:mm") the dish can leave the kitchen: the AoSell courier
   * may come for it, or the seller starts delivering. For the AoSell team
   * (admin), not shown to buyers.
   */
  handoverFrom?: string;
}

/** "12", "12h", "12h30", "12.30", "9:5" → "12:00", "12:00", "12:30", "12:30", "09:05"; undefined when not a time. */
export function parseClockTime(input: string): string | undefined {
  const match = input.trim().toLowerCase().match(/^(\d{1,2})(?:\s*[h:.]\s*(\d{1,2})?)?$/);
  if (!match) return undefined;
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  if (hours > 23 || minutes > 59) return undefined;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function isAvailableAt(availability: ListingAvailability | undefined, date: Date = new Date()) {
  if (!availability) return true;
  const day = WEEKDAYS[(date.getDay() + 6) % 7];
  if (availability.days?.length && !availability.days.includes(day)) return false;
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  if (availability.from && time < availability.from) return false;
  if (availability.until && time >= availability.until) return false;
  return true;
}

// ── Ready-made groups for African menus ─────────────────────────────────

type TemplateChoice = { label: Localized; priceDeltaCents?: number; ingredientKeys?: IngredientKey[] };
type OptionTemplate = { label: Localized; minSelect: number; maxSelect: number; choices: TemplateChoice[] };

export type OptionTemplateKey = 'side' | 'spice' | 'size' | 'protein' | 'drink' | 'extras';

export const OPTION_TEMPLATES: Record<OptionTemplateKey, OptionTemplate> = {
  side: {
    label: { en: 'Side', fr: 'Accompagnement', de: 'Beilage' },
    minSelect: 1,
    maxSelect: 1,
    choices: [
      { label: { en: 'White rice', fr: 'Riz blanc', de: 'Weißer Reis' }, ingredientKeys: ['rice'] },
      { label: { en: 'Attiéké', fr: 'Attiéké', de: 'Attiéké' }, ingredientKeys: ['attieke'] },
      { label: { en: 'Alloco (fried plantain)', fr: 'Alloco', de: 'Alloco (frittierte Kochbanane)' }, ingredientKeys: ['plantain'] },
      { label: { en: 'Fufu', fr: 'Foufou', de: 'Fufu' }, ingredientKeys: ['cassava'] },
      { label: { en: 'Fries', fr: 'Frites', de: 'Pommes' }, ingredientKeys: ['potato'] },
    ],
  },
  spice: {
    label: { en: 'Spiciness', fr: 'Piment', de: 'Schärfe' },
    minSelect: 1,
    maxSelect: 1,
    choices: [
      { label: { en: 'Mild', fr: 'Doux', de: 'Mild' } },
      { label: { en: 'Medium', fr: 'Moyen', de: 'Mittel' } },
      { label: { en: 'Hot', fr: 'Piquant', de: 'Scharf' } },
      { label: { en: 'Chili on the side', fr: 'Piment à part', de: 'Chili separat' } },
    ],
  },
  size: {
    label: { en: 'Size', fr: 'Taille', de: 'Größe' },
    minSelect: 1,
    maxSelect: 1,
    choices: [
      { label: { en: 'Regular', fr: 'Normale', de: 'Normal' } },
      { label: { en: 'Large', fr: 'Grande', de: 'Groß' }, priceDeltaCents: 300 },
    ],
  },
  protein: {
    label: { en: 'Protein', fr: 'Viande ou poisson', de: 'Fleisch oder Fisch' },
    minSelect: 1,
    maxSelect: 1,
    choices: [
      { label: { en: 'Chicken', fr: 'Poulet', de: 'Hähnchen' }, ingredientKeys: ['chicken'] },
      { label: { en: 'Beef', fr: 'Bœuf', de: 'Rind' }, ingredientKeys: ['beef'] },
      { label: { en: 'Fish', fr: 'Poisson', de: 'Fisch' }, ingredientKeys: ['thiof'], priceDeltaCents: 200 },
    ],
  },
  drink: {
    label: { en: 'Drink', fr: 'Boisson', de: 'Getränk' },
    minSelect: 0,
    maxSelect: 1,
    choices: [
      { label: { en: 'Bissap', fr: 'Bissap', de: 'Bissap' }, priceDeltaCents: 250, ingredientKeys: ['hibiscus'] },
      { label: { en: 'Ginger juice', fr: 'Jus de gingembre', de: 'Ingwersaft' }, priceDeltaCents: 250, ingredientKeys: ['ginger'] },
      { label: { en: 'Bouye', fr: 'Bouye', de: 'Bouye' }, priceDeltaCents: 300, ingredientKeys: ['baobabFruit', 'milk'] },
    ],
  },
  extras: {
    label: { en: 'Extras', fr: 'Suppléments', de: 'Extras' },
    minSelect: 0,
    maxSelect: 3,
    choices: [
      { label: { en: 'Extra sauce', fr: 'Sauce en plus', de: 'Extra Soße' }, priceDeltaCents: 100 },
      { label: { en: 'Fried plantain', fr: 'Alloco', de: 'Kochbanane' }, priceDeltaCents: 250, ingredientKeys: ['plantain'] },
      { label: { en: 'Boiled egg', fr: 'Œuf dur', de: 'Gekochtes Ei' }, priceDeltaCents: 100, ingredientKeys: ['eggs'] },
    ],
  },
};

export const OPTION_TEMPLATE_KEYS = Object.keys(OPTION_TEMPLATES) as OptionTemplateKey[];

/** Instantiates a template in one language, with fresh ids. */
export function optionGroupFromTemplate(key: OptionTemplateKey, locale: keyof Localized): OptionGroup {
  const template = OPTION_TEMPLATES[key];
  return {
    id: newOptionId('g'),
    label: template.label[locale],
    minSelect: template.minSelect,
    maxSelect: template.maxSelect,
    choices: template.choices.map((choice) => ({
      id: newOptionId('c'),
      label: choice.label[locale],
      priceDeltaCents: choice.priceDeltaCents ?? 0,
      ingredientKeys: choice.ingredientKeys,
      allergens: deriveFromIngredients(choice.ingredientKeys ?? []).allergens,
      available: true,
    })),
  };
}

/** "2× Thiéboudienne (Attiéké, Hot)" — one order/cart line as text, everywhere. */
export function orderLineLabel(item: { quantity: number; titleSnapshot: string; selectedOptions?: readonly SelectedOption[] }) {
  const options = describeOptions(item.selectedOptions);
  return `${item.quantity}× ${item.titleSnapshot}${options ? ` (${options})` : ''}`;
}
