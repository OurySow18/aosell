# Tests

Trois niveaux : les tests automatiques de la logique métier, la vérification des types de chaque app, et le protocole de test manuel sur web, iOS et Android avant une publication.

## Tests automatiques

Les tests Jest sont dans `apps/customer/src/lib/__tests__/` et testent surtout la logique de `packages/core` : panier, commandes côté vendeur (étapes, actions, commission, statistiques), création de boutique, codes articles, plats, restaurants, shops, recherche, publications, ingrédients.

```bash
npm test                        # à la racine
# ou
cd apps/customer && npx jest
```

Une règle métier ajoutée dans `packages/core` doit venir avec ses tests dans ce dossier.

## Types

Chaque app et package se vérifie séparément :

```bash
cd apps/customer && npx tsc --noEmit
cd apps/seller   && npx tsc --noEmit
cd apps/courier  && npx tsc --noEmit
cd apps/admin    && npx tsc --noEmit
cd packages/seller && npx tsc --noEmit
cd functions && npm run build
```

Une erreur connue et sans effet est tolérée : `getReactNativePersistence` (types de Firebase Auth).

## Build web

Pour vérifier qu'une app se construit pour le web :

```bash
cd apps/seller && npx expo export --platform web
```

## Protocole de test manuel

Avant une publication, chaque cas du protocole doit être « OK » sur web, iPhone et Android : connexion, création de boutique, commandes en direct, remboursement automatique, catalogue, ventes, état de la boutique, centre vendeur, langues, mode sombre, accessibilité et règles de sécurité. Le protocole contient aussi les comptes de test à préparer et le tableau de suivi des anomalies.

Le protocole est un document Claude privé : [Protocole de test — App vendeurs AoSell](https://claude.ai/artifact/NuD1gMSTTjynk5H5x4ZoPZ). Le partager avec les testeurs depuis sa page.

Paiements de test : clés Stripe de test et carte 4242 4242 4242 4242 ; jamais de vrai paiement pendant les tests.
