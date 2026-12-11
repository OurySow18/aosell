# Parcours d'une commande

Une commande appartient à un seul vendeur. Elle est créée par le client, payée par Stripe, puis avancée par le vendeur jusqu'à la remise au livreur (ou jusqu'à la livraison si le vendeur livre lui-même). Le statut est stocké dans `orders/{orderId}.status`.

```mermaid
stateDiagram-v2
    [*] --> created: le client valide le panier
    created --> pending_payment: paiement lancé
    pending_payment --> paid: webhook Stripe (paiement réussi)
    paid --> confirmed: vendeur « Accepter » (temps de préparation)
    paid --> canceled: vendeur « Refuser »
    confirmed --> preparing: vendeur « Commencer la préparation »
    preparing --> preparing: vendeur « Marquer prête » (readyAt)
    preparing --> out_for_delivery: livreur récupère / vendeur « Remettre »
    out_for_delivery --> delivered: livreur ou vendeur « Livrée »
    confirmed --> canceled: vendeur « Annuler »
    preparing --> canceled: vendeur « Annuler »
    canceled --> refunded: Cloud Function refundCanceledOrder
```

## Les statuts

| Statut | Signification | Vu par le vendeur comme |
| --- | --- | --- |
| `created`, `pending_payment` | Commande commencée, pas encore payée | « En attente de paiement » (n'apparaît pas dans les commandes en direct) |
| `paid` | Payée, en attente du vendeur | Nouvelle |
| `confirmed` | Acceptée, avec un temps de préparation | Acceptée |
| `preparing` sans `readyAt` | En préparation | En préparation |
| `preparing` avec `readyAt` | Prête, attend le livreur | Prête |
| `out_for_delivery` | En route vers le client | Sortie des colonnes (reste dans « Prête » si le vendeur livre lui-même) |
| `delivered` | Livrée | Terminée |
| `canceled` | Refusée ou annulée | Annulée |
| `refunded` | Remboursée sur Stripe après annulation | Annulée |

**« Prête » n'est pas un statut.** C'est `preparing` + le champ `readyAt`. Ce choix évite d'ajouter un statut que toutes les apps et les règles devraient connaître. La logique est dans `packages/core/seller-orders.ts` (`sellerOrderStage`, `sellerOrderActions`, `sellerOrderChange`) ; les écrans n'en ont pas de copie.

## Actions du vendeur

| Étape | Actions possibles |
| --- | --- |
| Nouvelle (`paid`) | Refuser, Accepter (temps de préparation : 10, 15, 25 ou 40 min ; 15 par défaut) |
| Acceptée (`confirmed`) | Annuler, Commencer la préparation |
| En préparation | Annuler, Marquer prête |
| Prête, livraison AoSell | Aucune : le livreur prend le relais |
| Prête, le vendeur livre | Remettre (passe en `out_for_delivery`) |
| En route, le vendeur livre | Livrée |
| Prête, retrait sur place | Marquer retirée (passe directement en `delivered`) |

Chaque changement de statut ajoute une ligne à `timeline` (avec le motif de refus s'il y en a un). Accepter enregistre `prepMinutes` et `estimatedReadyAt`.

## Livraison

Deux modes. Le vendeur choisit les modes qu'il propose (`seller_profiles.deliveryModes`) et le mode de chaque article ; la commande reprend celui du premier article du panier (`orders.deliveryMode`) :

- **`aosell`** : quand la commande entre en `preparing`, la Cloud Function `onOrderReadyForDelivery` propose la course au livreur disponible le plus proche (`courierId`, `courierAssignmentStatus: 'offered'`). Si le livreur refuse, elle propose au suivant.
- **`seller`** : le vendeur livre avec ses moyens, garde les frais de livraison et marque lui-même « Remise » puis « Livrée ».

Frais de livraison actuels : 4,50 € par commande (`CART_DELIVERY_FEE_CENTS` dans `apps/customer/src/lib/cart.ts`).

## Retrait chez le vendeur

Le vendeur active le retrait dans ses réglages : « Retrait sur place » (cuisinier), « À emporter » (restaurant) ou « Click & collect » (boutique). `sellerOffersPickup` dans `packages/core/fulfilment.ts` lit ces trois cases, et les règles font la même vérification.

- **Au panier**, le client choisit entre livraison et retrait. Le retrait est gratuit (`fulfilmentTotals`) ; la commande porte `fulfilment: 'pickup'`. L'adresse choisie sert seulement de coordonnées (nom, téléphone) pour le vendeur.
- **Adresse de retrait** : privée, dans `seller_profiles/{id}/private/pickup` (lisible par le vendeur et les admins). Une entreprise sans adresse de retrait utilise celle de son Impressum. Quand la commande passe en `paid`, la Cloud Function `attachPickupAddress` la copie dans `orders.pickupAddress` : le client la voit seulement après avoir payé. L'e-mail de confirmation la contient aussi.
- **Côté vendeur** : pas de livreur (`onOrderReadyForDelivery` ignore ces commandes). Quand le vendeur marque la commande prête, le client reçoit « prête à retirer » ; le vendeur la marque ensuite « retirée » (`markPickedUp`, `preparing` → `delivered`, autorisé par les règles seulement pour un retrait déjà prêt).

## Suivi du livreur en direct

Logique dans `packages/core/tracking.ts`.

- Pendant que la commande est `out_for_delivery` avec un livreur AoSell, l'écran Livraison de l'app livreurs (`useShareCourierPosition`) envoie la position du livreur dans `orders.courierPosition`, au plus toutes les 15 s et après un déplacement d'au moins 25 m. Seulement au premier plan : si le livreur ferme l'écran, la position n'est plus mise à jour. Le web utilise la géolocalisation du navigateur.
- Les règles n'acceptent cette écriture que du livreur assigné, pendant `out_for_delivery`, avec `at` = heure du serveur. Le vendeur ne peut pas la modifier.
- Le client voit le livreur sur la carte de sa commande ; une position de plus de 2 minutes n'est plus affichée.
- `clearCourierPosition` (Cloud Function) supprime la position dès que la commande quitte `out_for_delivery`. La position du profil livreur reste privée.

## Cartes

Une seule carte pour le web, iOS et Android : Leaflet avec les tuiles OpenStreetMap (`apps/customer/src/components/map`). La page de carte (`map-html.ts`) tourne dans une iframe sur le web et dans une WebView (`react-native-webview`) sur mobile. Leaflet est servi par le site lui-même (`apps/customer/public/vendor/leaflet-1.9.4`), jamais par un CDN tiers. Pas de Google Maps, donc pas de clé API.

Les serveurs de tuiles d'OpenStreetMap sont réservés à un usage léger : avant un vrai trafic, définir `EXPO_PUBLIC_MAP_TILE_URL` (et `EXPO_PUBLIC_MAP_ATTRIBUTION`) vers un fournisseur de tuiles ou un serveur à soi, puis mettre à jour la politique de confidentialité.

### Carte des vendeurs

Le vendeur se place lui-même sur la carte, depuis la page de sa boutique : il touche la carte ou utilise la position de son appareil (`seller-location-editor.tsx`). Le point est enregistré dans `seller_profiles/{id}.location`, qui est public. Un vendeur professionnel est placé à l'endroit exact. Un particulier est arrondi à une grille d'environ 500 m (`publicSellerLocation`, `packages/core/seller-location.ts`), pour qu'on ne retrouve pas son domicile. Les règles Firestore n'acceptent qu'un point `{lat, lng}` en Allemagne.

Les clients ouvrent la carte depuis la recherche (`/map`, filtrée par ville). Seuls les vendeurs publics et placés y apparaissent (`sellersOnMap`). Ce même point sert de départ pour proposer la course aux livreurs : un vendeur qui ne s'est pas placé ne reçoit pas de livreur.

## Précommande

Réglages du vendeur, dans son profil de cuisine (`SellerProfile.cook`, cuisiniers et restaurants) : mode de commande, délai minimum, heure limite du jour même, horaires, jours de fermeture, maximum de commandes par jour et par créneau. La logique est dans `packages/core/preorder.ts`.

| Mode | Au panier |
| --- | --- |
| `onDemand` (« Commande immédiate ») | Pas de choix d'heure, comme avant |
| `preorder` (« Sur précommande ») | Créneau obligatoire |
| `both` | « Dès que possible » quand la cuisine est ouverte, sinon un créneau |

- **Créneaux** de 30 minutes dans les horaires d'ouverture, à partir du délai minimum, sur 7 jours (`availableSlots`). Les heures sont celles de l'appareil, comme `isOpenAt` (Allemagne seulement pour l'instant).
- La commande porte `scheduledSlot` (`startsAt`, `endsAt`). Les règles vérifient que le créneau est dans le futur et à moins de 8 jours, et qu'aucune app ne le modifie ensuite.
- **Capacité** : `createPaymentIntent` compte les commandes payées du vendeur sur ce créneau et ce jour (fuseau Europe/Berlin) **avant** de prendre l'argent. Si c'est complet, le paiement est refusé (`slotFull` ou `dayFull`) et le client choisit un autre créneau. Requête sur l'index `orders (sellerId, scheduledSlot.startsAt)`.
- **Côté vendeur** : badge « Pour le … » sur la commande. En acceptant, `estimatedReadyAt` prend le début du créneau, pas « maintenant + temps de préparation ».
- Le créneau figure dans la commande du client et dans l'e-mail de confirmation.

## Argent

- **Commission AoSell vendeur : 15 %** des articles (`SELLER_COMMISSION_RATE`). Montant vendeur = articles − 15 %, plus les frais de livraison quand il livre lui-même (`sellerPayout`).
- **Commission livreur : 15 %** du total de la commande, calculée par `onOrderDelivered` à la livraison et ajoutée à `courier_profiles.totalEarnedCents`.
- **Virements** : pas encore dans l'app. Les vendeurs voient leurs ventes, pas leurs virements ; Stripe Connect est prévu plus tard. Les livreurs sont payés en dehors de l'app pour l'instant.

## Statistiques de ventes

`computeSalesStats` compte les commandes payées et non annulées (`paid` → `delivered`) sur le jour, la semaine (du lundi au dimanche) ou le mois, avec comparaison à la période précédente et les 5 meilleures ventes.

## Notifications

`sendOrderNotification` écrit une notification dans `notifications/{userId}/items` à chaque changement de statut. Le texte est dans la langue du compte (fr, en ou de). Quand la commande passe en `paid`, `sendOrderConfirmationEmail` envoie aussi une confirmation par e-mail ; le client peut ensuite se rétracter depuis la commande (voir [juridique.md](juridique.md#droit-de-rétractation)).
