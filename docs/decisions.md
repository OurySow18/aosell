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
| Déc. 2026 | Sécurité : un livreur ne peut plus se déclarer vérifié ; profils livreurs (téléphone, position) lisibles seulement par le livreur et les admins ; vendeurs et livreurs ne peuvent plus marquer une commande payée ou remboursée |
| Déc. 2026 | Boutiques en Allemagne seulement, dans les villes de plus de 100 000 habitants, choisies dans une liste (pas de saisie libre) |
| Déc. 2026 | Notifications de commande dans la langue du compte (fr, en, de) |
| Déc. 2026 | Produits soumis à un âge minimum (alcool > 1,2 %, `minimumAge`) bloqués tant qu'aucune vérification de l'âge n'existe |
| Déc. 2026 | Fonctions Cloud en `europe-west1`, sauf les deux déclencheurs Storage qui restent dans la région du bucket (`us-central1`) |
| Déc. 2026 | Conformité au droit allemand : Impressum, AGB, confidentialité, droit de rétractation avec bouton de rétractation, signalements DSA traités par les admins, e-mails de confirmation (voir [juridique.md](juridique.md)) |
| Déc. 2026 | Retrait chez le vendeur : choisi au panier, gratuit ; adresse privée du vendeur, donnée au client seulement après paiement ; les cuisiniers l'activent eux-mêmes (désactivé par défaut) |
| Déc. 2026 | Précommande : le vendeur fixe un délai minimum et des créneaux ; le client choisit un créneau au panier |
| Déc. 2026 | Pourboire au livreur : seulement après Stripe Connect, pour ne pas encaisser davantage pour le compte de tiers |
| Déc. 2026 | Carte des vendeurs : OpenStreetMap (gratuit, web et mobile), pas Google Maps |
| Déc. 2026 | Ordre de développement : retrait, précommande, Apple Pay / Google Pay / PayPal, suivi du livreur, carte |
| Déc. 2026 | Cartes : Leaflet + OpenStreetMap partout (iframe sur le web, WebView sur mobile), Leaflet hébergé sur le site ; `react-native-maps` retiré (il demandait une clé Google Maps sur Android) |
| Déc. 2026 | Suivi du livreur : position écrite dans la commande pendant la livraison seulement, au premier plan, supprimée à la fin |
| Déc. 2026 | Position des vendeurs sur la carte : exacte pour les professionnels, arrondie à environ 500 m pour les particuliers ; posée par le vendeur lui-même |
| Déc. 2026 | Domaine `aosell.app` (Cloudflare), site sur Firebase Hosting, e-mail `kontakt@aosell.app` via Google Workspace (domaine secondaire) |
| Déc. 2026 | Page d'entrée du web : page de présentation tant qu'il y a moins de 15 vendeurs actifs (publics, avec une annonce active illustrée), puis directement le fil ; la présentation reste sur `/decouvrir` (`packages/core/entry-page.ts`) |
| Déc. 2026 | Thèmes de l'app client : Système, Clair, Sombre, Sépia, Contraste élevé (WCAG AAA), combinables avec 4 couleurs d'accent (Mangue, Bissap, Baobab, Indigo). Couleurs dans `packages/core/theme.ts` (`buildTheme`), contrastes vérifiés par `theme-contrast.test.ts`. Règles : texte sur l'accent = `onAccent`, accent en texte = `accentText`, bloc foncé = `inverse`, pastilles sur photo = `onPhoto` |
| Déc. 2026 | Plats : nombre de portions par semaine (lundi–dimanche, heure allemande) au lieu d'un stock. Le serveur compte les portions des commandes payées dans `listings.weekSales` (Cloud Function `countWeeklyPortions`), les rend à l'annulation, et `createPaymentIntent` refuse un paiement qui dépasserait (`weekFull`). Une précommande compte dans la semaine de son créneau. Logique : `packages/core/weekly-portions.ts` |
| Déc. 2026 | Création d'annonce en étapes avec barre de progression : le plat, photos (6 max, la première en couverture), prix en euros et portions, ingrédients ou étiquetage, disponibilité et livraison, vérification |
| Déc. 2026 | Allergènes : le vendeur peut répondre « Je ne sais pas » pour faciliter la création. Les clients voient « allergènes non vérifiés », et le plat n'est jamais présenté comme sûr à quelqu'un qui évite des allergènes. Les allergènes venant des ingrédients du catalogue restent affichés |
| Déc. 2026 | Précommande possible à tout moment : un plat servi certains jours, ou épuisé pour la semaine, s'ajoute au panier et se commande sur un créneau d'un jour où il est servi, dans une semaine où il reste des portions (jusqu'à 2 semaines). Particuliers : pas d'heures d'ouverture, l'acheteur choisit un jour (dans les heures du plat s'il en a, sinon « dans la journée »). Restaurants et boutiques : créneaux de 30 min dans leurs heures d'ouverture. Le serveur vérifie jour, heure et portions au paiement |
| Avant déc. 2026 | Un panier = un seul vendeur |
| Avant déc. 2026 | Commission livreur : 15 % du total de la commande, payée hors de l'app pour l'instant |

## Points ouverts

| Sujet | Risque | Piste |
| --- | --- | --- |
| Total de commande calculé par l'app client | Un client modifié pourrait payer moins que le prix des articles | Recalculer le total côté serveur dans `createPaymentIntent` à partir des prix des articles |
| Un compte peut créer plusieurs profils vendeurs | Les apps n'en montrent qu'un ; données en double | Bloquer côté serveur (document réservé par compte) ou l'accepter |
| Éditeurs absents de l'app vendeurs | Le vendeur doit passer par l'app client pour modifier ses fiches | Étape 2 prévue |
| Identifiant EAS de l'app vendeurs et client OAuth Google iOS | Pas de build mobile ni de connexion Google sur iPhone | `eas init` dans `apps/seller` ; créer le client OAuth pour `com.amasow.aosellseller` |
| Bucket Storage par défaut en `US-CENTRAL1` | Photos et justificatifs stockés aux États-Unis (indiqué dans la politique de confidentialité) | Créer un bucket en Europe et migrer les fichiers, ou accepter et garder la mention |
| Argent des ventes encaissé sur le compte Stripe de la plateforme | Risque de service de paiement soumis à agrément (ZAG / BaFin) | Passer à Stripe Connect avant le lancement public |
| Plats publiés avec « Je ne sais pas » pour les allergènes | La LMIV (art. 9, 14 et 44) impose que les allergènes soient connus avant l'achat à distance, y compris pour les cuisiniers vendant régulièrement | Faire vérifier par un avocat avant le lancement public ; construire la liste des allergènes par plat dès que les données suffisent |
| Adresse postale et téléphone de l'exploitant absents de l'Impressum | Impressum incomplet (§ 5 DDG) | Remplir les constantes dans `apps/customer/src/lib/legal/types.ts` |

## Bouton de commande : « Acheter · total » (2026-12-21)

Le § 312j al. 3 BGB impose que le bouton qui passe la commande dise lui-même que la commande est payante : « zahlungspflichtig bestellen » ou une formule aussi claire. Une mention ailleurs sur la page ne suffit pas ; sans elle, aucun contrat n'est conclu. « Commander avec obligation de paiement » était jugé trop agressif : le bouton dit désormais « Acheter / Kaufen / Buy · total ». L'exposé des motifs de la loi cite « kaufen » comme formule suffisante ; « Bestellen » seul ou « Bestellung abschließen » ne le sont pas. À faire confirmer par l'avocat avec le reste.
