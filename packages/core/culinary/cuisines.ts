import type { CulinaryLocale, Localized } from './labels';

export type AfricanRegion = 'west' | 'central' | 'east' | 'north' | 'southern' | 'indianOcean' | 'diaspora';

export const REGION_LABELS: Record<AfricanRegion, Localized> = {
  west: { en: 'West Africa', fr: 'Afrique de l’Ouest', de: 'Westafrika' },
  central: { en: 'Central Africa', fr: 'Afrique centrale', de: 'Zentralafrika' },
  east: { en: 'East Africa & Horn', fr: 'Afrique de l’Est et Corne', de: 'Ostafrika & Horn' },
  north: { en: 'North Africa', fr: 'Afrique du Nord', de: 'Nordafrika' },
  southern: { en: 'Southern Africa', fr: 'Afrique australe', de: 'Südliches Afrika' },
  indianOcean: { en: 'Indian Ocean islands', fr: 'Îles de l’océan Indien', de: 'Inseln im Indischen Ozean' },
  diaspora: { en: 'Diaspora & fusion', fr: 'Diaspora et fusion', de: 'Diaspora & Fusion' },
};

/**
 * Cuisines by country of origin. The first ten keys predate this module and
 * are stored in Firestore — never rename them. `congolese` covers both Congos.
 */
export type Cuisine =
  // West
  | 'senegalese'
  | 'guinean'
  | 'ivorian'
  | 'malian'
  | 'nigerian'
  | 'ghanaian'
  | 'beninese'
  | 'togolese'
  | 'gambian'
  | 'bissauGuinean'
  | 'sierraLeonean'
  | 'liberian'
  | 'burkinabe'
  | 'nigerien'
  | 'mauritanian'
  | 'capeVerdean'
  // Central
  | 'cameroonian'
  | 'congolese'
  | 'gabonese'
  | 'centralAfrican'
  | 'chadian'
  | 'equatorialGuinean'
  | 'angolan'
  // East & Horn
  | 'ethiopian'
  | 'eritrean'
  | 'somali'
  | 'sudanese'
  | 'kenyan'
  | 'tanzanian'
  | 'ugandan'
  | 'rwandan'
  | 'burundian'
  // North
  | 'moroccan'
  | 'algerian'
  | 'tunisian'
  | 'libyan'
  | 'egyptian'
  // Southern
  | 'southAfrican'
  | 'zimbabwean'
  | 'zambian'
  | 'mozambican'
  // Indian Ocean
  | 'malagasy'
  | 'mauritian'
  | 'comorian'
  // Diaspora
  | 'afroFusion';

type CuisineInfo = {
  region: AfricanRegion;
  /** ISO 3166-1 alpha-2, for flags; absent for multi-country entries. */
  countryCode?: string;
  label: Localized;
};

