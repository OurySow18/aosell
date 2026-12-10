# Architecture

AoSell est un monorepo npm workspaces : 4 apps Expo Router, 2 packages partagés, des Cloud Functions et la configuration Firebase à la racine. Toutes les apps parlent directement à Firestore ; les Cloud Functions s'occupent de ce qu'un client ne doit pas faire seul (paiement, remboursement, attribution des livreurs, codes articles, compteurs).

```txt
apps/
  customer/     app client (+ centre vendeur), iOS / Android / web
  seller/       app vendeurs, iOS / Android / web, téléphone et tablette
  courier/      app livreurs
  admin/        app admin (web d'abord)
packages/
  core/         @aosell/core : types, règles métier, thème, dépôts Firestore
  seller/       @aosell/seller : écrans vendeurs partagés (app vendeurs + centre vendeur)
functions/      Cloud Functions (Node 22, 2e génération)
firestore.rules, firestore.indexes.json, storage.rules, firebase.json
```

## Où mettre quoi

| Ce que vous écrivez | Où |
| --- | --- |
| Une règle métier, un calcul, un libellé utilisé par plus d'une app | `packages/core` |
| Un écran vendeur qui doit exister dans l'app vendeurs et dans le centre vendeur | `packages/seller` |
| Un écran propre à une app (navigation, connexion, réglages) | `apps/<app>/src` |
| Ce qu'un client ne doit pas pouvoir faire ou falsifier | `functions/src` + `firestore.rules` |

Exemples dans `packages/core` : `seller-orders.ts` (étapes d'une commande côté vendeur, actions possibles, commission, statistiques de ventes), `seller-onboarding.ts` (validation d'une demande de boutique), `seller-types.ts` (types de vendeurs), `listing-codes.ts` (codes articles), `culinary/` (cuisines, allergènes, justificatifs).

`functions/` est un projet Node séparé qui ne peut pas importer `packages/core`. Quand une valeur existe des deux côtés, un commentaire l'indique (« Mirrors … ») et il faut changer les deux : taux de commission livreur, alphabet des codes articles.

## Packages partagés

- **`@aosell/core`** : types de domaine (`types.ts`) et types Firestore (`firestore_types.ts`) séparés, mappers, dépôts (`repositories/`), thème, traductions communes. Les apps l'importent par `@aosell/core` ou un sous-chemin (`@aosell/core/seller-orders`).
  - Config Firebase (`lib/firebase/config.ts`), mappers et dépôts des commandes, notifications, justificatifs et vendeurs existent une seule fois, dans `core`. Toutes les apps s'en servent, l'app client comprise.
  - L'app client garde ses propres dépôts pour ce qu'elle seule utilise (panier, adresses, posts, plats…) et son `AuthRepository` : celui-ci charge les SDK natifs Apple et Google, dont admin et livreur n'ont pas besoin. Ces dépôts importent la config et les mappers de `core`.
- **`@aosell/seller`** : `SellerWorkspaceProvider` (profil, commandes, articles et justificatifs du vendeur, en direct), écrans `LiveOrdersScreen`, `OrderDetailScreen`, `CatalogueScreen`, `SalesScreen`, `ShopSetupScreen`, `CreateShopScreen`, navigation `SellerNav`. Chaque app fournit ses liens de navigation (`SellerLinks`) ; un lien absent masque son bouton.

Après l'ajout d'un package ou d'une dépendance de workspace, relancer `npm install` à la racine (les workspaces sont liés dans `node_modules`).

## Règles de conception

- **Un seul compte** pour acheter et vendre. On ne montre jamais de rôle « acheteur / vendeur » ; on vérifie seulement si le compte a un profil vendeur.
- **Mêmes fonctions sur web, iOS et Android.** Une fonction qui ne peut pas marcher partout n'est pas livrée.
- **Pas de `Alert`** pour les erreurs : elles s'affichent dans l'écran (Alert ne marche pas sur le web).
- **Langues** : français, anglais, allemand partout.
- **Mode sombre** : couleurs tirées du thème (`packages/core/theme.ts`), jamais codées en dur sauf exceptions commentées.
- **Écran large** : à partir de 900 px (`useIsWide()`), barre latérale et tableaux ; en dessous, onglets en bas et cartes.

## Routes typées (app client)

L'app client utilise les routes typées d'Expo Router. Le fichier généré `.expo/types/router.d.ts` est mis à jour par `expo start` ; si `tsc` refuse une nouvelle route avant le premier lancement, lancer l'app une fois.
