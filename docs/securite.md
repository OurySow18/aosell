# Données Firestore et règles de sécurité

Toutes les apps écrivent directement dans Firestore ; `firestore.rules` est donc la seule barrière contre un client modifié. Les Cloud Functions (SDK Admin) passent outre les règles et font ce qu'aucun client ne doit faire : marquer une commande payée, rembourser, attribuer un livreur, créditer une commission, attribuer un code article, tenir les compteurs.

Un admin est un compte avec le claim `admin: true` (`isAdmin()` dans les règles), donné par script (voir [deploiement.md](deploiement.md#donner-le-rôle-admin)).

## Collections

| Collection | Contenu | Lecture | Écriture client |
| --- | --- | --- | --- |
| `users/{uid}` | Compte (e-mail, rôle technique) | Le compte, admins | Le compte |
| `user_profiles/{uid}` | Profil public (nom, avatar) | Connectés | Le compte |
| `…/addresses`, `…/private/dietary`, `…/follows` | Adresses, préférences alimentaires, abonnements | Le compte (et admins sauf préférences) | Le compte |
| `seller_profiles/{id}` | Boutique | Tout le monde | Création par le propriétaire avec statut imposé ; modification par le propriétaire sans toucher au statut ni à `followerCount` |
| `seller_profiles/{id}/compliance/{type}` | Justificatifs | Propriétaire, admins | Le propriétaire envoie ; seul un admin valide ou refuse |
| `listings/{id}` | Articles | Articles actifs : tout le monde ; sinon propriétaire et admins | Propriétaire, sans changer `sellerId`, `createdAt` ni `shortCode` |
| `listing_codes/{code}` | Code article → article | Tout le monde | Aucune (Cloud Function seulement) |
| `orders/{id}` | Commandes | Acheteur, vendeur, livreur assigné, admins | Acheteur à la création (`created` / `pending_payment`) ; vendeur selon les transitions autorisées ; ni l'un ni l'autre ne change les articles ou les montants après coup |
| `payments/{id}` | Paiements | Acheteur, vendeur, admins | Aucune |
| `carts/{id}` | Paniers | Acheteur | Acheteur |
| `courier_profiles/{id}` | Livreurs (nom, téléphone, ville, disponibilité) | Tout le monde | Le livreur, sans toucher à `totalEarnedCents` ; **son statut de vérification n'est pas protégé** (voir points faibles) |
| `posts/{id}` (+ `likes`, `comments`) | Publications | Tout le monde | Le vendeur pour ses publications ; un lien vers un article doit pointer vers un article du même vendeur |
| `reviews/{id}` | Avis | Tout le monde | L'acheteur |
| `notifications/{uid}/items` | Notifications | Le compte | Le compte (marquer lu, supprimer) |
| `dishes`, `condiments` | Référentiels de plats et condiments | Tout le monde | Proposition par un connecté, modification admin |
| `partner_leads` | Demandes de partenariat | Admins | Formulaire public |

## Transitions de statut d'une commande

Les règles n'acceptent que ces passages (`isValidOrderStatusTransition`) :

| De | Vers |
| --- | --- |
| `created` | `pending_payment`, `canceled` |
| `pending_payment` | `paid`, `canceled` |
| `paid` | `confirmed`, `canceled`, `refunded` |
| `confirmed` | `preparing`, `canceled` |
| `preparing` | `out_for_delivery`, `canceled` ; ou `preparing` → `preparing` si seuls `readyAt` et `updatedAt` changent (« Marquer prête ») |
| `out_for_delivery` | `delivered`, `canceled` |

## Ce qui est volontairement bloqué

- Se déclarer vendeur vérifié, ou valider ses propres justificatifs.
- Modifier son nombre d'abonnés.
- Modifier la commande d'un autre vendeur, ou sauter des étapes (`paid` → `delivered`).
- Modifier les articles ou les montants d'une commande après sa création.
- Écrire ou changer un code article.
- Lire les justificatifs d'un autre vendeur.

Le détail de chaque cas à tester est dans le protocole de test (voir [tests.md](tests.md)).

## Points faibles connus

Listés dans [decisions.md](decisions.md#points-ouverts) : un livreur peut se déclarer vérifié, téléphone des livreurs lisible par tous, total de commande calculé par le client, transition `pending_payment` → `paid` autorisée au vendeur, plusieurs profils vendeurs possibles pour un compte.
