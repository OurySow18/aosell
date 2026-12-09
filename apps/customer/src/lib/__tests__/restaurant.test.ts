import {
  buildSelectedOptions,
  checkCompliance,
  defaultSelection,
  groupIntoSections,
  isAvailableAt,
  optionGroupFromTemplate,
  optionsKey,
  optionsPriceCents,
  possibleOptionAllergens,
  complianceContextFor,
  requiredComplianceFor,
  selectionAllergens,
  toggleChoice,
  validateOptionGroups,
  validateSelection,
  type OptionGroup,
} from '@aosell/core/culinary';
import { emptyBusinessInfo, impressumLines, isValidVatId, validateBusinessInfo } from '@aosell/core/business';
import { addOrIncrementItem, cartLineKey } from '@/lib/cart';
import { demoListings } from '@/services/mock-data';


const side: OptionGroup = {
  id: 'side',
  label: 'Accompagnement',
  minSelect: 1,
  maxSelect: 1,
  choices: [
    { id: 'rice', label: 'Riz', priceDeltaCents: 0, allergens: [], available: true },
    { id: 'attieke', label: 'Attiéké', priceDeltaCents: 50, allergens: [], available: true },
    { id: 'fonio', label: 'Fonio', priceDeltaCents: 0, allergens: [], available: false },
  ],
};
const extras: OptionGroup = {
  id: 'extras',
  label: 'Suppléments',
  minSelect: 0,
  maxSelect: 2,
  choices: [
    { id: 'peanut', label: 'Sauce arachide', priceDeltaCents: 150, ingredientKeys: ['peanutPaste'], allergens: [], available: true },
    { id: 'egg', label: 'Œuf', priceDeltaCents: 100, allergens: ['eggs'], available: true },
    { id: 'plantain', label: 'Alloco', priceDeltaCents: 200, allergens: [], available: true },
  ],
};

describe('menu options', () => {
  it('requires the mandatory side and refuses unavailable choices', () => {
    expect(validateSelection([side], { side: [] })).toContainEqual({ groupId: 'side', code: 'tooFew' });
    expect(validateSelection([side], { side: ['fonio'] })).toContainEqual({ groupId: 'side', code: 'unavailable' });
    expect(validateSelection([side, extras], { side: ['rice'], extras: [] })).toEqual([]);
  });

  it('swaps single choices and caps multi choices at maxSelect', () => {
    let selection = toggleChoice(side, { side: ['rice'] }, 'attieke');
    expect(selection.side).toEqual(['attieke']);
    selection = toggleChoice(extras, { extras: ['peanut', 'egg'] }, 'plantain');
    expect(selection.extras).toEqual(['peanut', 'egg']);
  });

  it('prices the options and derives their allergens', () => {
    const selected = buildSelectedOptions([side, extras], { side: ['attieke'], extras: ['peanut', 'egg'] });
    expect(optionsPriceCents(selected)).toBe(300);
    expect(selectionAllergens([side, extras], selected)).toEqual(expect.arrayContaining(['peanuts', 'eggs']));
    expect(possibleOptionAllergens([side, extras])).toEqual(expect.arrayContaining(['peanuts', 'eggs']));
  });

  it('builds the same key whatever the pick order', () => {
    const a = buildSelectedOptions([extras], { extras: ['peanut', 'egg'] });
    const b = buildSelectedOptions([extras], { extras: ['egg', 'peanut'] });
    expect(optionsKey(a)).toBe(optionsKey(b));
  });

  it('catches broken option setups', () => {
    const broken: OptionGroup = { ...side, label: ' ', minSelect: 2, maxSelect: 1 };
    const codes = validateOptionGroups([broken]).map((issue) => issue.code);
    expect(codes).toEqual(expect.arrayContaining(['emptyGroupLabel', 'minAboveMax']));
    expect(validateOptionGroups([side, extras])).toEqual([]);
  });

  it('instantiates templates with allergens and preselects nothing ambiguous', () => {
    const drink = optionGroupFromTemplate('drink', 'fr');
    expect(drink.label).toBe('Boisson');
    expect(drink.choices.find((choice) => choice.label === 'Bouye')?.allergens).toContain('milk');
    expect(defaultSelection([side]).side).toEqual([]);
  });
});

describe('cart lines with options', () => {
  const listing = { ...demoListings[0], options: [side] };

  it('keeps different options on separate lines and merges identical ones', () => {
    const rice = buildSelectedOptions([side], { side: ['rice'] });
    const attieke = buildSelectedOptions([side], { side: ['attieke'] });
    let items = addOrIncrementItem([], listing, rice);
    items = addOrIncrementItem(items, listing, attieke);
    items = addOrIncrementItem(items, listing, rice);
    expect(items).toHaveLength(2);
    expect(items.find((item) => cartLineKey(item) === cartLineKey(items[0]))?.quantity).toBe(2);
    expect(items[1].unitPriceSnapshot.amountCents).toBe(listing.price.amountCents + 50);
  });
});

