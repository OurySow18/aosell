import type { Cuisine } from './cuisines';
import type { SpiceLevel } from './diets';
import type { Course, DerivedFoodFacts, FoodDetails } from './food';
import { deriveFromIngredients, emptyFoodDetails } from './food';
import type { IngredientKey } from './ingredients';
import type { Localized } from './labels';

/**
 * Reference catalog of African dishes. A cook starts from one of these and
 * adjusts: the typical ingredients pre-fill the listing, and allergens are
 * always *derived* from them (never typed by hand here) so the catalog can't
 * contradict itself. Recipes vary by family — the cook confirms.
 */
export type ReferenceDish = {
  name: Localized;
  /** Other names buyers search for. */
  aliases?: readonly string[];
  cuisines: readonly Cuisine[];
  course: Course;
  ingredients: readonly IngredientKey[];
  /** Frequent variations the cook can tick. */
  optionalIngredients?: readonly IngredientKey[];
  spiceLevel: SpiceLevel;
};

const L = (en: string, fr: string, de: string): Localized => ({ en, fr, de });
const same = (name: string): Localized => ({ en: name, fr: name, de: name });

export const AFRICAN_DISHES = {
  // ── Senegal, Gambia, Guinea, Mali ─────────────────────────────────────
  thieboudienne: {
    name: same('Thiéboudienne'),
    aliases: ['ceebu jën', 'thieb', 'benachin'],
    cuisines: ['senegalese', 'gambian'],
    course: 'main',
    ingredients: ['brokenRice', 'thiof', 'tomatoPaste', 'onion', 'cassava', 'carrot', 'cabbage', 'eggplant', 'parsley', 'garlic', 'scotchBonnet', 'guedj', 'vegetableOil', 'tamarind'],
    optionalIngredients: ['yete', 'bouillonCube', 'africanEggplant', 'okra'],
    spiceLevel: 2,
  },
  thiebouYapp: {
    name: L('Thiébou yapp (meat rice)', 'Thiébou yapp', 'Thiébou Yapp (Reis mit Fleisch)'),
    cuisines: ['senegalese'],
    course: 'main',
    ingredients: ['brokenRice', 'lamb', 'onion', 'garlic', 'blackPepper', 'mustard', 'vegetableOil', 'lime'],
    optionalIngredients: ['bouillonCube', 'beef'],
    spiceLevel: 1,
  },
  yassaChicken: {
    name: L('Chicken yassa', 'Poulet yassa', 'Yassa-Hähnchen'),
    cuisines: ['senegalese', 'gambian'],
    course: 'main',
    ingredients: ['chicken', 'onion', 'lime', 'mustard', 'garlic', 'scotchBonnet', 'vegetableOil', 'rice'],
    optionalIngredients: ['olives', 'bouillonCube', 'vinegar'],
    spiceLevel: 2,
  },
  yassaFish: {
    name: L('Fish yassa', 'Yassa poisson', 'Yassa mit Fisch'),
    cuisines: ['senegalese'],
    course: 'main',
    ingredients: ['fish', 'onion', 'lime', 'mustard', 'garlic', 'scotchBonnet', 'vegetableOil', 'rice'],
    optionalIngredients: ['olives', 'bouillonCube'],
    spiceLevel: 2,
  },
  mafe: {
    name: L('Mafé (peanut stew)', 'Mafé', 'Mafé (Erdnusseintopf)'),
    aliases: ['maafe', 'tigadèguèna', 'domoda', 'sauce arachide'],
    cuisines: ['senegalese', 'malian', 'guinean', 'gambian', 'ivorian'],
    course: 'main',
    ingredients: ['beef', 'peanutPaste', 'tomatoPaste', 'onion', 'garlic', 'sweetPotato', 'carrot', 'cabbage', 'scotchBonnet', 'vegetableOil', 'rice'],
    optionalIngredients: ['chicken', 'lamb', 'bouillonCube', 'cassava'],
    spiceLevel: 2,
  },
  soupeKandja: {
    name: L('Soupe kandja (okra sauce)', 'Soupe kandja', 'Soupe Kandja (Okrasauce)'),
    cuisines: ['senegalese'],
    course: 'sauce',
    ingredients: ['okra', 'palmOil', 'smokedFish', 'beef', 'onion', 'scotchBonnet', 'guedj', 'rice'],
    optionalIngredients: ['crab', 'shrimp', 'yete', 'bouillonCube'],
    spiceLevel: 3,
  },
  thiere: {
    name: L('Thiéré (millet couscous)', 'Thiéré / couscous de mil', 'Thiéré (Hirsecouscous)'),
    cuisines: ['senegalese', 'malian'],
    course: 'main',
    ingredients: ['millet', 'baobabLeaves', 'lamb', 'onion', 'blackEyedPeas', 'tomatoPaste', 'blackPepper'],
    optionalIngredients: ['chicken', 'bouillonCube'],
    spiceLevel: 1,
  },
  thiakry: {
    name: L('Thiakry (millet & curdled milk)', 'Thiakry / dégué', 'Thiakry (Hirse mit Sauermilch)'),
    aliases: ['dégué', 'dèguè', 'chakery'],
    cuisines: ['senegalese', 'malian', 'burkinabe', 'ivorian'],
    course: 'dessert',
    ingredients: ['millet', 'curdledMilk', 'sugar', 'vanilla', 'nutmeg'],
    optionalIngredients: ['raisins', 'condensedMilk', 'yogurt'],
    spiceLevel: 0,
  },
  ngalakh: {
    name: same('Ngalakh'),
    cuisines: ['senegalese'],
    course: 'dessert',
    ingredients: ['millet', 'peanutPaste', 'baobabFruit', 'sugar', 'vanilla', 'nutmeg'],
    optionalIngredients: ['raisins'],
    spiceLevel: 0,
  },
  pastels: {
    name: L('Fish pastels', 'Pastels au poisson', 'Fisch-Pastels'),
    aliases: ['fataya'],
    cuisines: ['senegalese', 'gambian'],
    course: 'streetFood',
    ingredients: ['wheatFlour', 'fish', 'onion', 'parsley', 'scotchBonnet', 'vegetableOil'],
    optionalIngredients: ['tuna', 'beef', 'eggs', 'tomato'],
    spiceLevel: 2,
  },
  accara: {
    name: L('Akara (bean fritters)', 'Accras de niébé', 'Akara (Bohnenkrapfen)'),
    aliases: ['akara', 'kosai', 'koose'],
    cuisines: ['senegalese', 'nigerian', 'ghanaian', 'beninese', 'togolese'],
    course: 'streetFood',
    ingredients: ['blackEyedPeas', 'onion', 'scotchBonnet', 'vegetableOil'],
    optionalIngredients: ['groundCrayfish'],
    spiceLevel: 2,
  },
  dibi: {
    name: L('Dibi (grilled lamb)', 'Dibi (agneau grillé)', 'Dibi (gegrilltes Lamm)'),
    cuisines: ['senegalese'],
    course: 'main',
    ingredients: ['lamb', 'onion', 'mustard', 'blackPepper', 'lime'],
    optionalIngredients: ['bread'],
    spiceLevel: 1,
  },
  sauceFeuilleManioc: {
    name: L('Cassava leaf sauce', 'Sauce feuille de manioc', 'Maniokblattsauce'),
    aliases: ['plasas', 'saka saka'],
    cuisines: ['guinean', 'sierraLeonean', 'liberian'],
    course: 'sauce',
    ingredients: ['cassavaLeaves', 'palmOil', 'peanutPaste', 'smokedFish', 'beef', 'onion', 'scotchBonnet', 'rice'],
    optionalIngredients: ['bouillonCube', 'chicken'],
    spiceLevel: 3,
  },
  fonioDish: {
    name: L('Fonio with sauce', 'Fonio en sauce', 'Fonio mit Sauce'),
    cuisines: ['guinean', 'malian', 'burkinabe'],
    course: 'main',
    ingredients: ['fonio', 'tomato', 'onion', 'chicken', 'vegetableOil'],
    optionalIngredients: ['peanutPaste', 'bouillonCube'],
    spiceLevel: 1,
  },
  rizGras: {
    name: L('Riz gras', 'Riz gras', 'Riz Gras (Fettreis)'),
    cuisines: ['malian', 'burkinabe', 'guinean'],
    course: 'main',
    ingredients: ['rice', 'beef', 'tomatoPaste', 'onion', 'carrot', 'cabbage', 'vegetableOil', 'garlic'],
    optionalIngredients: ['bouillonCube', 'chicken'],
    spiceLevel: 1,
  },
  toSauceGombo: {
    name: L('Tô with okra sauce', 'Tô sauce gombo', 'Tô mit Okrasauce'),
    cuisines: ['malian', 'burkinabe', 'nigerien'],
    course: 'main',
    ingredients: ['millet', 'okra', 'driedFish', 'locustBean', 'onion', 'scotchBonnet'],
    optionalIngredients: ['sorghum', 'maizeFlour', 'beef', 'baobabLeaves'],
    spiceLevel: 2,
  },
  // ── Côte d’Ivoire ─────────────────────────────────────────────────────
  attiekePoisson: {
    name: L('Attiéké with grilled fish', 'Attiéké poisson braisé', 'Attiéké mit gegrilltem Fisch'),
    cuisines: ['ivorian'],
    course: 'main',
    ingredients: ['attieke', 'tilapia', 'onion', 'tomato', 'scotchBonnet', 'vegetableOil'],
    optionalIngredients: ['mackerel', 'plantain', 'bouillonCube', 'mustard'],
    spiceLevel: 2,
  },
  alloco: {
    name: L('Alloco (fried plantain)', 'Alloco', 'Alloco (frittierte Kochbanane)'),
    aliases: ['dodo', 'kelewele'],
    cuisines: ['ivorian', 'nigerian', 'cameroonian'],
    course: 'side',
    ingredients: ['plantain', 'vegetableOil'],
    optionalIngredients: ['onion', 'scotchBonnet', 'eggs'],
    spiceLevel: 0,
  },
  sauceGraine: {
    name: L('Palm nut sauce', 'Sauce graine', 'Palmnusssauce'),
    aliases: ['banga soup', 'palm butter soup', 'abenkwan'],
    cuisines: ['ivorian', 'ghanaian', 'nigerian', 'liberian'],
    course: 'sauce',
    ingredients: ['palmNuts', 'smokedFish', 'beef', 'onion', 'tomato', 'scotchBonnet', 'africanEggplant'],
    optionalIngredients: ['chicken', 'crab', 'snail', 'bouillonCube'],
    spiceLevel: 3,
  },
  kedjenou: {
    name: L('Kedjenou (slow-cooked chicken)', 'Kédjénou de poulet', 'Kedjenou (geschmortes Huhn)'),
    cuisines: ['ivorian'],
    course: 'main',
    ingredients: ['chicken', 'onion', 'tomato', 'eggplant', 'ginger', 'garlic', 'scotchBonnet', 'thyme', 'bayLeaf'],
    optionalIngredients: ['guineaFowl', 'attieke', 'rice'],
    spiceLevel: 2,
  },
  foutou: {
    name: L('Foutou (pounded plantain/yam)', 'Foutou banane / igname', 'Foutou (gestampfte Kochbanane/Yams)'),
    cuisines: ['ivorian'],
    course: 'side',
    ingredients: ['plantain', 'cassava'],
    optionalIngredients: ['yam'],
    spiceLevel: 0,
  },
  // ── Nigeria, Ghana, Benin, Togo ───────────────────────────────────────
  jollofRice: {
    name: L('Jollof rice', 'Riz jollof', 'Jollof-Reis'),
    cuisines: ['nigerian', 'ghanaian', 'senegalese', 'gambian', 'sierraLeonean', 'liberian'],
    course: 'main',
    ingredients: ['rice', 'tomato', 'tomatoPaste', 'sweetPepper', 'scotchBonnet', 'onion', 'vegetableOil', 'thyme', 'curry', 'bayLeaf'],
    optionalIngredients: ['chicken', 'beef', 'groundCrayfish', 'bouillonCube', 'eggs', 'greenBeans', 'carrot'],
    spiceLevel: 2,
  },
  egusiSoup: {
    name: L('Egusi soup', 'Soupe egusi', 'Egusi-Suppe'),
    cuisines: ['nigerian', 'ghanaian', 'cameroonian'],
    course: 'sauce',
    ingredients: ['egusi', 'palmOil', 'greens', 'beef', 'stockfish', 'groundCrayfish', 'onion', 'scotchBonnet', 'locustBean'],
    optionalIngredients: ['goat', 'offal', 'cowSkin', 'smokedFish', 'periwinkles', 'bouillonCube'],
    spiceLevel: 3,
  },
  efoRiro: {
    name: same('Efo riro'),
    cuisines: ['nigerian'],
    course: 'sauce',
    ingredients: ['greens', 'palmOil', 'sweetPepper', 'scotchBonnet', 'onion', 'locustBean', 'groundCrayfish', 'beef', 'stockfish'],
    optionalIngredients: ['smokedFish', 'offal', 'bouillonCube'],
    spiceLevel: 3,
  },
  ogbonoSoup: {
    name: L('Ogbono soup', 'Soupe ogbono', 'Ogbono-Suppe'),
    cuisines: ['nigerian'],
    course: 'sauce',
    ingredients: ['ogbono', 'palmOil', 'beef', 'stockfish', 'groundCrayfish', 'greens', 'scotchBonnet'],
    optionalIngredients: ['okra', 'bouillonCube', 'periwinkles'],
    spiceLevel: 3,
  },
  pepperSoup: {
    name: L('Pepper soup', 'Pepper soup (soupe pimentée)', 'Pepper Soup (scharfe Suppe)'),
    cuisines: ['nigerian', 'ghanaian', 'cameroonian'],
    course: 'soup',
    ingredients: ['goat', 'scotchBonnet', 'grainsOfSelim', 'alligatorPepper', 'onion', 'garlic'],
    optionalIngredients: ['catfish', 'chicken', 'offal', 'bouillonCube'],
    spiceLevel: 4,
  },
  suya: {
    name: L('Suya (spiced grilled beef)', 'Suya (brochettes épicées)', 'Suya (gewürzte Grillspieße)'),
    aliases: ['kankankan', 'tsire', 'choukouya'],
    cuisines: ['nigerian', 'ghanaian', 'nigerien', 'cameroonian', 'beninese'],
    course: 'streetFood',
    ingredients: ['beef', 'suyaSpice', 'onion', 'tomato', 'vegetableOil'],
    optionalIngredients: ['chicken', 'goat', 'cabbage'],
    spiceLevel: 3,
  },
  moiMoi: {
    name: L('Moi moi (steamed bean pudding)', 'Moi moi', 'Moi Moi (gedämpfter Bohnenpudding)'),
    cuisines: ['nigerian'],
    course: 'side',
    ingredients: ['blackEyedPeas', 'sweetPepper', 'scotchBonnet', 'onion', 'vegetableOil'],
    optionalIngredients: ['eggs', 'groundCrayfish', 'mackerel', 'bouillonCube', 'bananaLeaves'],
    spiceLevel: 2,
  },
  puffPuff: {
    name: same('Puff-puff'),
    aliases: ['beignets', 'bofrot', 'mikate', 'botokoin'],
    cuisines: ['nigerian', 'ghanaian', 'cameroonian', 'congolese', 'togolese'],
    course: 'snack',
    ingredients: ['wheatFlour', 'sugar', 'yeast', 'nutmeg', 'vegetableOil'],
    optionalIngredients: ['eggs', 'milk'],
    spiceLevel: 0,
  },
  chinChin: {
    name: same('Chin chin'),
    cuisines: ['nigerian', 'ghanaian'],
    course: 'snack',
    ingredients: ['wheatFlour', 'sugar', 'butter', 'eggs', 'milk', 'nutmeg', 'vegetableOil'],
    spiceLevel: 0,
  },
  poundedYam: {
    name: L('Pounded yam', 'Igname pilée', 'Gestampfter Yams'),
    cuisines: ['nigerian', 'ghanaian', 'beninese'],
    course: 'side',
    ingredients: ['yam'],
    spiceLevel: 0,
  },
  eba: {
    name: L('Eba (gari swallow)', 'Eba (gari)', 'Eba (Gari-Brei)'),
    cuisines: ['nigerian', 'ghanaian', 'beninese', 'togolese'],
    course: 'side',
    ingredients: ['gari'],
    spiceLevel: 0,
  },
  fufu: {
    name: L('Fufu', 'Foufou', 'Fufu'),
    cuisines: ['ghanaian', 'nigerian', 'cameroonian', 'congolese', 'togolese', 'beninese'],
    course: 'side',
    ingredients: ['cassava', 'plantain'],
    optionalIngredients: ['cassavaFlour', 'cocoyam', 'yam'],
    spiceLevel: 0,
  },
  waakye: {
    name: same('Waakye'),
    cuisines: ['ghanaian'],
    course: 'main',
    ingredients: ['rice', 'redBeans', 'sorghum'],
    optionalIngredients: ['shito', 'eggs', 'pasta', 'gari', 'fish', 'beef'],
    spiceLevel: 1,
  },
  redRed: {
    name: same('Red red'),
    cuisines: ['ghanaian'],
    course: 'main',
    ingredients: ['blackEyedPeas', 'palmOil', 'tomato', 'onion', 'scotchBonnet', 'plantain'],
    optionalIngredients: ['smokedFish', 'gari'],
    spiceLevel: 2,
  },
  kelewele: {
    name: same('Kelewele'),
    cuisines: ['ghanaian'],
    course: 'streetFood',
    ingredients: ['plantain', 'ginger', 'scotchBonnet', 'cloves', 'vegetableOil'],
    optionalIngredients: ['peanuts'],
    spiceLevel: 2,
  },
  bankuTilapia: {
    name: L('Banku with grilled tilapia', 'Banku et tilapia grillé', 'Banku mit gegrillter Tilapia'),
    cuisines: ['ghanaian'],
    course: 'main',
    ingredients: ['fermentedMaizeDough', 'cassava', 'tilapia', 'tomato', 'onion', 'scotchBonnet'],
    spiceLevel: 3,
  },
  kenkey: {
    name: same('Kenkey'),
    aliases: ['dokonu', 'komi'],
    cuisines: ['ghanaian', 'togolese'],
    course: 'side',
    ingredients: ['fermentedMaizeDough'],
    optionalIngredients: ['fish', 'shito'],
    spiceLevel: 0,
  },
  groundnutSoup: {
    name: L('Groundnut soup', 'Soupe d’arachide', 'Erdnusssuppe'),
    cuisines: ['ghanaian', 'sierraLeonean', 'gambian'],
    course: 'soup',
    ingredients: ['peanutPaste', 'chicken', 'tomato', 'onion', 'scotchBonnet', 'ginger'],
    optionalIngredients: ['goat', 'smokedFish', 'bouillonCube'],
    spiceLevel: 2,
  },
  lightSoup: {
    name: L('Light soup', 'Light soup (soupe légère)', 'Light Soup (leichte Suppe)'),
    cuisines: ['ghanaian'],
    course: 'soup',
    ingredients: ['goat', 'tomato', 'onion', 'scotchBonnet', 'garlic', 'ginger'],
    optionalIngredients: ['fish', 'chicken', 'africanEggplant'],
    spiceLevel: 3,
  },
  amiwo: {
    name: L('Amiwo (red maize paste)', 'Amiwo / pâte rouge', 'Amiwo (roter Maisbrei)'),
    cuisines: ['beninese', 'togolese'],
    course: 'main',
    ingredients: ['maizeFlour', 'tomatoPaste', 'onion', 'chicken', 'vegetableOil'],
    optionalIngredients: ['bouillonCube'],
    spiceLevel: 1,
  },
  // ── Cameroon, Congo, Gabon, Angola ────────────────────────────────────
  ndole: {
    name: same('Ndolé'),
    cuisines: ['cameroonian'],
    course: 'main',
    ingredients: ['bitterLeaf', 'peanuts', 'beef', 'shrimp', 'onion', 'garlic', 'vegetableOil'],
    optionalIngredients: ['smokedFish', 'groundCrayfish', 'plantain', 'cassava', 'bouillonCube'],
    spiceLevel: 1,
  },
  pouletDG: {
    name: L('Poulet DG', 'Poulet DG', 'Poulet DG (Hähnchen mit Kochbanane)'),
    cuisines: ['cameroonian'],
    course: 'main',
    ingredients: ['chicken', 'plantain', 'carrot', 'greenBeans', 'sweetPepper', 'tomato', 'onion', 'garlic', 'vegetableOil'],
    optionalIngredients: ['bouillonCube', 'celery'],
    spiceLevel: 1,
  },
  eru: {
    name: same('Eru'),
    aliases: ['okok', 'afang'],
    cuisines: ['cameroonian', 'nigerian'],
    course: 'sauce',
    ingredients: ['eruLeaves', 'greens', 'palmOil', 'beef', 'cowSkin', 'smokedFish', 'groundCrayfish'],
    optionalIngredients: ['bouillonCube', 'periwinkles'],
    spiceLevel: 2,
  },
  koki: {
    name: L('Koki (black-eyed pea cake)', 'Koki', 'Koki (Bohnenkuchen)'),
    cuisines: ['cameroonian'],
    course: 'side',
    ingredients: ['blackEyedPeas', 'palmOil', 'scotchBonnet', 'bananaLeaves'],
    optionalIngredients: ['greens', 'groundCrayfish'],
    spiceLevel: 2,
  },
  pondu: {
    name: L('Pondu / saka-saka', 'Pondu / saka-saka', 'Pondu / Saka-Saka'),
    cuisines: ['congolese', 'angolan', 'centralAfrican'],
    course: 'sauce',
    ingredients: ['cassavaLeaves', 'palmOil', 'onion', 'garlic', 'smokedFish', 'eggplant'],
    optionalIngredients: ['peanutPaste', 'sweetPepper', 'bouillonCube'],
    spiceLevel: 1,
  },
  moambeChicken: {
    name: L('Moambé chicken', 'Poulet moambé', 'Moambé-Hähnchen'),
    aliases: ['nyembwe', 'muamba de galinha'],
    cuisines: ['congolese', 'gabonese', 'angolan'],
    course: 'main',
    ingredients: ['chicken', 'palmNuts', 'onion', 'garlic', 'tomato', 'scotchBonnet'],
    optionalIngredients: ['peanutPaste', 'okra', 'rice', 'chikwangue'],
    spiceLevel: 2,
  },
  liboke: {
    name: L('Liboké (fish in leaves)', 'Liboké de poisson', 'Liboké (Fisch im Blatt)'),
    cuisines: ['congolese'],
    course: 'main',
    ingredients: ['fish', 'bananaLeaves', 'onion', 'tomato', 'scotchBonnet', 'garlic'],
    optionalIngredients: ['catfish', 'chikwangue'],
    spiceLevel: 2,
  },
  // ── Ethiopia, Eritrea, Somalia, Sudan ─────────────────────────────────
  injera: {
    name: same('Injera'),
    cuisines: ['ethiopian', 'eritrean'],
    course: 'side',
    ingredients: ['teff'],
    optionalIngredients: ['wheatFlour', 'barley'],
    spiceLevel: 0,
  },
  doroWat: {
    name: same('Doro wat'),
    cuisines: ['ethiopian', 'eritrean'],
    course: 'main',
    ingredients: ['chicken', 'onion', 'berbere', 'niterKibbeh', 'eggs', 'garlic', 'ginger'],
    optionalIngredients: ['teff'],
    spiceLevel: 3,
  },
  shiro: {
    name: same('Shiro'),
    cuisines: ['ethiopian', 'eritrean'],
    course: 'sauce',
    ingredients: ['chickpeas', 'onion', 'garlic', 'berbere', 'vegetableOil', 'teff'],
    optionalIngredients: ['niterKibbeh', 'tomato'],
    spiceLevel: 2,
  },
  misirWat: {
    name: same('Misir wat'),
    cuisines: ['ethiopian', 'eritrean'],
    course: 'sauce',
    ingredients: ['lentils', 'onion', 'garlic', 'berbere', 'vegetableOil', 'teff'],
    optionalIngredients: ['niterKibbeh', 'tomatoPaste'],
    spiceLevel: 2,
  },
  kitfo: {
    name: same('Kitfo'),
    cuisines: ['ethiopian'],
    course: 'main',
    ingredients: ['beef', 'niterKibbeh', 'mitmita'],
    optionalIngredients: ['cheese', 'collardGreens', 'teff'],
    spiceLevel: 3,
  },
  tibs: {
    name: same('Tibs'),
    cuisines: ['ethiopian', 'eritrean'],
    course: 'main',
    ingredients: ['beef', 'onion', 'sweetPepper', 'garlic', 'scotchBonnet'],
    optionalIngredients: ['lamb', 'niterKibbeh', 'berbere', 'teff'],
    spiceLevel: 2,
  },
  sambusa: {
    name: L('Sambusa', 'Sambousa', 'Sambusa'),
    aliases: ['samosa', 'sambuus'],
    cuisines: ['somali', 'ethiopian', 'kenyan', 'tanzanian', 'sudanese'],
    course: 'streetFood',
    ingredients: ['wheatFlour', 'beef', 'onion', 'cumin', 'vegetableOil'],
    optionalIngredients: ['lentils', 'potato', 'chiliPowder'],
    spiceLevel: 1,
  },
  // ── Kenya, Tanzania, Uganda, Rwanda ───────────────────────────────────
  ugali: {
    name: L('Ugali / nshima / sadza / pap', 'Ugali / nshima / sadza / pap', 'Ugali / Nshima / Sadza / Pap'),
    aliases: ['posho', 'nsima', 'pap', 'sadza'],
    cuisines: ['kenyan', 'tanzanian', 'ugandan', 'zambian', 'zimbabwean', 'southAfrican'],
    course: 'side',
    ingredients: ['maizeFlour'],
    spiceLevel: 0,
  },
  sukumaWiki: {
    name: same('Sukuma wiki'),
    cuisines: ['kenyan', 'tanzanian'],
    course: 'side',
    ingredients: ['collardGreens', 'onion', 'tomato', 'vegetableOil'],
    spiceLevel: 0,
  },
  nyamaChoma: {
    name: L('Nyama choma (grilled meat)', 'Nyama choma (viande grillée)', 'Nyama Choma (Grillfleisch)'),
    cuisines: ['kenyan', 'tanzanian'],
    course: 'main',
    ingredients: ['goat', 'lime'],
    optionalIngredients: ['beef', 'tomato', 'onion'],
    spiceLevel: 0,
  },
  pilau: {
    name: same('Pilau'),
    cuisines: ['kenyan', 'tanzanian', 'comorian'],
    course: 'main',
    ingredients: ['rice', 'beef', 'onion', 'garlic', 'ginger', 'cumin', 'cinnamon', 'cloves', 'blackPepper'],
    optionalIngredients: ['chicken', 'potato'],
    spiceLevel: 1,
  },
  chapati: {
    name: same('Chapati'),
    cuisines: ['kenyan', 'tanzanian', 'ugandan'],
    course: 'side',
    ingredients: ['wheatFlour', 'vegetableOil'],
    optionalIngredients: ['ghee'],
    spiceLevel: 0,
  },
  mandazi: {
    name: same('Mandazi'),
    cuisines: ['kenyan', 'tanzanian', 'ugandan'],
    course: 'snack',
    ingredients: ['wheatFlour', 'coconutMilk', 'sugar', 'yeast', 'vegetableOil'],
    optionalIngredients: ['eggs', 'milk', 'cinnamon'],
    spiceLevel: 0,
  },
  rolex: {
    name: L('Rolex (chapati egg roll)', 'Rolex (chapati roulé à l’omelette)', 'Rolex (Chapati-Eierrolle)'),
    cuisines: ['ugandan'],
    course: 'streetFood',
    ingredients: ['wheatFlour', 'eggs', 'cabbage', 'tomato', 'onion', 'vegetableOil'],
    spiceLevel: 0,
  },
  matoke: {
    name: same('Matoke'),
    cuisines: ['ugandan', 'rwandan', 'burundian', 'tanzanian'],
    course: 'main',
    ingredients: ['greenBanana', 'onion', 'tomato', 'vegetableOil'],
    optionalIngredients: ['beef', 'peanutPaste'],
    spiceLevel: 0,
  },
  // ── North Africa ──────────────────────────────────────────────────────
  couscousRoyal: {
    name: L('Couscous royal', 'Couscous royal', 'Couscous Royal'),
    cuisines: ['moroccan', 'algerian', 'tunisian'],
    course: 'main',
    ingredients: ['wheatCouscous', 'lamb', 'chicken', 'merguez', 'chickpeas', 'carrot', 'pumpkin', 'onion', 'rasElHanout', 'oliveOil'],
    optionalIngredients: ['raisins', 'harissa', 'butter', 'smen'],
    spiceLevel: 1,
  },
  tagineLambPrunes: {
    name: L('Lamb tagine with prunes', 'Tajine d’agneau aux pruneaux', 'Lammtajine mit Backpflaumen'),
    cuisines: ['moroccan'],
    course: 'main',
    ingredients: ['lamb', 'prunes', 'onion', 'cinnamon', 'saffron', 'honey', 'almonds', 'oliveOil'],
    optionalIngredients: ['sesame'],
    spiceLevel: 0,
  },
  tagineChickenLemon: {
    name: L('Chicken tagine with preserved lemon', 'Tajine de poulet au citron confit', 'Hähnchentajine mit Salzzitrone'),
    cuisines: ['moroccan'],
    course: 'main',
    ingredients: ['chicken', 'preservedLemon', 'olives', 'onion', 'garlic', 'saffron', 'ginger', 'oliveOil'],
    spiceLevel: 0,
  },
  harira: {
    name: same('Harira'),
    cuisines: ['moroccan', 'algerian'],
    course: 'soup',
    ingredients: ['lentils', 'chickpeas', 'tomato', 'celery', 'onion', 'parsley', 'lamb', 'wheatFlour'],
    optionalIngredients: ['eggs', 'pasta', 'dates', 'lime'],
    spiceLevel: 1,
  },
  pastilla: {
    name: same('Pastilla'),
    aliases: ['bastilla'],
    cuisines: ['moroccan'],
    course: 'main',
    ingredients: ['wheatFlour', 'chicken', 'almonds', 'eggs', 'onion', 'cinnamon', 'sugar', 'butter'],
    optionalIngredients: ['fish', 'shrimp'],
    spiceLevel: 0,
  },
  shakshuka: {
    name: L('Chakchouka', 'Chakchouka', 'Shakshuka'),
    cuisines: ['tunisian', 'algerian', 'libyan'],
    course: 'main',
    ingredients: ['eggs', 'tomato', 'sweetPepper', 'onion', 'garlic', 'cumin', 'harissa', 'oliveOil'],
    optionalIngredients: ['merguez'],
    spiceLevel: 2,
  },
  brik: {
    name: L('Brik', 'Brick à l’œuf', 'Brik'),
    cuisines: ['tunisian'],
    course: 'starter',
    ingredients: ['wheatFlour', 'eggs', 'tuna', 'parsley', 'vegetableOil'],
    optionalIngredients: ['potato', 'harissa'],
    spiceLevel: 1,
  },
  koshari: {
    name: L('Koshari', 'Koshari', 'Koshari'),
    cuisines: ['egyptian'],
    course: 'main',
    ingredients: ['rice', 'lentils', 'pasta', 'chickpeas', 'tomato', 'onion', 'garlic', 'vinegar', 'cumin'],
    optionalIngredients: ['chiliPowder'],
    spiceLevel: 1,
  },
  fulMedames: {
    name: L('Ful medames', 'Foul medames', 'Ful Medames'),
    cuisines: ['egyptian', 'sudanese'],
    course: 'breakfast',
    ingredients: ['favaBeans', 'oliveOil', 'garlic', 'cumin', 'lime'],
    optionalIngredients: ['eggs', 'tomato', 'bread', 'sesame'],
    spiceLevel: 0,
  },
  // ── Southern Africa & Indian Ocean ────────────────────────────────────
  bobotie: {
    name: same('Bobotie'),
    cuisines: ['southAfrican'],
    course: 'main',
    ingredients: ['beef', 'bread', 'milk', 'eggs', 'onion', 'curry', 'raisins', 'bayLeaf'],
    optionalIngredients: ['almonds', 'rice'],
    spiceLevel: 1,
  },
  chakalaka: {
    name: same('Chakalaka'),
    cuisines: ['southAfrican'],
    course: 'side',
    ingredients: ['redBeans', 'tomato', 'onion', 'carrot', 'sweetPepper', 'curry', 'chiliPowder', 'vegetableOil'],
    spiceLevel: 2,
  },
  periPeriChicken: {
    name: L('Peri-peri chicken', 'Poulet piri-piri', 'Piri-Piri-Hähnchen'),
    cuisines: ['mozambican', 'angolan'],
    course: 'main',
    ingredients: ['chicken', 'periPeri', 'garlic', 'lime', 'oliveOil'],
    optionalIngredients: ['potato', 'rice'],
    spiceLevel: 3,
  },
  romazava: {
    name: same('Romazava'),
    cuisines: ['malagasy'],
    course: 'main',
    ingredients: ['beef', 'greens', 'tomato', 'onion', 'garlic', 'ginger', 'rice'],
    spiceLevel: 1,
  },
  // ── Drinks ────────────────────────────────────────────────────────────
  bissap: {
    name: L('Bissap (hibiscus juice)', 'Jus de bissap', 'Bissap (Hibiskussaft)'),
    aliases: ['zobo', 'sobolo', 'karkadé', 'foléré'],
    cuisines: ['senegalese', 'malian', 'guinean', 'nigerian', 'ghanaian', 'egyptian', 'sudanese'],
    course: 'drink',
    ingredients: ['hibiscus', 'sugar', 'mint'],
    optionalIngredients: ['ginger', 'pineapple', 'vanilla', 'cloves'],
    spiceLevel: 0,
  },
  gingerJuice: {
    name: L('Ginger juice', 'Jus de gingembre', 'Ingwersaft'),
    aliases: ['gnamakoudji', 'tangawizi'],
    cuisines: ['senegalese', 'ivorian', 'malian', 'guinean', 'burkinabe'],
    course: 'drink',
    ingredients: ['ginger', 'lime', 'sugar'],
    optionalIngredients: ['pineapple', 'mint'],
    spiceLevel: 1,
  },
  bouye: {
    name: L('Bouye (baobab juice)', 'Jus de bouye', 'Bouye (Baobabsaft)'),
    aliases: ['monkey bread juice', 'jus de pain de singe'],
    cuisines: ['senegalese', 'malian', 'gambian'],
    course: 'drink',
    ingredients: ['baobabFruit', 'sugar', 'vanilla'],
    optionalIngredients: ['condensedMilk', 'milk'],
    spiceLevel: 0,
  },
  attaya: {
    name: L('Attaya (mint tea)', 'Ataya (thé à la menthe)', 'Attaya (Minztee)'),
    cuisines: ['senegalese', 'mauritanian', 'malian', 'gambian', 'moroccan'],
    course: 'drink',
    ingredients: ['greenTea', 'mint', 'sugar'],
    spiceLevel: 0,
  },
  cafeTouba: {
    name: same('Café Touba'),
    cuisines: ['senegalese'],
    course: 'drink',
    ingredients: ['coffee', 'grainsOfSelim', 'sugar'],
    spiceLevel: 0,
  },
  // ── Homemade condiments (jars) ────────────────────────────────────────
  shitoJar: {
    name: L('Shito (black pepper sauce)', 'Shito (sauce pimentée noire)', 'Shito (schwarze Chilisauce)'),
    cuisines: ['ghanaian'],
    course: 'condiment',
    ingredients: ['shito'],
    spiceLevel: 4,
  },
  pepperSauceJar: {
    name: L('Homemade pepper sauce', 'Sauce piment maison', 'Hausgemachte Chilisauce'),
    cuisines: ['senegalese', 'ivorian', 'cameroonian', 'nigerian'],
    course: 'condiment',
    ingredients: ['scotchBonnet', 'onion', 'garlic', 'vegetableOil'],
    optionalIngredients: ['tomato', 'groundCrayfish', 'driedFish', 'ginger', 'vinegar'],
    spiceLevel: 4,
  },
} as const satisfies Record<string, ReferenceDish>;

