# Déployer

Le backend (règles, index, Cloud Functions, hébergement web) se déploie avec la CLI Firebase depuis la racine du dépôt, sur le projet `aosell-3f431`. Les apps mobiles se construisent avec EAS (voir [apps.md](apps.md#builds-eas)).

## Commandes

```bash
npx firebase-tools deploy --only firestore:rules        # règles de sécurité
npx firebase-tools deploy --only firestore:indexes      # index composites
npx firebase-tools deploy --only functions              # toutes les Cloud Functions
npx firebase-tools deploy --only functions:nomDeLaFonction   # une seule fonction
npx firebase-tools deploy --only hosting                # les trois sites web (client, pro, admin)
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

## Sites web

Trois sites Firebase Hosting, déclarés comme cibles dans `firebase.json` et `.firebaserc` :

| Cible | Site Firebase | Adresse | App | Dossier publié |
| --- | --- | --- | --- | --- |
| `customer` | `aosell-3f431` | `aosell.app` (et `www`) | app client | `apps/customer/dist` |
| `pro` | `aosell-pro` | `pro.aosell.app` | app vendeurs | `apps/seller/dist` |
| `admin` | `aosell-admin` | `admin.aosell.app` | admin | `apps/admin/dist` |

```bash
(cd apps/customer && npx expo export --platform web)
(cd apps/seller && npx expo export --platform web)
(cd apps/admin && npx expo export --platform web)
npx firebase-tools deploy --only hosting                 # les trois
npx firebase-tools deploy --only hosting:pro             # un seul site
```

`pro` et `admin` envoient l'en-tête `X-Robots-Tag: noindex` : ils n'apparaissent pas dans les moteurs de recherche. Chaque domaine doit aussi figurer dans Firebase Authentication → Paramètres → Domaines autorisés, sinon « Continuer avec Google / Apple » échoue.

Les routes dynamiques (`/listing/…`, `/orders/…`, `/orders/withdraw/…`, `/post/…`, `/seller/…`, `/seller-order/…`, `/c/…`) ont une redirection dans `firebase.json` vers leur page générée. **Toute nouvelle route dynamique de l'app client doit y être ajoutée**, sinon elle tombe sur « page introuvable » sur le site hébergé.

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
| `deleteAccount` | Appel depuis l'app | Supprime le compte, ses commentaires, ses fichiers (avatars, justificatifs), archive ses articles et ferme ses boutiques |
| `sendOrderConfirmationEmail` | Commande passée en `paid` | E-mail de confirmation avec l'identité du vendeur et l'information sur la rétractation (§ 312f BGB) |
| `onOrderWithdrawn` | Rétractation déclarée sur une commande | Accusé de réception par e-mail au client, notification au vendeur |
| `onReportCreated` | Nouveau signalement | Accusé de réception par e-mail (DSA art. 16) |
| `onReportDecided` | Décision d'un admin sur un signalement | E-mail de décision à l'auteur du signalement ; si contenu retiré, notification et e-mail motivé au propriétaire (DSA art. 17) |

Secrets (une fois par projet) : `firebase functions:secrets:set STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET`.

### Région

Les fonctions tournent en `europe-west1` (`setGlobalOptions` dans `functions/src/index.ts`, et `FUNCTIONS_REGION` dans `packages/core/lib/firebase/config.ts` pour les appels depuis les apps). Seuls `onPostVideoUploaded` et `onPostVideoTranscoded` restent en `us-central1`, parce qu'un déclencheur Storage doit être dans la région du bucket.

Au premier déploiement après ce changement, la CLI propose de supprimer les anciennes fonctions de `us-central1` : accepter. Ensuite, changer l'URL du webhook dans le tableau de bord Stripe pour celle de `stripeWebhook` en `europe-west1`.

### E-mails

Les fonctions n'envoient pas d'e-mail directement : elles écrivent un document dans la collection `mail` (`functions/src/mail.ts`). La fonction `sendQueuedMail` (`functions/src/send-mail.ts`) l'envoie par Google Workspace (`smtp.gmail.com`), expéditeur `noreply@aosell.app`, réponses vers `kontakt@aosell.app`, puis écrit le résultat dans `delivery.state` (`SUCCESS` ou `ERROR`). Pas d'extension Firebase : elles sont arrêtées le 31 mars 2027.

À faire une fois :

1. Dans Google Workspace, `noreply@aosell.app` est un alias du compte d'envoi, ajouté aussi dans Gmail sous « Envoyer des e-mails en tant que ».
2. Créer un mot de passe d'application pour ce compte (validation en deux étapes obligatoire).
3. Enregistrer les deux secrets, depuis un terminal :

```bash
npx firebase-tools functions:secrets:set SMTP_USER --project aosell-3f431      # le compte Workspace
npx firebase-tools functions:secrets:set SMTP_PASSWORD --project aosell-3f431  # le mot de passe d'application
```

Les documents de `mail` portent un champ `expireAt` : la politique TTL de Firestore (`firestore.indexes.json`) les supprime environ un mois après l'envoi. Les règles interdisent toute lecture ou écriture de `mail` depuis les apps.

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

### Slugs des articles existants

Après le déploiement des Cloud Functions du 18 décembre 2026, lancer une fois `node functions/scripts/backfill-slugs.js` (mêmes identifiants que ci-dessus) : chaque article reçoit le slug `nom-code` et chaque plat du catalogue `nom-identifiant`. Sans lui, un ancien article est corrigé à sa prochaine modification.

## Avant chaque déploiement

- `npm test` (racine) et `npx tsc --noEmit` dans chaque app modifiée : voir [tests.md](tests.md).
- Ne jamais commiter de `.env`, de clé de compte de service ni de secret.
