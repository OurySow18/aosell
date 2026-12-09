# Les 4 apps

Les 4 apps utilisent le même projet Firebase (`aosell-3f431`) et les mêmes comptes. Chacune a son dossier, son `.env` (copié depuis `.env.example`, jamais commité) et son identifiant d'app.

| | Client | Vendeurs | Livreurs | Admin |
| --- | --- | --- | --- | --- |
| Dossier | `apps/customer` | `apps/seller` | `apps/courier` | `apps/admin` |
| Nom affiché | AoSell | AoSell Vendeurs | AoSell Courier | AoSell Admin |
| Bundle iOS / package Android | `com.amasow.aosell` | `com.amasow.aosellseller` | `com.amasow.aosellcourier` | — (web) |
| Schéma de lien | `aosell://` | `aosellseller://` | `aosellcourier://` | — |
| Lancer depuis la racine | `npm run start` / `npm run web` | `npm run seller` / `npm run seller:web` | — | — |
| Lancer dans le dossier | `npx expo start` | `npx expo start` | `npx expo start` | `npx expo start --web` |

## Variables d'environnement

Toutes les apps :

- `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`

Client, vendeurs et livreurs (connexion Google) :

- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME`
- Chaque app iOS a besoin de son propre client OAuth Google iOS (lié à son bundle).

Client seulement (paiement) :

- `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `EXPO_PUBLIC_STRIPE_MERCHANT_IDENTIFIER`

Vendeurs seulement :

- `EAS_PROJECT_ID_SELLER` : identifiant du projet EAS de l'app vendeurs (obtenu avec `eas init` dans `apps/seller`).

## Ce que fait chaque app

**Client** (`apps/customer`) : découverte, recherche, fiches plats et produits, panier (un seul vendeur par commande), paiement Stripe, suivi des commandes, publications et reels des vendeurs, abonnements, ingrédients d'un plat à acheter dans les shops, profil et réglages. Contient aussi le **centre vendeur** (`/seller-center`) avec les mêmes écrans que l'app vendeurs, plus les éditeurs de fiches, de profils, d'Impressum et de justificatifs.

**Vendeurs** (`apps/seller`) : connexion (e-mail, Google, Apple sauf Android), création de boutique en 3 étapes pour un compte sans profil vendeur, commandes en direct, carte ou catalogue (en ligne / hors ligne, stock), ventes, état de la boutique. Les éditeurs de fiches et de profils n'y sont pas encore (étape 2 prévue) : l'app renvoie vers l'app AoSell pour ces modifications.

**Livreurs** (`apps/courier`) : offres de course, récupération, livraison, créneaux de disponibilité, gains, profil.

**Admin** (`apps/admin`) : tableau de bord, validation des vendeurs et des livreurs, commandes, paiements, modération. Il faut le rôle admin sur le compte (voir [deploiement.md](deploiement.md#donner-le-rôle-admin)).

## Builds (EAS)

Chaque app mobile a un `eas.json` avec les profils `development`, `preview` et `production`. Les commandes EAS se lancent **dans le dossier de l'app**, jamais à la racine :

```bash
cd apps/seller
eas init            # une seule fois, donne l'identifiant à mettre dans EAS_PROJECT_ID_SELLER
eas build --profile preview --platform android
```

L'app client et l'app livreurs ont déjà leur identifiant EAS dans `app.config.ts`.

## Version web

`npx expo export --platform web` dans le dossier de l'app produit `dist/`. Seule l'app client est hébergée sur Firebase Hosting pour l'instant (`firebase.json` pointe sur `apps/customer/dist`).
