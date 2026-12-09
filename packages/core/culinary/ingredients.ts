import type { AdditiveDeclaration } from './additives';
import type { Allergen } from './allergens';
import type { Localized } from './labels';

export type IngredientCategory =
  | 'grain'
  | 'tuber'
  | 'legume'
  | 'nutSeed'
  | 'leaf'
  | 'vegetable'
  | 'fruit'
  | 'spice'
  | 'fermented'
  | 'fat'
  | 'meat'
  | 'poultry'
  | 'fish'
  | 'seafood'
  | 'dairy'
  | 'egg'
  | 'sweetener'
  | 'condiment'
  | 'beverage';

export const INGREDIENT_CATEGORY_LABELS: Record<IngredientCategory, Localized> = {
  grain: { en: 'Grains & flours', fr: 'Céréales et farines', de: 'Getreide & Mehle' },
  tuber: { en: 'Tubers & plantain', fr: 'Tubercules et banane plantain', de: 'Knollen & Kochbanane' },
  legume: { en: 'Pulses', fr: 'Légumineuses', de: 'Hülsenfrüchte' },
  nutSeed: { en: 'Nuts & seeds', fr: 'Noix et graines', de: 'Nüsse & Samen' },
  leaf: { en: 'Leaves & greens', fr: 'Feuilles', de: 'Blattgemüse' },
  vegetable: { en: 'Vegetables', fr: 'Légumes', de: 'Gemüse' },
  fruit: { en: 'Fruit', fr: 'Fruits', de: 'Obst' },
  spice: { en: 'Spices & chili', fr: 'Épices et piments', de: 'Gewürze & Chili' },
  fermented: { en: 'Fermented seasonings', fr: 'Condiments fermentés', de: 'Fermentierte Würzen' },
  fat: { en: 'Oils & fats', fr: 'Huiles et graisses', de: 'Öle & Fette' },
  meat: { en: 'Meat', fr: 'Viande', de: 'Fleisch' },
  poultry: { en: 'Poultry', fr: 'Volaille', de: 'Geflügel' },
  fish: { en: 'Fish', fr: 'Poisson', de: 'Fisch' },
  seafood: { en: 'Seafood & snails', fr: 'Fruits de mer et escargots', de: 'Meeresfrüchte & Schnecken' },
  dairy: { en: 'Dairy', fr: 'Produits laitiers', de: 'Milchprodukte' },
  egg: { en: 'Eggs', fr: 'Œufs', de: 'Eier' },
  sweetener: { en: 'Sugar & honey', fr: 'Sucre et miel', de: 'Zucker & Honig' },
  condiment: { en: 'Stocks & sauces', fr: 'Bouillons et sauces', de: 'Brühen & Saucen' },
  beverage: { en: 'Drink bases', fr: 'Bases de boissons', de: 'Getränkebasen' },
};

export type AnimalOrigin = 'meat' | 'seafood' | 'dairy' | 'egg' | 'honey';

export type IngredientInfo = {
  category: IngredientCategory;
  label: Localized;
  /** EU Annex II allergens the ingredient always brings. */
  allergens?: readonly Allergen[];
  /** Allergens it frequently carries depending on brand/recipe. */
  mayContain?: readonly Allergen[];
  /** LMZDV declarations it usually triggers. */
  additives?: readonly AdditiveDeclaration[];
  animal?: AnimalOrigin;
  pork?: true;
  alcohol?: true;
};

const L = (en: string, fr: string, de: string): Localized => ({ en, fr, de });

