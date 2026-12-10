# Vendeurs

Un vendeur est un compte AoSell normal qui a un profil vendeur (`seller_profiles`, champ `ownerUserId`). Il n'y a pas de rôle « vendeur » sur le compte : on regarde seulement si ce profil existe. Le même compte continue d'acheter.

## Les 3 types

Définis dans `packages/core/seller-types.ts` (`SELLER_TYPE_RULES`).

| Type | Vend | Validation par AoSell | Visible par les clients |
| --- | --- | --- | --- |
| `individual` (cuisinier à domicile) | Plats et produits faits maison | Non : démarre `unverified` | Tout de suite, sauf s'il est refusé |
| `restaurant` | Plats (carte avec options) | Oui : démarre `pending` | Seulement une fois `verified` |
| `shop` (shop africain) | Produits (épicerie, cosmétiques, tissus…), avec stock | Oui : démarre `pending` | Seulement une fois `verified` |

La règle de visibilité est `isSellerPublic`. Les statuts possibles sont `unverified`, `pending`, `verified` et `rejected` ; seul un admin peut passer en `verified` ou `rejected` (app admin, page Vendeurs).

## Créer sa boutique

Deux chemins créent le même profil, avec les mêmes règles (`packages/core/seller-onboarding.ts`) :

- **App vendeurs** : un compte sans profil arrive directement sur « Créez votre boutique », en 3 étapes : type, informations (nom 2–80 caractères, présentation 10–300, ville choisie dans la liste, cuisines pour ceux qui cuisinent), livraison (livreurs AoSell et/ou livraison par le vendeur). Restaurant et shop terminent sur « Demande envoyée » ; le cuisinier entre directement.
- **App client** : « Devenir vendeur » (`/seller-onboarding`).

**Villes** : la ville se choisit dans la liste des grandes villes d'Allemagne (plus de 100 000 habitants, `packages/core/places.ts`) avec un champ de recherche ; « munich », « Muenchen » ou « MÜNCHEN » donnent tous « München ». Le pays est toujours l'Allemagne (`DE`). Une ville manquante s'ajoute en une ligne dans `GERMAN_CITIES`. Les adresses de livraison des clients restent libres.

Le profil est écrit par `SellerWorkspaceRepository.createSeller`. Les règles Firestore imposent le statut de départ selon le type : personne ne peut se déclarer `verified`.

## Avant l'ouverture

L'onglet « Boutique » (`ShopSetupScreen`) liste ce qu'il reste à faire : informations, profil (horaires, retrait et livraison, présentation), informations légales (Impressum ; facultatif pour un particulier), justificatifs, photo ou logo, et 5 articles prêts.

**Justificatifs** (`seller_profiles/{id}/compliance/{type}`) : visibles seulement par le vendeur et les admins. Le vendeur les envoie, seul un admin les valide ou les refuse. Les documents exigés dépendent du type de vendeur et de sa cuisine (`requiredComplianceFor` dans `packages/core/culinary/cook.ts`) : par exemple inscription au registre du commerce et déclaration alimentaire pour un shop, attestation § 43 IfSG pour un cuisinier.

## Le travail au quotidien

Les écrans sont dans `packages/seller` et s'affichent dans l'app vendeurs comme dans le centre vendeur de l'app client.

- **Commandes** : 4 colonnes en direct (Nouvelles, Acceptées, En préparation, Prêtes). Voir [commandes.md](commandes.md).
- **Ouvert / En pause** : `seller_profiles.isOpen`. En pause, les clients ne peuvent plus commander.
- **Carte** (restaurant, cuisinier) ou **Catalogue** (shop) : recherche, filtres (hors ligne, épuisés, stock bas sous 10 unités, à compléter), interrupteur en ligne / hors ligne, stock. Un article ne peut pas passer en ligne si sa fiche est incomplète (allergènes pour un plat, étiquetage pour un produit : `canListingGoLive`), ni tant que la boutique n'est pas visible.
- **Ventes** : chiffre d'affaires, montant après commission de 15 %, nombre de commandes, panier moyen, graphique par heure, jour ou jour du mois, meilleures ventes.
- **Code article** : chaque article affiche son code (`DGT8MH`) à citer dans une publication. Voir [codes-articles.md](codes-articles.md).

## Ce qui n'est pas encore dans l'app vendeurs

Les éditeurs de fiches (plats, produits), de profils, d'Impressum et de justificatifs existent dans l'app client seulement. Les déplacer dans `packages/seller` est l'étape 2 prévue ; en attendant, l'app vendeurs affiche « Ces informations se modifient depuis l'app AoSell pour l'instant » au lieu de boutons morts.
