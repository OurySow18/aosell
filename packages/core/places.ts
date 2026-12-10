// Where sellers can open a shop. Decided 2026-12-10: Germany only, and the
// German cities of more than 100 000 inhabitants (Großstädte), picked from a
// list so the same city is never written two ways ("Munich" / "München").
// A missing city is one line below. Buyers' delivery addresses stay free text:
// a customer may live in a small town next to a big one.

export const SUPPORTED_COUNTRY_CODE = 'DE';

/** Official German names; this exact spelling is what gets stored. */
export const GERMAN_CITIES = [
  'Aachen',
  'Augsburg',
  'Bergisch Gladbach',
  'Berlin',
  'Bielefeld',
  'Bochum',
  'Bonn',
  'Bottrop',
  'Braunschweig',
  'Bremen',
  'Bremerhaven',
  'Chemnitz',
  'Cottbus',
  'Darmstadt',
  'Dortmund',
  'Dresden',
  'Duisburg',
  'Düsseldorf',
  'Erfurt',
  'Erlangen',
  'Essen',
  'Frankfurt am Main',
  'Freiburg im Breisgau',
  'Fürth',
  'Gelsenkirchen',
  'Göttingen',
  'Gütersloh',
  'Hagen',
  'Halle (Saale)',
  'Hamburg',
  'Hamm',
  'Hanau',
  'Hannover',
  'Heidelberg',
  'Heilbronn',
  'Herne',
  'Hildesheim',
  'Ingolstadt',
  'Jena',
  'Kaiserslautern',
  'Karlsruhe',
  'Kassel',
  'Kiel',
  'Koblenz',
  'Köln',
  'Krefeld',
  'Leipzig',
  'Leverkusen',
  'Ludwigshafen am Rhein',
  'Lübeck',
  'Magdeburg',
  'Mainz',
  'Mannheim',
  'Moers',
  'Mönchengladbach',
  'Mülheim an der Ruhr',
  'München',
  'Münster',
  'Neuss',
  'Nürnberg',
  'Oberhausen',
  'Offenbach am Main',
  'Oldenburg',
  'Osnabrück',
  'Paderborn',
  'Pforzheim',
  'Potsdam',
  'Recklinghausen',
  'Regensburg',
  'Remscheid',
  'Reutlingen',
  'Rostock',
  'Saarbrücken',
  'Salzgitter',
  'Siegen',
  'Solingen',
  'Stuttgart',
  'Trier',
  'Ulm',
  'Wiesbaden',
  'Wolfsburg',
  'Wuppertal',
  'Würzburg',
] as const;

export type GermanCity = (typeof GERMAN_CITIES)[number];

/** Names people type in English or French, or without the official suffix. */
const ALIASES: Record<string, GermanCity> = {
  munich: 'München',
  munique: 'München',
  cologne: 'Köln',
  nuremberg: 'Nürnberg',
  hanover: 'Hannover',
  hanovre: 'Hannover',
  breme: 'Bremen',
  frankfurt: 'Frankfurt am Main',
  francfort: 'Frankfurt am Main',
  freiburg: 'Freiburg im Breisgau',
  fribourg: 'Freiburg im Breisgau',
  halle: 'Halle (Saale)',
  ludwigshafen: 'Ludwigshafen am Rhein',
  mulheim: 'Mülheim an der Ruhr',
  muelheim: 'Mülheim an der Ruhr',
  offenbach: 'Offenbach am Main',
  brunswick: 'Braunschweig',
  aixlachapelle: 'Aachen',
  mayence: 'Mainz',
  treves: 'Trier',
  coblence: 'Koblenz',
  sarrebruck: 'Saarbrücken',
  ratisbonne: 'Regensburg',
  wurtzbourg: 'Würzburg',
  dresde: 'Dresden',
  lubeck: 'Lübeck',
  dusseldorf: 'Düsseldorf',
};

/** Two spellings per name: umlauts written out ("muenchen") and dropped ("munchen"). */
function keys(value: string): string[] {
  const lower = value.trim().toLowerCase().replace(/ß/g, 'ss');
  const squash = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  const expanded = squash(lower.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'));
  const dropped = squash(lower);
  return expanded === dropped ? [dropped] : [expanded, dropped];
}

const INDEX = GERMAN_CITIES.map((city) => ({ city, keys: keys(city) }));

/** The official name of a city typed any way ("munich", "Muenchen", "MÜNCHEN"), or null. */
export function findGermanCity(value: string): GermanCity | null {
  const wanted = keys(value);
  if (!wanted[0]) return null;
  for (const key of wanted) {
    if (ALIASES[key]) return ALIASES[key];
  }
  return INDEX.find((entry) => entry.keys.some((key) => wanted.includes(key)))?.city ?? null;
}

export function isGermanCity(value: string): value is GermanCity {
  return (GERMAN_CITIES as readonly string[]).includes(value);
}

/** Cities matching what is typed so far: names starting with it first, then containing it. */
export function searchGermanCities(query: string, limit = 8): GermanCity[] {
  const wanted = keys(query);
  if (!wanted[0]) return [];
  const starts: GermanCity[] = [];
  const contains: GermanCity[] = [];
  for (const entry of INDEX) {
    if (entry.keys.some((key) => wanted.some((w) => key.startsWith(w)))) starts.push(entry.city);
    else if (entry.keys.some((key) => wanted.some((w) => key.includes(w)))) contains.push(entry.city);
  }
  const alias = findGermanCity(query);
  const result = [...starts, ...contains];
  if (alias && !result.includes(alias)) result.unshift(alias);
  return result.slice(0, limit);
}
