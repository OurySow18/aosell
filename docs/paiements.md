# Paiements et remboursements

Les paiements passent par Stripe. Le montant est toujours lu côté serveur dans la commande ; le client ne choisit jamais ce qu'il paie. Un refus ou une annulation par le vendeur rembourse automatiquement le client.

## Payer une commande

1. Le client valide son panier : l'app crée `orders/{orderId}` en `created` / `pending_payment`, avec `totalAmountCents`.
2. L'app appelle la fonction `createPaymentIntent` (callable, secret `STRIPE_SECRET_KEY`). Elle relit la commande, vérifie que l'appelant en est l'acheteur, et crée le PaymentIntent pour `totalAmountCents`, avec `metadata.orderId`.
3. Le client paie dans la feuille de paiement Stripe.
4. Stripe appelle `stripeWebhook` (secrets `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET`, signature vérifiée) :
   - `payment_intent.succeeded` → commande `paid`, avec `paymentIntentId` ;
   - `payment_intent.payment_failed` → commande remise en `pending_payment`.

La collection `payments/` existe dans les règles (lecture par l'acheteur, le vendeur et les admins) mais aucune fonction n'y écrit pour l'instant : la source de vérité est la commande et le tableau de bord Stripe.

## Remboursement automatique

Décidé le 9 décembre 2026 : quand un vendeur refuse ou annule une commande déjà payée, le client est remboursé sans intervention.

La fonction `refundCanceledOrder` se déclenche quand une commande passe en `canceled` depuis un statut payé (`paid`, `confirmed`, `preparing`, `out_for_delivery`) :

1. Elle retrouve le paiement : `paymentIntentId` de la commande (vérifié contre `metadata.orderId`), sinon une recherche Stripe sur `metadata['orderId']` (commandes payées avant le 9 décembre 2026, qui n'ont pas `paymentIntentId`).
2. Elle crée un remboursement total avec la clé d'idempotence `refund-order-{orderId}` : Stripe ne remboursera jamais deux fois la même commande.
3. Elle passe la commande en `refunded`, avec `refundedAt` et une ligne dans `timeline`.

Une commande annulée sans paiement ne déclenche rien.

## Secrets

Les secrets ne sont jamais dans le code ni dans un `.env` commité :

```bash
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
```

Côté app client : `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` (clé publique) et `EXPO_PUBLIC_STRIPE_MERCHANT_IDENTIFIER` (Apple Pay).

Pour les tests, utiliser les clés Stripe de test et la carte 4242 4242 4242 4242.

## Limites actuelles

- Le total de la commande est calculé par l'app client au moment de la création. Les règles vérifient que ce sont des nombres entiers, pas qu'ils correspondent aux prix des articles. Un recalcul côté serveur est à faire (voir [decisions.md](decisions.md#points-ouverts)).
- Pas de virement automatique aux vendeurs ni aux livreurs (Stripe Connect prévu plus tard).
