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
| `orders/{id}` | Commandes | Acheteur, vendeur, livreur assigné, admins | Acheteur à la création (`created` / `pending_payment`), puis une seule fois l'ajout de `withdrawal` (rétractation) si le vendeur est professionnel et la commande dans un statut qui le permet ; vendeur et livreur selon les transitions autorisées, sans jamais passer en `paid` ni `refunded` (réservés aux Cloud Functions) ; ni l'un ni l'autre ne change les articles ou les montants après coup |
| `payments/{id}` | Paiements | Acheteur, vendeur, admins | Aucune |
| `carts/{id}` | Paniers | Acheteur | Acheteur |
| `courier_profiles/{id}` | Livreurs (nom, téléphone, ville, position, disponibilité) | Le livreur, admins | Création en `unverified` ou `pending` ; le livreur modifie son profil sans toucher à son statut ni à `totalEarnedCents` ; seul un admin change le statut |
| `posts/{id}` (+ `likes`, `comments`) | Publications | Tout le monde | Le vendeur pour ses publications ; un lien vers un article doit pointer vers un article du même vendeur |
| `reviews/{id}` | Avis | Tout le monde | L'acheteur |
| `notifications/{uid}/items` | Notifications | Le compte | Le compte (marquer lu, supprimer) |
| `dishes`, `condiments` | Référentiels de plats et condiments | Tout le monde | Proposition par un connecté, modification admin |
| `partner_leads` | Demandes de partenariat | Admins | Formulaire public |
| `reports/{id}` | Signalements DSA | Admins | Création par tout le monde, connecté ou non (champs vérifiés, e-mail obligatoire sans compte, `reporterUserId` = le compte s'il est connecté) ; décision par un admin ; jamais supprimé |
| `mail/{id}` | File d'e-mails pour l'extension Trigger Email | Personne | Aucune (Cloud Functions seulement) |

## Transitions de statut d'une commande

Les règles n'acceptent que ces passages (`isValidOrderStatusTransition`). Vendeurs et livreurs ne peuvent en plus jamais viser `pending_payment`, `paid` ni `refunded` (`isStaffOrderTransition`) :

| De | Vers |
| --- | --- |
| `created` | `pending_payment`, `canceled` |
| `pending_payment` | `paid`, `canceled` |
| `paid` | `confirmed`, `canceled`, `refunded` |
| `confirmed` | `preparing`, `canceled` |
| `preparing` | `out_for_delivery`, `canceled` ; ou `preparing` → `preparing` si seuls `readyAt` et `updatedAt` changent (« Marquer prête ») |
| `out_for_delivery` | `delivered`, `canceled` |

## Ce qui est volontairement bloqué

- Se déclarer vendeur ou livreur vérifié, ou valider ses propres justificatifs.
- Marquer une commande payée ou remboursée depuis une app (seuls le webhook Stripe et `refundCanceledOrder` le font).
- Lire le profil d'un livreur (téléphone, position) sans être ce livreur ou admin.
- Modifier son nombre d'abonnés.
- Modifier la commande d'un autre vendeur, ou sauter des étapes (`paid` → `delivered`).
- Modifier les articles ou les montants d'une commande après sa création.
- Écrire ou changer un code article.
- Lire les justificatifs d'un autre vendeur.
- Publier un article soumis à un âge minimum (alcool > 1,2 %, `minimumAge`).
- Déclarer deux fois une rétractation, ou la modifier côté vendeur ou livreur.
- Lire les signalements des autres, ou en supprimer un.

Le détail de chaque cas à tester est dans le protocole de test (voir [tests.md](tests.md)).

## Points faibles connus

Listés dans [decisions.md](decisions.md#points-ouverts) : total de commande calculé par le client, plusieurs profils vendeurs possibles pour un compte.