describe('availability', () => {
  it('serves a Friday dish only on Fridays, within its hours', () => {
    const friday = { days: ['fri' as const], from: '11:00', until: '15:00' };
    expect(isAvailableAt(friday, new Date(2026, 11, 11, 12, 0))).toBe(true); // Fri 11 Dec 2026
    expect(isAvailableAt(friday, new Date(2026, 11, 11, 16, 0))).toBe(false);
    expect(isAvailableAt(friday, new Date(2026, 11, 10, 12, 0))).toBe(false);
    expect(isAvailableAt(undefined)).toBe(true);
  });
});

describe('menu sections', () => {
  it('follows the restaurant order, then the default order', () => {
    const items = [{ categories: ['desserts'] }, { categories: ['mains'] }, { categories: ['drinks'] }, { categories: [] }];
    const sections = groupIntoSections(items, ['drinks'], ['starters', 'mains', 'desserts', 'drinks']).map((section) => section.key);
    expect(sections).toEqual(['drinks', 'mains', 'desserts', 'other']);
  });
});

describe('business info (Impressum)', () => {
  const complete = emptyBusinessInfo({
    legalForm: 'ug',
    legalName: 'Teranga Küche UG (haftungsbeschränkt)',
    representatives: ['Awa Diop'],
    address: { street: 'Ostertorsteinweg 12', postalCode: '28203', city: 'Bremen', countryCode: 'DE' },
    email: 'kontakt@teranga.de',
    registerCourt: 'Amtsgericht Bremen',
    registerType: 'HRB',
    registerNumber: '35123',
    vatId: 'DE 123 456 789',
  });

  it('accepts a complete UG and lists the Impressum lines', () => {
    expect(validateBusinessInfo(complete)).toEqual([]);
    const text = impressumLines(complete, 'de').map((line) => `${line.label ?? ''} ${line.value}`).join('\n');
    expect(text).toContain('Vertreten durch Awa Diop');
    expect(text).toContain('HRB 35123');
    expect(text).toContain('DE123456789');
  });

  it('requires the register for a UG, a real street and VAT or § 19', () => {
    const issues = validateBusinessInfo({
      ...complete,
      registerNumber: '',
      address: { ...complete.address, street: 'Postfach 1234' },
      vatId: undefined,
      smallBusiness: false,
    });
    expect(issues).toEqual(expect.arrayContaining(['registerMissing', 'poBoxNotAllowed', 'vatOrSmallBusiness']));
  });

  it('checks VAT ID shapes', () => {
    expect(isValidVatId('DE123456789')).toBe(true);
    expect(isValidVatId('DE12345678')).toBe(false);
    expect(isValidVatId('FRXX123456789')).toBe(true);
  });
});

describe('documents by business type', () => {
  it('derives the context from the seller profile', () => {
    const gmbh = complianceContextFor({ type: 'restaurant', business: emptyBusinessInfo({ legalForm: 'gmbh' }), restaurant: { servesAlcohol: true } });
    expect(gmbh).toEqual({ kitchenType: 'professional', sellerType: 'restaurant', isRegistered: true, servesAlcohol: true });
    expect(requiredComplianceFor(gmbh)).toEqual(expect.arrayContaining(['commercialRegisterExtract', 'restaurantLicense']));

    const homeCook = complianceContextFor({ type: 'individual' });
    expect(homeCook).toMatchObject({ kitchenType: 'home', isRegistered: false, servesAlcohol: false });

    const soleTraderShop = complianceContextFor({ type: 'shop', business: emptyBusinessInfo({ legalForm: 'soleTrader' }) });
    expect(requiredComplianceFor(soleTraderShop)).toEqual(['tradeRegistration', 'foodBusinessRegistration']);
  });

  it('adds the register extract and the alcohol licence for a registered restaurant serving alcohol', () => {
    const required = requiredComplianceFor({ kitchenType: 'professional', sellerType: 'restaurant', isRegistered: true, servesAlcohol: true });
    expect(required).toEqual(expect.arrayContaining(['haccpConcept', 'commercialRegisterExtract', 'restaurantLicense']));
  });

  it('asks shops for trade and food business registration only', () => {
    expect(checkCompliance({ kitchenType: 'home', sellerType: 'shop', documents: [] }).map((check) => check.type)).toEqual([
      'tradeRegistration',
      'foodBusinessRegistration',
    ]);
  });
});
