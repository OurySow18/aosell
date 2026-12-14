# Obligations légales (droit allemand et UE)

AoSell est une place de marché en ligne en Allemagne : des vendeurs (professionnels ou particuliers) vendent à des consommateurs, des livreurs livrent. Ce fichier liste chaque obligation, l'endroit du code qui la remplit et ce qui reste à faire hors du code.

> Ce document n'est pas un avis juridique. Les textes (AGB, confidentialité, rétractation, Impressum) doivent être relus par un avocat avant le lancement public.

## Où sont les textes

| Texte | Fichier | Page |
| --- | --- | --- |
| Impressum (§ 5 DDG, § 18 MStV, points de contact DSA) | `apps/customer/src/lib/legal/impressum.ts` | `/impressum` |
| Conditions générales (AGB) | `apps/customer/src/lib/legal/terms.ts` | `/terms` |
| Politique de confidentialité (RGPD art. 13) | `apps/customer/src/lib/legal/privacy.ts` | `/privacy` |
| Information sur la rétractation et formulaire type | `apps/customer/src/lib/legal/withdrawal.ts` | `/withdrawal-policy` |
| Coordonnées de l'exploitant | `apps/customer/src/lib/legal/types.ts` | — |

Les textes existent en allemand, anglais et français ; les trois sont langues du contrat (AGB, section 4). La version allemande sert de référence pour la rédaction : toute modification se fait d'abord en allemand, puis est reportée dans les deux autres. Les liens vers ces pages sont dans le pied de page du site, l'écran de connexion, les réglages et le panier (`components/legal/legal-links.tsx`).

Quand les AGB changent de façon importante : changer `TERMS_LAST_UPDATED` et prévenir les vendeurs 15 jours avant (règlement P2B, art. 3). La version acceptée est enregistrée dans chaque commande (`termsVersion`).

## Obligations et mise en œuvre

### Identification et contact

| Obligation | Mise en œuvre |
| --- | --- |
| Impressum de la plateforme (§ 5 DDG) | Page `/impressum`. **Adresse, téléphone et numéro de TVA à remplir** (`LEGAL_STREET`, `LEGAL_POSTAL_CODE_CITY`, `LEGAL_PHONE`, `LEGAL_VAT_ID`) ; `isLegalAddressComplete()` le signale |
| Impressum de chaque vendeur professionnel | Saisi par le vendeur, affiché en bas de sa boutique (`components/legal/seller-legal-footer.tsx`) |
| Points de contact DSA (art. 11 et 12) | Dans l'Impressum : e-mail, langues acceptées (de, en, fr) |
| Conciliation des litiges (§ 36 VSBG) | Impressum et AGB (section 16) : l'exploitant ne participe pas à une procédure devant un organisme de conciliation. Pas de lien vers la plateforme ODR de l'UE, fermée en juillet 2025 |

### Vente aux consommateurs

| Obligation | Mise en œuvre |
| --- | --- |
| Professionnel ou particulier (§ 312l BGB, art. 6a directive 2011/83) | `sellerTraderStatus()` dans `packages/core/legal.ts` ; badge sur la fiche article et la boutique (`trader-badge.tsx`) ; avec un particulier, le droit des consommateurs ne s'applique pas, c'est écrit sous le badge |
| Prix TTC (PAngV) | Mention TVA sur la fiche article (`sellerVatNote()`) : TTC, ou pas de TVA (§ 19 UStG, particulier) |
| Bouton de commande (§ 312j al. 3 BGB) | « Zahlungspflichtig bestellen » / « Commander avec obligation de paiement » (`cart.orderCta`) |
| Informations juste avant la commande (§ 312j al. 2 BGB) | `checkout-legal-notice.tsx` dans le panier : vendeur, statut, droit de rétractation, liens AGB et confidentialité |
| Confirmation sur support durable (§ 312f BGB) | `sendOrderConfirmationEmail` : e-mail avec articles, prix, identité du vendeur et information complète sur la rétractation, quand la commande passe en `paid` |

### Droit de rétractation

| Obligation | Mise en œuvre |
| --- | --- |
| 14 jours, seulement avec un vendeur professionnel (§ 355 BGB) | `WITHDRAWAL_PERIOD_DAYS`, `orderWithdrawalState()` dans `packages/core/legal.ts` ; délai = livraison + 14 jours |
| Exclusions (§ 312g al. 2 BGB) | Plats préparés et aliments périssables (case « périssable » dans l'éditeur de produit) : pas de droit. Calculé par article (`listingHasWithdrawalRight`) et figé dans la commande (`OrderItem.withdrawalRight`). Affiché sur la fiche article |
| Information et formulaire type (art. 246a EGBGB) | Page `/withdrawal-policy` et e-mail de confirmation (`withdrawalPolicy()` dans `functions/src/mail.ts`) |
| Bouton de rétractation (§ 356a BGB, depuis le 19.06.2026) | Étape 1 : carte « Se rétracter » dans la commande (`order-withdrawal-card.tsx`). Étape 2 : page `/orders/withdraw/[orderId]` avec nom, e-mail, articles et bouton de confirmation. Les règles n'autorisent qu'une déclaration par commande |
| Accusé de réception sans délai (§ 356a al. 4 BGB) | `onOrderWithdrawn` : e-mail au client avec date et heure ; notification `order_withdrawn` au vendeur, visible aussi dans l'app vendeurs |

Le remboursement après rétractation n'est pas automatique : le vendeur rembourse (et l'admin via Stripe tant qu'il n'y a pas Stripe Connect) dans les 14 jours (§ 357 BGB).