export type DishKey = keyof typeof AFRICAN_DISHES;

export const DISH_KEYS = Object.keys(AFRICAN_DISHES) as DishKey[];

export function isDishKey(value: string): value is DishKey {
  return value in AFRICAN_DISHES;
}

export function referenceDish(key: DishKey): ReferenceDish {
  return AFRICAN_DISHES[key];
}

/** Allergens, additives and diets of the typical recipe. */
export function dishFacts(key: DishKey, extraIngredients: readonly IngredientKey[] = []): DerivedFoodFacts {
  return deriveFromIngredients([...AFRICAN_DISHES[key].ingredients, ...extraIngredients]);
}

/** Pre-fills a listing's food details from a reference dish. */
export function foodDetailsFromDish(key: DishKey): FoodDetails {
  const dish: ReferenceDish = AFRICAN_DISHES[key];
  const facts = dishFacts(key);
  return emptyFoodDetails({
    dishKey: key,
    cuisine: dish.cuisines[0],
    course: dish.course,
    ingredientKeys: [...dish.ingredients],
    allergens: facts.allergens,
    mayContain: facts.mayContain,
    additives: facts.additives,
    // Derived diets are only a suggestion — halal & co. stay the cook's call.
    diets: facts.diets.filter((diet) => diet !== 'glutenFree' && diet !== 'dairyFree'),
    spiceLevel: dish.spiceLevel,
  });
}

export function dishesForCuisine(cuisine: Cuisine): DishKey[] {
  return DISH_KEYS.filter((key) => (AFRICAN_DISHES[key].cuisines as readonly Cuisine[]).includes(cuisine));
}

/** Accent- and case-insensitive search over names and aliases. */
export function searchDishes(query: string): DishKey[] {
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();
  const needle = normalize(query.trim());
  if (!needle) return [];
  return DISH_KEYS.filter((key) => {
    const dish: ReferenceDish = AFRICAN_DISHES[key];
    const haystack = [...Object.values(dish.name), ...(dish.aliases ?? [])].map(normalize);
    return haystack.some((value) => value.includes(needle));
  });
}
