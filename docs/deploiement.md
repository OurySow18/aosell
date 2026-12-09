# Déployer

Le backend (règles, index, Cloud Functions, hébergement web) se déploie avec la CLI Firebase depuis la racine du dépôt, sur le projet `aosell-3f431`. Les apps mobiles se construisent avec EAS (voir [apps.md](apps.md#builds-eas)).

## Commandes

```bash
npx firebase-tools deploy --only firestore:rules        # règles de sécurité
npx firebase-tools deploy --only firestore:indexes      # index composites
npx firebase-tools deploy --only functions              # toutes les Cloud Functions
npx firebase-tools deploy --only functions:nomDeLaFonction   # une seule fonction
npx firebase-tools deploy --only hosting                # site web de l'app client
```

Vérifier les règles sans les publier :

```bash
npx firebase-tools deploy --only firestore:rules --dry-run
```

Le build des fonctions (`npm run build` dans `functions/`) est lancé automatiquement avant leur déploiement.

## Ordre à respecter

Quand un changement touche plusieurs morceaux, déployer dans cet ordre :

1. **Règles et index** : sinon les nouvelles écritures des apps sont refusées.
2. **Cloud Functions** : sinon les nouvelles données ne sont pas traitées.
3. **Site web** puis **builds mobiles** : en dernier, une fois que le backend accepte ce qu'ils envoient.

## Site web (app client)

```bash
cd apps/customer
npx expo export --platform web       # produit apps/customer/dist
cd ../..
npx firebase-tools deploy --only hosting
```

Les routes dynamiques (`/listing/…`, `/orders/…`, `/post/…`, `/seller/…`, `/seller-order/…`, `/c/…`) ont une redirection dans `firebase.json` vers leur page générée. **Toute nouvelle route dynamique de l'app client doit y être ajoutée**, sinon elle tombe sur « page introuvable » sur le site hébergé.

## Cloud Functions

| Fonction | Déclencheur | Rôle |
| --- | --- | --- |
| `createPaymentIntent` | Appel depuis l'app | Crée le paiement Stripe d'une commande |
| `stripeWebhook` | Webhook Stripe | Passe la commande en `paid` et garde `paymentIntentId` |
| `refundCanceledOrder` | Commande passée en `canceled` | Rembourse une commande payée |
| `sendOrderNotification` | Changement de statut | Notifie le client |
| `onOrderReadyForDelivery` | Commande en `preparing` ou refus d'un livreur | Propose la course au livreur le plus proche |
| `onOrderDelivered` | Commande `delivered` | Crédite la commission du livreur |
| `assignListingCodeOnWrite` | Écriture d'un article | Attribue le code article |
| `onSellerFollowWritten` | Abonnement / désabonnement | Tient `followerCount` |
| `onPostLikeWritten`, `onPostCommentWritten` | Like, commentaire | Tient les compteurs des publications |
| `onPostVideoUploaded`, `onPostVideoTranscoded` | Vidéo envoyée dans Storage | Transcode les vidéos des publications |
| `deleteAccount` | Appel depuis l'app | Supprime le compte de l'utilisateur |

Secrets (une fois par projet) : `firebase functions:secrets:set STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET`.

## Scripts d'administration

Les scripts sont dans `functions/scripts/`. Ils ont besoin d'un accès au projet Firebase, à configurer une fois par machine :

```bash
gcloud auth application-default login
```

(ou une clé de compte de service : variable `GOOGLE_APPLICATION_CREDENTIALS`).

### Donner le rôle admin

```bash
node functions/scripts/grant-admin-claim.js personne@exemple.com
```

La personne doit se déconnecter puis se reconnecter pour que le rôle s'applique.

### Codes des articles existants

À lancer une fois après le premier déploiement de `assignListingCodeOnWrite` ; on peut le relancer sans risque.

```bash
cd functions && npm run build && cd ..
node functions/scripts/backfill-listing-codes.js
```

## Avant chaque déploiement

- `npm test` (racine) et `npx tsc --noEmit` dans chaque app modifiée : voir [tests.md](tests.md).
- Ne jamais commiter de `.env`, de clé de compte de service ni de secret.