export const INGREDIENTS = {
  // Grains & flours
  rice: { category: 'grain', label: L('Rice', 'Riz', 'Reis') },
  brokenRice: { category: 'grain', label: L('Broken rice', 'Riz brisé', 'Bruchreis') },
  millet: { category: 'grain', label: L('Millet', 'Mil', 'Hirse') },
  fonio: { category: 'grain', label: L('Fonio', 'Fonio', 'Fonio') },
  sorghum: { category: 'grain', label: L('Sorghum', 'Sorgho', 'Sorghum') },
  maizeFlour: { category: 'grain', label: L('Maize flour', 'Farine de maïs', 'Maismehl') },
  fermentedMaizeDough: { category: 'grain', label: L('Fermented maize dough', 'Pâte de maïs fermentée', 'Fermentierter Maisteig') },
  teff: { category: 'grain', label: L('Teff', 'Teff', 'Teff') },
  wheatFlour: { category: 'grain', label: L('Wheat flour', 'Farine de blé', 'Weizenmehl'), allergens: ['gluten'] },
  wheatCouscous: { category: 'grain', label: L('Wheat couscous', 'Couscous de blé', 'Weizencouscous'), allergens: ['gluten'] },
  barley: { category: 'grain', label: L('Barley', 'Orge', 'Gerste'), allergens: ['gluten'] },
  bread: { category: 'grain', label: L('Bread', 'Pain', 'Brot'), allergens: ['gluten'], mayContain: ['sesame', 'soybeans', 'milk'] },
  pasta: { category: 'grain', label: L('Pasta', 'Pâtes', 'Nudeln'), allergens: ['gluten'], mayContain: ['eggs'] },
  yeast: { category: 'grain', label: L('Yeast', 'Levure', 'Hefe') },

  // Tubers, plantain, cassava products
  cassava: { category: 'tuber', label: L('Cassava', 'Manioc', 'Maniok') },
  gari: { category: 'tuber', label: L('Gari', 'Gari', 'Gari') },
  attieke: { category: 'tuber', label: L('Attiéké', 'Attiéké', 'Attiéké') },
  cassavaFlour: { category: 'tuber', label: L('Cassava flour (fufu)', 'Farine de manioc (foufou)', 'Maniokmehl (Fufu)') },
  chikwangue: { category: 'tuber', label: L('Chikwangue (cassava bread)', 'Chikwangue (bâton de manioc)', 'Chikwangue (Maniokbrot)') },
  yam: { category: 'tuber', label: L('Yam', 'Igname', 'Yamswurzel') },
  cocoyam: { category: 'tuber', label: L('Cocoyam', 'Macabo / taro', 'Taro') },
  plantain: { category: 'tuber', label: L('Plantain', 'Banane plantain', 'Kochbanane') },
  greenBanana: { category: 'tuber', label: L('Green cooking banana (matoke)', 'Banane verte (matoké)', 'Grüne Kochbanane (Matoke)') },
  sweetPotato: { category: 'tuber', label: L('Sweet potato', 'Patate douce', 'Süßkartoffel') },
  potato: { category: 'tuber', label: L('Potato', 'Pomme de terre', 'Kartoffel') },

  // Pulses
  blackEyedPeas: { category: 'legume', label: L('Black-eyed peas (cowpeas)', 'Niébé / haricots cornille', 'Augenbohnen') },
  redBeans: { category: 'legume', label: L('Beans', 'Haricots', 'Bohnen') },
  lentils: { category: 'legume', label: L('Lentils', 'Lentilles', 'Linsen') },
  chickpeas: { category: 'legume', label: L('Chickpeas', 'Pois chiches', 'Kichererbsen') },
  favaBeans: { category: 'legume', label: L('Fava beans', 'Fèves', 'Saubohnen') },
  soybeans: { category: 'legume', label: L('Soy', 'Soja', 'Soja'), allergens: ['soybeans'] },
  lupinBeans: { category: 'legume', label: L('Lupin beans', 'Graines de lupin', 'Lupinenkerne'), allergens: ['lupin'] },

  // Nuts & seeds
  peanuts: { category: 'nutSeed', label: L('Peanuts', 'Arachides', 'Erdnüsse'), allergens: ['peanuts'] },
  peanutPaste: { category: 'nutSeed', label: L('Peanut paste', 'Pâte d’arachide', 'Erdnusspaste'), allergens: ['peanuts'] },
  egusi: { category: 'nutSeed', label: L('Egusi (melon seeds)', 'Egusi / graines de courge', 'Egusi (Melonenkerne)') },
  ogbono: { category: 'nutSeed', label: L('Ogbono (bush mango seeds)', 'Ogbono / mangue sauvage', 'Ogbono (Buschmangokerne)') },
  sesame: { category: 'nutSeed', label: L('Sesame', 'Sésame', 'Sesam'), allergens: ['sesame'] },
  cashews: { category: 'nutSeed', label: L('Cashews', 'Noix de cajou', 'Cashewkerne'), allergens: ['treeNuts'] },
  almonds: { category: 'nutSeed', label: L('Almonds', 'Amandes', 'Mandeln'), allergens: ['treeNuts'] },
  coconut: { category: 'nutSeed', label: L('Coconut', 'Noix de coco', 'Kokosnuss') },
  coconutMilk: { category: 'nutSeed', label: L('Coconut milk', 'Lait de coco', 'Kokosmilch') },
  palmNuts: { category: 'nutSeed', label: L('Palm nuts (graine)', 'Noix de palme (graine)', 'Palmnüsse') },

  // Leaves
  cassavaLeaves: { category: 'leaf', label: L('Cassava leaves', 'Feuilles de manioc', 'Maniokblätter') },
  bitterLeaf: { category: 'leaf', label: L('Bitter leaf (ndolé)', 'Feuilles de ndolé', 'Bitterblatt (Ndolé)') },
  baobabLeaves: { category: 'leaf', label: L('Baobab leaves (lalo)', 'Feuilles de baobab (lalo)', 'Baobabblätter (Lalo)') },
  sorrelLeaves: { category: 'leaf', label: L('Sorrel leaves', 'Feuilles d’oseille (bissap)', 'Sauerampferblätter') },
  juteLeaves: { category: 'leaf', label: L('Jute leaves (ewedu, kren-kren)', 'Feuilles de corète (ewedu)', 'Jutelblätter (Ewedu)') },
  eruLeaves: { category: 'leaf', label: L('Eru / okazi leaves', 'Feuilles d’eru / okok', 'Eru-Blätter') },
  greens: { category: 'leaf', label: L('Spinach / amaranth', 'Épinards / amarante', 'Spinat / Amarant') },
  collardGreens: { category: 'leaf', label: L('Collard greens (sukuma)', 'Chou cavalier (sukuma)', 'Blattkohl (Sukuma)') },
  bananaLeaves: { category: 'leaf', label: L('Banana leaves (wrapping)', 'Feuilles de bananier (cuisson)', 'Bananenblätter (zum Garen)') },

  // Vegetables
  okra: { category: 'vegetable', label: L('Okra', 'Gombo', 'Okra') },
  onion: { category: 'vegetable', label: L('Onion', 'Oignon', 'Zwiebel') },
  tomato: { category: 'vegetable', label: L('Tomato', 'Tomate', 'Tomate') },
  tomatoPaste: { category: 'vegetable', label: L('Tomato paste', 'Concentré de tomate', 'Tomatenmark') },
  sweetPepper: { category: 'vegetable', label: L('Bell pepper', 'Poivron', 'Paprika') },
  eggplant: { category: 'vegetable', label: L('Eggplant', 'Aubergine', 'Aubergine') },
  africanEggplant: { category: 'vegetable', label: L('African eggplant (garden egg)', 'Diakhatou / aubergine africaine', 'Afrikanische Aubergine') },
  cabbage: { category: 'vegetable', label: L('Cabbage', 'Chou', 'Kohl') },
  carrot: { category: 'vegetable', label: L('Carrot', 'Carotte', 'Karotte') },
  pumpkin: { category: 'vegetable', label: L('Pumpkin', 'Potiron', 'Kürbis') },
  garlic: { category: 'vegetable', label: L('Garlic', 'Ail', 'Knoblauch') },
  ginger: { category: 'vegetable', label: L('Ginger', 'Gingembre', 'Ingwer') },
  celery: { category: 'vegetable', label: L('Celery', 'Céleri', 'Sellerie'), allergens: ['celery'] },
  greenBeans: { category: 'vegetable', label: L('Green beans', 'Haricots verts', 'Grüne Bohnen') },

  // Fruit
  lime: { category: 'fruit', label: L('Lime / lemon', 'Citron', 'Limette / Zitrone') },
  tamarind: { category: 'fruit', label: L('Tamarind', 'Tamarin', 'Tamarinde') },
  baobabFruit: { category: 'fruit', label: L('Baobab fruit (bouye)', 'Pain de singe (bouye)', 'Baobabfrucht (Bouye)') },
  hibiscus: { category: 'fruit', label: L('Hibiscus flowers', 'Fleurs d’hibiscus (bissap)', 'Hibiskusblüten') },
  mango: { category: 'fruit', label: L('Mango', 'Mangue', 'Mango') },
  pineapple: { category: 'fruit', label: L('Pineapple', 'Ananas', 'Ananas') },
  dates: { category: 'fruit', label: L('Dates', 'Dattes', 'Datteln') },
  raisins: { category: 'fruit', label: L('Raisins', 'Raisins secs', 'Rosinen'), mayContain: ['sulphites'], additives: ['sulphured'] },
  driedApricots: { category: 'fruit', label: L('Dried apricots', 'Abricots secs', 'Getrocknete Aprikosen'), mayContain: ['sulphites'], additives: ['sulphured'] },
  prunes: { category: 'fruit', label: L('Prunes', 'Pruneaux', 'Backpflaumen') },
  olives: { category: 'fruit', label: L('Olives', 'Olives', 'Oliven'), mayContain: ['sulphites'] },
  preservedLemon: { category: 'fruit', label: L('Preserved lemon', 'Citron confit', 'Salzzitrone') },

  // Spices & chili
  scotchBonnet: { category: 'spice', label: L('Scotch bonnet chili', 'Piment antillais / habanero', 'Scotch-Bonnet-Chili') },
  chiliPowder: { category: 'spice', label: L('Chili powder', 'Piment en poudre', 'Chilipulver') },
  blackPepper: { category: 'spice', label: L('Black pepper', 'Poivre noir', 'Schwarzer Pfeffer') },
  grainsOfSelim: { category: 'spice', label: L('Grains of Selim (djar, kani)', 'Poivre de Sélim (djar)', 'Selimpfeffer') },
  alligatorPepper: { category: 'spice', label: L('Alligator pepper', 'Maniguette', 'Paradieskörner') },
  nutmeg: { category: 'spice', label: L('Nutmeg', 'Muscade', 'Muskat') },
  cloves: { category: 'spice', label: L('Cloves', 'Clou de girofle', 'Nelken') },
  curry: { category: 'spice', label: L('Curry powder', 'Curry', 'Currypulver'), mayContain: ['mustard', 'celery'] },
  thyme: { category: 'spice', label: L('Thyme', 'Thym', 'Thymian') },
  bayLeaf: { category: 'spice', label: L('Bay leaf', 'Laurier', 'Lorbeer') },
  parsley: { category: 'spice', label: L('Parsley', 'Persil', 'Petersilie') },
  mint: { category: 'spice', label: L('Mint', 'Menthe', 'Minze') },
  cinnamon: { category: 'spice', label: L('Cinnamon', 'Cannelle', 'Zimt') },
  vanilla: { category: 'spice', label: L('Vanilla', 'Vanille', 'Vanille') },
  berbere: { category: 'spice', label: L('Berbere spice', 'Épices berbéré', 'Berbere-Gewürz') },
  mitmita: { category: 'spice', label: L('Mitmita', 'Mitmita', 'Mitmita') },
  suyaSpice: { category: 'spice', label: L('Suya spice (yaji)', 'Épice suya (yaji / kankankan)', 'Suya-Gewürz (Yaji)'), allergens: ['peanuts'] },
  rasElHanout: { category: 'spice', label: L('Ras el hanout', 'Ras el hanout', 'Ras el Hanout') },
  harissa: { category: 'spice', label: L('Harissa', 'Harissa', 'Harissa') },
  periPeri: { category: 'spice', label: L('Peri-peri', 'Piri-piri', 'Piri-Piri') },
  saffron: { category: 'spice', label: L('Saffron', 'Safran', 'Safran') },
  cumin: { category: 'spice', label: L('Cumin', 'Cumin', 'Kreuzkümmel') },
  mustard: { category: 'spice', label: L('Mustard', 'Moutarde', 'Senf'), allergens: ['mustard'] },

  // Fermented seasonings
  locustBean: { category: 'fermented', label: L('Locust bean (soumbala, dawadawa, iru)', 'Soumbala / néré (dawadawa, iru)', 'Johannisbrotbaumbohne (Soumbala, Iru)') },
  ogiri: { category: 'fermented', label: L('Ogiri', 'Ogiri', 'Ogiri') },
  guedj: { category: 'fermented', label: L('Guedj (fermented dried fish)', 'Guedj (poisson séché fermenté)', 'Guedj (fermentierter Trockenfisch)'), allergens: ['fish'], animal: 'seafood' },
  yete: { category: 'fermented', label: L('Yét (fermented sea snail)', 'Yét / yeet (mollusque fermenté)', 'Yét (fermentierte Meeresschnecke)'), allergens: ['molluscs'], animal: 'seafood' },

  // Oils & fats
  palmOil: { category: 'fat', label: L('Red palm oil', 'Huile de palme rouge', 'Rotes Palmöl') },
  peanutOil: { category: 'fat', label: L('Peanut oil', 'Huile d’arachide', 'Erdnussöl'), allergens: ['peanuts'] },
  vegetableOil: { category: 'fat', label: L('Vegetable oil', 'Huile végétale', 'Pflanzenöl') },
  oliveOil: { category: 'fat', label: L('Olive oil', 'Huile d’olive', 'Olivenöl') },
  sheaButter: { category: 'fat', label: L('Shea butter', 'Beurre de karité', 'Sheabutter') },
  butter: { category: 'fat', label: L('Butter', 'Beurre', 'Butter'), allergens: ['milk'], animal: 'dairy' },
  ghee: { category: 'fat', label: L('Ghee / clarified butter', 'Ghee / beurre clarifié', 'Ghee / Butterschmalz'), allergens: ['milk'], animal: 'dairy' },
  niterKibbeh: { category: 'fat', label: L('Niter kibbeh (spiced butter)', 'Niter kibbeh (beurre épicé)', 'Niter Kibbeh (Gewürzbutter)'), allergens: ['milk'], animal: 'dairy' },
  smen: { category: 'fat', label: L('Smen (aged butter)', 'Smen (beurre rance)', 'Smen (gereifte Butter)'), allergens: ['milk'], animal: 'dairy' },

  // Meat & poultry
  beef: { category: 'meat', label: L('Beef', 'Bœuf', 'Rind'), animal: 'meat' },
  goat: { category: 'meat', label: L('Goat', 'Chèvre / cabri', 'Ziege'), animal: 'meat' },
  lamb: { category: 'meat', label: L('Lamb / mutton', 'Agneau / mouton', 'Lamm / Hammel'), animal: 'meat' },
  offal: { category: 'meat', label: L('Offal & tripe', 'Abats et tripes', 'Innereien & Kutteln'), animal: 'meat' },
  cowSkin: { category: 'meat', label: L('Cow skin (kpomo)', 'Peau de bœuf (kpomo)', 'Rinderhaut (Kpomo)'), animal: 'meat' },
  pork: { category: 'meat', label: L('Pork', 'Porc', 'Schwein'), animal: 'meat', pork: true },
  merguez: { category: 'meat', label: L('Merguez', 'Merguez', 'Merguez'), animal: 'meat', mayContain: ['gluten'], additives: ['colouring', 'preservative'] },
  chicken: { category: 'poultry', label: L('Chicken', 'Poulet', 'Hähnchen'), animal: 'meat' },
  guineaFowl: { category: 'poultry', label: L('Guinea fowl', 'Pintade', 'Perlhuhn'), animal: 'meat' },

  // Fish
  fish: { category: 'fish', label: L('Fresh fish', 'Poisson frais', 'Frischer Fisch'), allergens: ['fish'], animal: 'seafood' },
  thiof: { category: 'fish', label: L('Grouper (thiof)', 'Thiof / mérou', 'Zackenbarsch (Thiof)'), allergens: ['fish'], animal: 'seafood' },
  tilapia: { category: 'fish', label: L('Tilapia', 'Tilapia', 'Tilapia'), allergens: ['fish'], animal: 'seafood' },
  mackerel: { category: 'fish', label: L('Mackerel', 'Maquereau', 'Makrele'), allergens: ['fish'], animal: 'seafood' },
  catfish: { category: 'fish', label: L('Catfish', 'Silure / poisson-chat', 'Wels'), allergens: ['fish'], animal: 'seafood' },
  tuna: { category: 'fish', label: L('Tuna', 'Thon', 'Thunfisch'), allergens: ['fish'], animal: 'seafood' },
  smokedFish: { category: 'fish', label: L('Smoked fish', 'Poisson fumé', 'Räucherfisch'), allergens: ['fish'], animal: 'seafood' },
  driedFish: { category: 'fish', label: L('Dried fish', 'Poisson séché', 'Trockenfisch'), allergens: ['fish'], animal: 'seafood' },
  stockfish: { category: 'fish', label: L('Stockfish', 'Stockfish / morue séchée', 'Stockfisch'), allergens: ['fish'], animal: 'seafood' },

  // Seafood & snails
  shrimp: { category: 'seafood', label: L('Prawns / shrimp', 'Crevettes', 'Garnelen'), allergens: ['crustaceans'], animal: 'seafood' },
  groundCrayfish: { category: 'seafood', label: L('Ground dried crayfish', 'Crevettes séchées moulues', 'Gemahlene getrocknete Krebse'), allergens: ['crustaceans'], animal: 'seafood' },
  crab: { category: 'seafood', label: L('Crab', 'Crabe', 'Krabbe'), allergens: ['crustaceans'], animal: 'seafood' },
  oysters: { category: 'seafood', label: L('Oysters', 'Huîtres', 'Austern'), allergens: ['molluscs'], animal: 'seafood' },
  periwinkles: { category: 'seafood', label: L('Periwinkles', 'Bigorneaux', 'Strandschnecken'), allergens: ['molluscs'], animal: 'seafood' },
  snail: { category: 'seafood', label: L('Snail (escargot)', 'Escargot', 'Schnecke'), allergens: ['molluscs'], animal: 'seafood' },
  squid: { category: 'seafood', label: L('Squid', 'Calamar', 'Tintenfisch'), allergens: ['molluscs'], animal: 'seafood' },

  // Dairy & eggs
  milk: { category: 'dairy', label: L('Milk', 'Lait', 'Milch'), allergens: ['milk'], animal: 'dairy' },
  curdledMilk: { category: 'dairy', label: L('Curdled milk (lait caillé)', 'Lait caillé', 'Sauermilch'), allergens: ['milk'], animal: 'dairy' },
  yogurt: { category: 'dairy', label: L('Yogurt', 'Yaourt', 'Joghurt'), allergens: ['milk'], animal: 'dairy' },
  condensedMilk: { category: 'dairy', label: L('Condensed milk', 'Lait concentré sucré', 'Kondensmilch'), allergens: ['milk'], animal: 'dairy' },
  cheese: { category: 'dairy', label: L('Cheese (incl. wagashi)', 'Fromage (dont wagashi)', 'Käse (auch Wagashi)'), allergens: ['milk'], animal: 'dairy' },
  eggs: { category: 'egg', label: L('Eggs', 'Œufs', 'Eier'), allergens: ['eggs'], animal: 'egg' },

  // Sweeteners
  sugar: { category: 'sweetener', label: L('Sugar', 'Sucre', 'Zucker') },
  honey: { category: 'sweetener', label: L('Honey', 'Miel', 'Honig'), animal: 'honey' },

  // Stocks & sauces
  bouillonCube: { category: 'condiment', label: L('Bouillon cube', 'Cube de bouillon', 'Brühwürfel'), mayContain: ['gluten', 'celery', 'soybeans'], additives: ['flavourEnhancer'] },
  soySauce: { category: 'condiment', label: L('Soy sauce', 'Sauce soja', 'Sojasauce'), allergens: ['soybeans', 'gluten'] },
  vinegar: { category: 'condiment', label: L('Vinegar', 'Vinaigre', 'Essig'), mayContain: ['sulphites'] },
  shito: { category: 'condiment', label: L('Shito (pepper sauce)', 'Shito (sauce pimentée)', 'Shito (Chilisauce)'), allergens: ['fish', 'crustaceans'], animal: 'seafood' },

  // Drink bases
  greenTea: { category: 'beverage', label: L('Green tea (attaya)', 'Thé vert (ataya)', 'Grüner Tee (Attaya)'), additives: ['caffeine'] },
  coffee: { category: 'beverage', label: L('Coffee (incl. café Touba)', 'Café (dont café Touba)', 'Kaffee (auch Café Touba)'), additives: ['caffeine'] },
  palmWine: { category: 'beverage', label: L('Palm wine', 'Vin de palme', 'Palmwein'), alcohol: true },
} as const satisfies Record<string, IngredientInfo>;

export type IngredientKey = keyof typeof INGREDIENTS;

export const INGREDIENT_KEYS = Object.keys(INGREDIENTS) as IngredientKey[];

export function isIngredientKey(value: string): value is IngredientKey {
  return value in INGREDIENTS;
}

export function ingredientInfo(key: IngredientKey): IngredientInfo {
  return INGREDIENTS[key];
}

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Accent-insensitive search over the ingredient labels in every locale. */
export function searchIngredients(query: string, limit = 12): IngredientKey[] {
  const needle = normalizeSearch(query.trim());
  if (!needle) return [];
  return INGREDIENT_KEYS.filter((key) =>
    Object.values(ingredientInfo(key).label).some((label) => normalizeSearch(label).includes(needle)),
  ).slice(0, limit);
}
