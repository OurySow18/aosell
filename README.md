# AoSell

AoSell est une place de marché pour la cuisine et les produits africains en Allemagne : plats de cuisiniers à domicile, restaurants et shops africains, livrés par les livreurs AoSell ou par le vendeur.

Le dépôt contient 4 apps Expo (iOS, Android et web), le code partagé et le backend Firebase.

| App | Pour qui | Dossier |
| --- | --- | --- |
| AoSell | Clients ; contient aussi le centre vendeur | `apps/customer` |
| AoSell Vendeurs | Restaurants, shops, cuisiniers | `apps/seller` |
| AoSell Courier | Livreurs | `apps/courier` |
| AoSell Admin | Équipe AoSell | `apps/admin` |

## Démarrer

```bash
npm install                  # à la racine : installe toutes les apps et packages
cp apps/customer/.env.example apps/customer/.env   # puis remplir les valeurs
npm run web                  # app client dans le navigateur
npm run seller:web           # app vendeurs dans le navigateur
```

Chaque app a son propre `.env` (voir [docs/apps.md](docs/apps.md)). Les commandes `npm run …` de la racine ne marchent qu'à la racine ; dans un dossier d'app, utiliser `npm run web` ou `npx expo start`.

## Documentation

| Sujet | Fichier |
| --- | --- |
| Organisation du code, où mettre quoi | [docs/architecture.md](docs/architecture.md) |
| Les 4 apps : lancer, variables d'environnement, builds | [docs/apps.md](docs/apps.md) |
| Parcours d'une commande, livreurs, commission | [docs/commandes.md](docs/commandes.md) |
| Vendeurs : types, validation, création de boutique, catalogue | [docs/vendeurs.md](docs/vendeurs.md) |
| Paiements Stripe et remboursements | [docs/paiements.md](docs/paiements.md) |
| Codes articles (`DGT8MH`) | [docs/codes-articles.md](docs/codes-articles.md) |
| Données Firestore et règles de sécurité | [docs/securite.md](docs/securite.md) |
| Déployer et scripts d'administration | [docs/deploiement.md](docs/deploiement.md) |
| Tests | [docs/tests.md](docs/tests.md) |
| Obligations légales (droit allemand et UE) | [docs/juridique.md](docs/juridique.md) |
| Décisions prises et points ouverts | [docs/decisions.md](docs/decisions.md) |