export const CUISINE_INFO: Record<Cuisine, CuisineInfo> = {
  senegalese: { region: 'west', countryCode: 'SN', label: { en: 'Senegalese', fr: 'Sénégalaise', de: 'Senegalesisch' } },
  guinean: { region: 'west', countryCode: 'GN', label: { en: 'Guinean', fr: 'Guinéenne', de: 'Guineisch' } },
  ivorian: { region: 'west', countryCode: 'CI', label: { en: 'Ivorian', fr: 'Ivoirienne', de: 'Ivorisch' } },
  malian: { region: 'west', countryCode: 'ML', label: { en: 'Malian', fr: 'Malienne', de: 'Malisch' } },
  nigerian: { region: 'west', countryCode: 'NG', label: { en: 'Nigerian', fr: 'Nigériane', de: 'Nigerianisch' } },
  ghanaian: { region: 'west', countryCode: 'GH', label: { en: 'Ghanaian', fr: 'Ghanéenne', de: 'Ghanaisch' } },
  beninese: { region: 'west', countryCode: 'BJ', label: { en: 'Beninese', fr: 'Béninoise', de: 'Beninisch' } },
  togolese: { region: 'west', countryCode: 'TG', label: { en: 'Togolese', fr: 'Togolaise', de: 'Togoisch' } },
  gambian: { region: 'west', countryCode: 'GM', label: { en: 'Gambian', fr: 'Gambienne', de: 'Gambisch' } },
  bissauGuinean: { region: 'west', countryCode: 'GW', label: { en: 'Bissau-Guinean', fr: 'Bissau-guinéenne', de: 'Guinea-bissauisch' } },
  sierraLeonean: { region: 'west', countryCode: 'SL', label: { en: 'Sierra Leonean', fr: 'Sierra-léonaise', de: 'Sierra-leonisch' } },
  liberian: { region: 'west', countryCode: 'LR', label: { en: 'Liberian', fr: 'Libérienne', de: 'Liberianisch' } },
  burkinabe: { region: 'west', countryCode: 'BF', label: { en: 'Burkinabè', fr: 'Burkinabè', de: 'Burkinisch' } },
  nigerien: { region: 'west', countryCode: 'NE', label: { en: 'Nigerien', fr: 'Nigérienne', de: 'Nigrisch' } },
  mauritanian: { region: 'west', countryCode: 'MR', label: { en: 'Mauritanian', fr: 'Mauritanienne', de: 'Mauretanisch' } },
  capeVerdean: { region: 'west', countryCode: 'CV', label: { en: 'Cape Verdean', fr: 'Cap-verdienne', de: 'Kapverdisch' } },
  cameroonian: { region: 'central', countryCode: 'CM', label: { en: 'Cameroonian', fr: 'Camerounaise', de: 'Kamerunisch' } },
  congolese: { region: 'central', label: { en: 'Congolese', fr: 'Congolaise', de: 'Kongolesisch' } },
  gabonese: { region: 'central', countryCode: 'GA', label: { en: 'Gabonese', fr: 'Gabonaise', de: 'Gabunisch' } },
  centralAfrican: { region: 'central', countryCode: 'CF', label: { en: 'Central African', fr: 'Centrafricaine', de: 'Zentralafrikanisch' } },
  chadian: { region: 'central', countryCode: 'TD', label: { en: 'Chadian', fr: 'Tchadienne', de: 'Tschadisch' } },
  equatorialGuinean: { region: 'central', countryCode: 'GQ', label: { en: 'Equatoguinean', fr: 'Équato-guinéenne', de: 'Äquatorialguineisch' } },
  angolan: { region: 'central', countryCode: 'AO', label: { en: 'Angolan', fr: 'Angolaise', de: 'Angolanisch' } },
  ethiopian: { region: 'east', countryCode: 'ET', label: { en: 'Ethiopian', fr: 'Éthiopienne', de: 'Äthiopisch' } },
  eritrean: { region: 'east', countryCode: 'ER', label: { en: 'Eritrean', fr: 'Érythréenne', de: 'Eritreisch' } },
  somali: { region: 'east', countryCode: 'SO', label: { en: 'Somali', fr: 'Somalienne', de: 'Somalisch' } },
  sudanese: { region: 'east', countryCode: 'SD', label: { en: 'Sudanese', fr: 'Soudanaise', de: 'Sudanesisch' } },
  kenyan: { region: 'east', countryCode: 'KE', label: { en: 'Kenyan', fr: 'Kényane', de: 'Kenianisch' } },
  tanzanian: { region: 'east', countryCode: 'TZ', label: { en: 'Tanzanian', fr: 'Tanzanienne', de: 'Tansanisch' } },
  ugandan: { region: 'east', countryCode: 'UG', label: { en: 'Ugandan', fr: 'Ougandaise', de: 'Ugandisch' } },
  rwandan: { region: 'east', countryCode: 'RW', label: { en: 'Rwandan', fr: 'Rwandaise', de: 'Ruandisch' } },
  burundian: { region: 'east', countryCode: 'BI', label: { en: 'Burundian', fr: 'Burundaise', de: 'Burundisch' } },
  moroccan: { region: 'north', countryCode: 'MA', label: { en: 'Moroccan', fr: 'Marocaine', de: 'Marokkanisch' } },
  algerian: { region: 'north', countryCode: 'DZ', label: { en: 'Algerian', fr: 'Algérienne', de: 'Algerisch' } },
  tunisian: { region: 'north', countryCode: 'TN', label: { en: 'Tunisian', fr: 'Tunisienne', de: 'Tunesisch' } },
  libyan: { region: 'north', countryCode: 'LY', label: { en: 'Libyan', fr: 'Libyenne', de: 'Libysch' } },
  egyptian: { region: 'north', countryCode: 'EG', label: { en: 'Egyptian', fr: 'Égyptienne', de: 'Ägyptisch' } },
  southAfrican: { region: 'southern', countryCode: 'ZA', label: { en: 'South African', fr: 'Sud-africaine', de: 'Südafrikanisch' } },
  zimbabwean: { region: 'southern', countryCode: 'ZW', label: { en: 'Zimbabwean', fr: 'Zimbabwéenne', de: 'Simbabwisch' } },
  zambian: { region: 'southern', countryCode: 'ZM', label: { en: 'Zambian', fr: 'Zambienne', de: 'Sambisch' } },
  mozambican: { region: 'southern', countryCode: 'MZ', label: { en: 'Mozambican', fr: 'Mozambicaine', de: 'Mosambikanisch' } },
  malagasy: { region: 'indianOcean', countryCode: 'MG', label: { en: 'Malagasy', fr: 'Malgache', de: 'Madagassisch' } },
  mauritian: { region: 'indianOcean', countryCode: 'MU', label: { en: 'Mauritian', fr: 'Mauricienne', de: 'Mauritisch' } },
  comorian: { region: 'indianOcean', countryCode: 'KM', label: { en: 'Comorian', fr: 'Comorienne', de: 'Komorisch' } },
  afroFusion: { region: 'diaspora', label: { en: 'Afro fusion', fr: 'Afro-fusion', de: 'Afro-Fusion' } },
};

export const CUISINES = Object.keys(CUISINE_INFO) as Cuisine[];

export function cuisinesByRegion(region: AfricanRegion): Cuisine[] {
  return CUISINES.filter((cuisine) => CUISINE_INFO[cuisine].region === region);
}

export function isCuisine(value: string): value is Cuisine {
  return value in CUISINE_INFO;
}

/** Flat `cuisine -> label` map for one locale, to spread into app translations. */
export function cuisineLabels(locale: CulinaryLocale): Record<Cuisine, string> {
  return Object.fromEntries(
    CUISINES.map((cuisine) => [cuisine, CUISINE_INFO[cuisine].label[locale]]),
  ) as Record<Cuisine, string>;
}