### Modération (DSA, règlement 2022/2065)

| Obligation | Mise en œuvre |
| --- | --- |
| Règles de modération dans les AGB (art. 14) | Section 13 des AGB « Meldungen und Moderation » |
| Signalement de contenu illicite (art. 16) | Page `/report`, ouverte sans compte ; lien depuis les publications, reels, fiches articles et boutiques. Collection `reports`, validée par `validateReport()` |
| Accusé de réception (art. 16 al. 4) | `onReportCreated` (e-mail) |
| Décision motivée (art. 16 al. 5 et art. 17) | Écran Modération de l'app admin : file des signalements, motif obligatoire (20 caractères min.), garder ou retirer. `onReportDecided` informe l'auteur du signalement et, si retrait, le propriétaire, avec les voies de recours |
| Traçabilité des marchands (art. 30) | Justificatifs vendeurs (`seller_profiles/{id}/compliance`) validés par un admin avant activation |
| Rapport de transparence (art. 15 et 24) | Non requis pour une micro ou petite entreprise (art. 19). À revoir si l'entreprise grandit |

### Relations avec les vendeurs (règlement P2B 2019/1150)

AGB : préavis de 15 jours avant changement, motif et préavis de 30 jours avant résiliation, critères de classement (recherche par texte et filtres, tri du plus récent, pas de classement payant), traitement des réclamations par e-mail. Commission de 15 % indiquée.

### Protection des mineurs (JuSchG § 9)

Les articles avec un âge minimum (`minimumAge`) ou de l'alcool au-dessus de 1,2 % ne peuvent pas être publiés (`ageRestrictedUnavailable` dans `packages/core/product.ts`, et `isPublishedAgeRestricted()` dans les règles). Ils seront autorisés quand une vérification de l'âge à la livraison existera.

### Données personnelles (RGPD, TDDDG)

| Obligation | Mise en œuvre |
| --- | --- |
| Information (art. 13) | Politique de confidentialité : responsable, finalités et bases légales, destinataires (Google Firebase, Stripe, vendeurs, livreurs), transferts hors UE, durées, droits, autorité de contrôle |
| Consentement séparé | La case « marketing » a été retirée de l'écran d'inscription : aucune donnée n'est utilisée pour du marketing |
| Cookies et traceurs (§ 25 TDDDG) | Seulement ce qui est techniquement nécessaire (connexion, panier) : pas de bannière nécessaire tant qu'aucun outil d'analyse ou de publicité n'est ajouté |
| Droit à l'effacement (art. 17) | `deleteAccount` : compte, profil, commentaires, fichiers, justificatifs ; articles archivés, publications supprimées, boutique fermée. Les commandes sont gardées 10 ans (§ 147 AO, § 257 HGB) |
| Lieu de stockage | Firestore en Europe (`eur3`), fonctions en Belgique (`europe-west1`). **Les fichiers (photos, justificatifs) sont aux États-Unis** (bucket `US-CENTRAL1`) : indiqué dans la politique de confidentialité, couvert par le Data Privacy Framework et les clauses contractuelles types |
| Autorité de contrôle | Indiquée : LfDI Bremen (`DATA_PROTECTION_AUTHORITY`). À confirmer selon l'adresse définitive de l'exploitant |

## Ce que le code ne règle pas

À faire par l'exploitant avant le lancement public :

1. **Coordonnées** : remplir `LEGAL_STREET`, `LEGAL_POSTAL_CODE_CITY`, `LEGAL_PHONE`, `LEGAL_VAT_ID` dans `apps/customer/src/lib/legal/types.ts`. Une adresse où l'on peut recevoir du courrier (pas une boîte postale).
2. **Paiements (ZAG / BaFin)** : aujourd'hui l'argent des clients arrive sur le compte Stripe de la plateforme puis est reversé aux vendeurs et livreurs. Cela peut être un service de paiement soumis à agrément. Passer à Stripe Connect (le vendeur est payé directement, la commission est prélevée) ou obtenir un avis écrit.
3. **Contrats de sous-traitance (art. 28 RGPD)** : accepter le Data Processing Addendum de Google Cloud / Firebase et celui de Stripe dans leurs consoles.
4. **E-mails** : extension Trigger Email (voir [deploiement.md](deploiement.md#e-mails)), envoi par Google Workspace (`smtp.gmail.com`) depuis `noreply@aosell.app`, réponses vers `kontakt@aosell.app`. Fournisseur nommé dans la politique de confidentialité.
5. **DAC7 (PStTG)** : s'enregistrer auprès du BZSt et déclarer chaque année les vendeurs (identité, numéro fiscal, revenus) au-delà des seuils (30 ventes ou 2 000 € par an). Il faut ajouter la collecte du numéro fiscal des vendeurs.
6. **Livreurs** : contrat écrit ; vérifier le risque de faux travail indépendant (Scheinselbständigkeit), ou les embaucher.
7. **Relecture par un avocat** des AGB, de la confidentialité, de la rétractation et de l'Impressum.
8. **Bucket Storage** : migrer vers un bucket en Europe, ou garder la mention actuelle.
9. **Nom de domaine** : remplacer `PUBLIC_SITE_URL` dans `functions/src/mail.ts` et l'adresse du site dans les textes quand un domaine propre existe.
10. **Vérification de l'âge** : décider d'un procédé (contrôle de la pièce d'identité à la livraison) avant d'autoriser l'alcool ; vérifier qu'aucun article d'alcool déjà actif ne reste en ligne.
11. **Versements** : fixer le calendrier de versement aux vendeurs et le leur communiquer avant le premier versement (promis dans les AGB, section 10).
