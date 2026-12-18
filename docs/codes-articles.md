# Codes articles

Chaque article (plat ou produit) a un code public de 6 caractères, par exemple `DGT8MH`. Quelqu'un qui écrit ce code dans une publication crée un lien vers l'article ; on peut aussi le taper dans la recherche ou l'ouvrir par un lien direct.

## Format

- 6 caractères parmi `23456789ABCDEFGHJKMNPQRSTUVWXYZ` : pas de 0, O, 1, I ni L, qu'on confond à la lecture.
- Toujours au moins une lettre **et** un chiffre : un mot ordinaire (« BREMEN », « MERCI ») n'est jamais pris pour un code.
- Insensible à la casse quand on le tape (`dgt8mh` = `DGT8MH`) ; un `#` devant est accepté.
- Permanent : il ne change pas quand la fiche est modifiée, et il n'est jamais réutilisé.

Logique : `packages/core/listing-codes.ts`. La copie côté serveur est dans `functions/src/listing-codes.ts` ; les deux doivent garder le même alphabet.

## Attribution

C'est le serveur qui attribue les codes, pour garantir qu'ils sont uniques :

1. À chaque écriture d'un article, la Cloud Function `assignListingCodeOnWrite` vérifie s'il a un code.
2. Sinon, dans une transaction, elle tire un code, vérifie que `listing_codes/{code}` n'existe pas, le réserve (`listingId`, `sellerId`, `title`) et écrit `listings/{id}.shortCode`.
3. Si l'article a déjà un code et que son titre a changé, elle met à jour le titre dans `listing_codes`.

Un nouvel article a donc son code quelques secondes après sa création. Les règles Firestore interdisent à un client d'écrire `shortCode` ou `listing_codes` ; l'app client n'envoie jamais `shortCode` (le mapper le retire, la fusion à l'enregistrement le conserve).

**Articles créés avant le 9 décembre 2026** : lancer une fois le script de rattrapage (voir [deploiement.md](deploiement.md#codes-des-articles-existants)). Sans lui, un ancien article reçoit son code à sa prochaine modification.

## Slug

Le slug n'est jamais saisi par le vendeur : il est automatique et unique pour chaque plat ou produit.

- Article : nom + code en minuscules, par exemple `poulet-yassa-dgt8mh`. Le code étant unique, le slug l'est aussi, même si deux vendeurs donnent le même nom à leur plat.
- Juste après la création, avant que le serveur ait attribué le code, le slug provisoire utilise l'identifiant Firestore ; `assignListingCodeOnWrite` le remplace par la forme définitive et le recalcule quand le nom change.
- Plat du catalogue (`dishes`) : nom + identifiant Firestore ; les règles Firestore refusent tout autre slug.

Logique : `packages/core/slug.ts`, copie serveur `functions/src/slug.ts`.

## Où on le voit et où on l'utilise

| Endroit | Comportement |
| --- | --- |
| Fiche article (app client) | « Code DGT8MH » avec bouton Copier |
| Catalogue vendeur (app vendeurs et centre vendeur) | Code sous chaque article, sélectionnable |
| Texte d'une publication (fil, détail, reels) | Un code qui correspond à un article devient un lien vers sa fiche ; sinon il reste du texte |
| Formulaire de publication | Rappel « tapez le code d'un plat pour y renvoyer » |
| Recherche | Taper un code propose « Ouvrir « nom de l'article » » |
| Lien direct | `aosell://c/DGT8MH` ou `/c/DGT8MH` sur le web : ouvre la fiche, ou « Aucun plat ni produit n'a ce code » |

On peut citer l'article de n'importe quel vendeur. La résolution code → article (`ListingCodeRepository.resolve`) lit `listing_codes/{code}` et garde le résultat en mémoire pour la session. Un article hors ligne garde son code, mais sa fiche n'est pas visible par les clients.
