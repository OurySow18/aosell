# Décisions et points ouverts

Ce fichier garde les choix déjà faits, pour ne pas les rediscuter, et la liste de ce qui reste à régler. Ajouter une ligne à chaque nouvelle décision.

## Principes permanents

| Principe | Conséquence |
| --- | --- |
| Mêmes fonctions sur web, iOS et Android | Une fonction qui ne peut pas marcher sur une plateforme n'est pas livrée (ex. : pas de bouton « Ouvrir l'app » qui ne marcherait que sur mobile) |
| Un seul compte pour acheter et vendre | Jamais de rôle « acheteur / vendeur » affiché ; on vérifie seulement si le compte a un profil vendeur |
| Règles métier dans `packages/core` | Les apps n'ont pas de copie de la logique ; `functions/` garde une copie commentée quand il ne peut pas importer |
| Trois langues | Français, anglais, allemand dans toutes les apps |
| Erreurs dans l'écran | Pas de `Alert` (ne marche pas sur le web) |

## Décisions

| Date | Décision |
| --- | --- |
| Déc. 2026 | Une app vendeurs pour tous les types de vendeurs (cuisiniers, restaurants, shops), sur téléphone, tablette et web ; le centre vendeur reste aussi dans l'app client |
| Déc. 2026 | Version 1 de l'app vendeurs : commandes en direct, carte / catalogue, état de la boutique et justificatifs, ventes |
| Déc. 2026 | Construction en 2 étapes : d'abord l'app et les écrans partagés, ensuite le déplacement des éditeurs (fiches, profils, Impressum, justificatifs) dans `packages/seller` |
| Déc. 2026 | Commission AoSell vendeur : 15 % des articles |
| Déc. 2026 | Un refus ou une annulation d'une commande payée est remboursé automatiquement sur Stripe |
| Déc. 2026 | Ventes seulement dans l'app vendeurs, pas de virements ; Stripe Connect plus tard |
| Déc. 2026 | « Prête » = `preparing` + `readyAt`, pas un nouveau statut |
| Déc. 2026 | Un compte sans boutique crée sa boutique directement dans l'app vendeurs, en 3 étapes |
| Déc. 2026 | Chaque article a un code public de 6 caractères (`DGT8MH`), attribué par le serveur, utilisable dans les publications, la recherche et les liens ; valable pour les plats et les produits |
| Avant déc. 2026 | Un panier = un seul vendeur |
| Avant déc. 2026 | Commission livreur : 15 % du total de la commande, payée hors de l'app pour l'instant |

## Points ouverts

| Sujet | Risque | Piste |
| --- | --- | --- |
| Un livreur peut créer ou modifier son profil avec `verificationStatus: 'verified'` | Un livreur non contrôlé peut recevoir des courses | Imposer `unverified` / `pending` à la création et interdire au livreur de changer son statut, comme pour les vendeurs |
| Profils livreurs lisibles par tout le monde (dont le téléphone) | Données personnelles exposées | Déplacer le téléphone dans une sous-collection privée, ou restreindre la lecture |
| Total de commande calculé par l'app client | Un client modifié pourrait payer moins que le prix des articles | Recalculer le total côté serveur dans `createPaymentIntent` à partir des prix des articles |
| Le vendeur peut passer une commande de `pending_payment` à `paid` | Une commande non payée peut être traitée comme payée | Réserver `paid` au webhook Stripe dans les règles |
| Un compte peut créer plusieurs profils vendeurs | Les apps n'en montrent qu'un ; données en double | Bloquer côté serveur (document réservé par compte) ou l'accepter |
| Notifications de commande en anglais seulement | Les clients francophones et germanophones reçoivent de l'anglais | Traduire selon la langue du compte |
| Éditeurs absents de l'app vendeurs | Le vendeur doit passer par l'app client pour modifier ses fiches | Étape 2 prévue |
| Identifiant EAS de l'app vendeurs et client OAuth Google iOS | Pas de build mobile ni de connexion Google sur iPhone | `eas init` dans `apps/seller` ; créer le client OAuth pour `com.amasow.aosellseller` |
| Vérification de l'âge pour les produits réglementés | — | À définir |
| Fonctions dans `us-central1` alors que Firestore est en Europe | Latence | Déplacer les fonctions concernées en `europe-west1` |
