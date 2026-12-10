import type { Locale } from '@/lib/i18n';

import { LEGAL_CONTACT_EMAIL as EMAIL, LEGAL_OPERATOR as OPERATOR, type LegalDocument } from './types';

// Terms of use (AGB) for buyers, sellers and couriers, including what the
// P2B Regulation (EU) 2019/1150 asks for sellers and the Digital Services Act
// asks for moderation (Art. 14). The German text is the reference; English and
// French say the same. Change all three together, and bump TERMS_LAST_UPDATED:
// orders store the version the buyer accepted (Order.termsVersion).
export const TERMS_LAST_UPDATED = '2026-12-10';

export const TERMS: Record<Locale, LegalDocument> = {
  de: {
    eyebrow: 'Rechtliches',
    title: 'Nutzungsbedingungen (AGB)',
    updatedLabel: 'Stand: {date}',
    sections: [
      {
        heading: '1. Geltungsbereich und Anbieter',
        body: [
          `Diese Bedingungen gelten für die Nutzung der App und der Website AoSell. Betreiber ist ${OPERATOR} (Kontaktdaten im Impressum), nachfolgend „AoSell“.`,
          'AoSell ist ein Online-Marktplatz: Restaurants, Shops sowie Köchinnen und Köche („Anbieter“) bieten Speisen und Waren an, Kundinnen und Kunden bestellen sie, Kuriere liefern sie aus. Mit einem Konto kannst du bestellen und – nach Einrichtung eines Shops – verkaufen.',
          'Abweichende Bedingungen von Nutzern gelten nicht.',
        ],
      },
      {
        heading: '2. Konto',
        body: [
          'Für Bestellungen und das Verkaufen brauchst du ein Konto. Du musst mindestens 16 Jahre alt sein; Minderjährige brauchen für Bestellungen die Zustimmung ihrer Eltern. Deine Angaben müssen wahr sein, und deine Zugangsdaten musst du geheim halten.',
          'Du kannst dein Konto jederzeit in den Einstellungen löschen.',
        ],
      },
      {
        heading: '3. Vertragspartner beim Kauf',
        body: [
          'Kaufverträge über Speisen und Waren schließt du mit dem jeweiligen Anbieter, nicht mit AoSell. AoSell vermittelt die Bestellung, wickelt die Zahlung ab und organisiert auf Wunsch die Lieferung.',
          'Ob ein Anbieter gewerblich oder privat handelt, zeigen wir auf seiner Shop-Seite und im Warenkorb an, so wie der Anbieter es erklärt hat. Bei privaten Anbietern gelten die Verbraucherrechte nach EU-Recht (z. B. das Widerrufsrecht) nicht.',
          'Für die Beschaffenheit, Sicherheit, Kennzeichnung und Hygiene der Speisen und Waren ist der Anbieter verantwortlich.',
        ],
      },
      {
        heading: '4. Bestellung und Vertragsschluss',
        body: [
          'Die Darstellung von Speisen und Waren ist noch kein verbindliches Angebot. Du legst Artikel eines Anbieters in den Warenkorb, wählst die Lieferadresse und prüfst die Bestellung. Bis zum Absenden kannst du alle Angaben ändern oder den Vorgang abbrechen.',
          'Mit Klick auf „Zahlungspflichtig bestellen“ gibst du ein verbindliches Angebot an den Anbieter ab und bezahlst. Der Vertrag kommt zustande, wenn der Anbieter die Bestellung annimmt; du siehst das in der App. Lehnt der Anbieter ab oder storniert er, wird dir der volle Betrag automatisch erstattet.',
          'Nach der Zahlung erhältst du eine Bestellbestätigung per E-Mail mit allen Angaben, diesen Bedingungen und gegebenenfalls der Widerrufsbelehrung. Die Bestellung ist außerdem in deinem Konto gespeichert.',
          'Vertragssprachen sind Deutsch, Englisch und Französisch.',
        ],
      },
      {
        heading: '5. Preise und Zahlung',
        body: [
          'Es gelten die bei der Bestellung angezeigten Preise. Bei gewerblichen Anbietern enthalten sie die gesetzliche Umsatzsteuer, sofern der Anbieter nicht als Kleinunternehmer (§ 19 UStG) keine Umsatzsteuer berechnet; das zeigen wir an. Lieferkosten werden vor der Bestellung gesondert ausgewiesen.',
          'Die Zahlung erfolgt bei der Bestellung über den Zahlungsdienstleister Stripe mit den dort angebotenen Zahlungsarten.',
        ],
      },
      {
        heading: '6. Lieferung und Abholung',
        body: [
          'Je nach Anbieter liefert ein Kurier über AoSell, der Anbieter selbst, oder du holst ab. Angezeigte Zeiten sind Schätzungen. Bitte sei unter der angegebenen Adresse und Telefonnummer erreichbar.',
        ],
      },
      {
        heading: '7. Widerrufsrecht',
        body: [
          'Kaufst du als Verbraucher Waren bei einem gewerblichen Anbieter, hast du ein Widerrufsrecht von 14 Tagen. Einzelheiten stehen in der Widerrufsbelehrung. Du kannst direkt in der Bestellung über „Vertrag widerrufen“ widerrufen.',
          'Kein Widerrufsrecht besteht insbesondere bei frisch zubereiteten Speisen und schnell verderblichen Waren (§ 312g Abs. 2 Nr. 1 und 2 BGB) sowie bei Käufen von privaten Anbietern.',
        ],
      },
      {
        heading: '8. Mängel und Allergene',
        body: [
          'Bei Mängeln gelten gegenüber gewerblichen Anbietern die gesetzlichen Gewährleistungsrechte. Wende dich zuerst an den Anbieter; hilft er nicht, unterstützt dich der AoSell-Support.',
          'Anbieter müssen Zutaten und Allergene ihrer Speisen und Waren vor der Bestellung angeben. Die zum Bestellzeitpunkt angezeigten Angaben werden mit der Bestellung gespeichert. Bei schweren Allergien frage im Zweifel beim Anbieter nach.',
        ],
      },
      {
        heading: '9. Pflichten der Anbieter',
        body: [
          'Anbieter müssen alle für ihren Verkauf geltenden Vorschriften einhalten, insbesondere: Gewerbeanmeldung, Registrierung bei der Lebensmittelüberwachung, Belehrung nach § 43 IfSG, Lebensmittelhygiene, Lebensmittelinformationen nach der LMIV, Produktsicherheit, Preisangaben und Steuerrecht. Gewerbliche Anbieter müssen ein vollständiges Impressum hinterlegen.',
          'Anbieter erklären wahrheitsgemäß, ob sie gewerblich handeln. Wer regelmäßig und mit Gewinnerzielungsabsicht verkauft, handelt gewerblich.',
          'Der Verkauf von Alkohol und anderen altersbeschränkten Waren ist auf AoSell derzeit nicht erlaubt. Verboten sind außerdem Waren, deren Verkauf gesetzlich verboten ist, z. B. Kosmetik mit verbotenen Stoffen.',
          'Anbieter bearbeiten Widerrufe und Reklamationen ihrer Kunden nach den gesetzlichen Vorschriften.',
        ],
      },
      {
        heading: '10. Gebühren, Auszahlung und Ranking (für Anbieter)',
        body: [
          'AoSell erhält eine Provision von 15 % auf den Warenwert jeder ausgeführten Bestellung. Liefert der Anbieter selbst, behält er die Lieferkosten. Die Abrechnung ist im Verkäuferbereich einsehbar. Den Zeitpunkt und den Weg der Auszahlung teilt AoSell vor der ersten Auszahlung mit.',
          'Ranking: Suchergebnisse werden nach Übereinstimmung mit dem Suchbegriff und den gewählten Filtern (z. B. Stadt, Küche, Ernährungsweise) gefiltert und nach Aktualität sortiert, neueste zuerst. Der Feed zeigt die neuesten Beiträge zuerst. Es gibt keine bezahlten Platzierungen, und kein Anbieter wird bevorzugt.',
          'Änderungen dieser Bedingungen, die Anbieter betreffen, teilen wir mindestens 15 Tage vor Inkrafttreten mit (Art. 3 P2B-Verordnung). Anbieter können den Vertrag bis dahin kündigen.',
          `Beschwerden von Anbietern (Art. 11 P2B-Verordnung) richten sich an ${EMAIL}. Wir prüfen sie zügig und antworten schriftlich.`,
        ],
      },
      {
        heading: '11. Kuriere',
        body: [
          'Kuriere sehen vor der Annahme eines Auftrags die Abhol- und Lieferadresse und ihre Vergütung und können jeden Auftrag ablehnen. Kuriere müssen über die für ihre Tätigkeit nötigen Anmeldungen und Versicherungen verfügen. Die Einzelheiten der Zusammenarbeit regelt eine gesonderte Vereinbarung.',
        ],
      },
      {
        heading: '12. Inhalte von Nutzern',
        body: [
          'Du kannst Fotos, Videos, Texte und Kommentare veröffentlichen. Die Rechte daran bleiben bei dir. Du räumst AoSell ein einfaches, unentgeltliches Recht ein, diese Inhalte in der App, auf der Website und zur Darstellung deines Shops zu speichern, anzuzeigen und technisch anzupassen, solange sie veröffentlicht sind.',
          'Verboten sind rechtswidrige Inhalte, insbesondere Beleidigungen, Hassrede, Gewalt, Verletzungen von Urheber-, Marken- oder Persönlichkeitsrechten, irreführende Angaben zu Speisen und Waren sowie Werbung für Verkäufe außerhalb von AoSell.',
        ],
      },
      {
        heading: '13. Meldungen und Moderation (Art. 14 DSA)',
        body: [
          'Jeder kann Inhalte, Artikel und Shops über „Melden“ anzeigen. Meldungen werden von Menschen geprüft; automatisierte Entscheidungen setzen wir nicht ein. Wir bestätigen den Eingang und teilen das Ergebnis mit.',
          'Mögliche Maßnahmen bei Verstößen gegen das Gesetz oder diese Bedingungen: Entfernen oder Sperren von Inhalten, Ausblenden von Artikeln, vorübergehende oder dauerhafte Sperrung des Kontos oder Shops. Wir berücksichtigen dabei die Schwere des Verstoßes und die Grundrechte aller Beteiligten.',
          `Betroffene erhalten eine Begründung (Art. 17 DSA). Gegen eine Entscheidung kannst du innerhalb von sechs Monaten unter ${EMAIL} widersprechen; wir prüfen sie dann erneut. Außerdem steht dir der Weg zu einer zertifizierten außergerichtlichen Streitbeilegungsstelle (Art. 21 DSA) und zu den Gerichten offen.`,
        ],
      },
      {
        heading: '14. Sperrung und Kündigung',
        body: [
          'Bei Verstößen gegen das Gesetz oder diese Bedingungen, bei Betrug oder wiederholten berechtigten Beschwerden können wir Konten und Shops sperren. Wir teilen die Gründe mit. Die vollständige Beendigung der Zusammenarbeit mit einem Anbieter kündigen wir mindestens 30 Tage vorher an, außer wir sind gesetzlich zu einer sofortigen Beendigung verpflichtet oder der Anbieter hat wiederholt gegen diese Bedingungen verstoßen (Art. 4 P2B-Verordnung).',
          'Du kannst die Nutzung jederzeit beenden, indem du dein Konto löschst. Laufende Bestellungen bleiben davon unberührt.',
        ],
      },
      {
        heading: '15. Haftung',
        body: [
          'AoSell haftet unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit, nach dem Produkthaftungsgesetz und im Umfang einer übernommenen Garantie.',
          'Bei leichter Fahrlässigkeit haftet AoSell nur bei Verletzung einer wesentlichen Vertragspflicht, deren Erfüllung die ordnungsgemäße Durchführung des Vertrags überhaupt erst ermöglicht und auf deren Einhaltung du regelmäßig vertrauen darfst, und dann begrenzt auf den vorhersehbaren, vertragstypischen Schaden.',
          'Für die Speisen und Waren der Anbieter haftet der jeweilige Anbieter als Vertragspartner.',
        ],
      },
      {
        heading: '16. Streitbeilegung',
        body: ['AoSell ist nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.'],
      },
      {
        heading: '17. Änderungen dieser Bedingungen',
        body: [
          'Wir können diese Bedingungen mit Wirkung für die Zukunft ändern, wenn sich die Rechtslage oder unser Dienst ändert. Wir informieren dich vorher in der App oder per E-Mail. Für Bestellungen gilt immer die Fassung, die du bei der Bestellung akzeptiert hast. Bist du mit einer Änderung nicht einverstanden, kannst du dein Konto löschen.',
        ],
      },
      {
        heading: '18. Schlussbestimmungen',
        body: [
          'Es gilt deutsches Recht unter Ausschluss des UN-Kaufrechts. Bist du Verbraucher mit gewöhnlichem Aufenthalt in einem anderen EU-Staat, bleiben die zwingenden Verbraucherschutzvorschriften dieses Staates unberührt.',
          'Für Kaufleute ist Gerichtsstand der Sitz des Betreibers. Sollte eine Bestimmung unwirksam sein, bleiben die übrigen wirksam.',
        ],
      },
    ],
  },
  en: {
    eyebrow: 'Legal',
    title: 'Terms of use',
    updatedLabel: 'Last updated: {date}',
    sections: [
      {
        heading: '1. Scope and provider',
        body: [
          `These terms apply to the use of the AoSell app and website. The operator is ${OPERATOR} (contact details in the legal notice), “AoSell”.`,
          'AoSell is an online marketplace: restaurants, shops and home cooks (“sellers”) offer meals and goods, customers order them and couriers deliver them. With one account you can order and — once you set up a shop — sell.',
          'Users’ own conflicting terms do not apply.',
        ],
      },
      {
        heading: '2. Account',
        body: [
          'You need an account to order and to sell. You must be at least 16; minors need their parents’ consent to order. Your information must be true and you must keep your login details secret.',
          'You can delete your account at any time in the settings.',
        ],
      },
      {
        heading: '3. Contracting party when you buy',
        body: [
          'Contracts for meals and goods are concluded with the seller, not with AoSell. AoSell arranges the order, handles the payment and organises the delivery where offered.',
          'We show on the shop page and in the cart whether a seller acts as a business or privately, as the seller declared. EU consumer rights (e.g. the right of withdrawal) do not apply to private sellers.',
          'The seller is responsible for the quality, safety, labelling and hygiene of meals and goods.',
        ],
      },
      {
        heading: '4. Ordering and conclusion of contract',
        body: [
          'Meals and goods shown in the app are not yet a binding offer. You add a seller’s items to the cart, choose the delivery address and review the order. Until you send it you can change everything or cancel.',
          'By clicking “Order with obligation to pay” you make a binding offer to the seller and pay. The contract is concluded when the seller accepts the order, which you see in the app. If the seller refuses or cancels, the full amount is refunded automatically.',
          'After payment you receive an order confirmation by e-mail with all details, these terms and, where applicable, the withdrawal policy. The order is also saved in your account.',
          'The contract languages are German, English and French.',
        ],
      },
      {
        heading: '5. Prices and payment',
        body: [
          'The prices shown when ordering apply. For business sellers they include statutory VAT unless the seller, as a small business (§ 19 UStG), charges no VAT, which we show. Delivery costs are shown separately before you order.',
          'Payment is made when ordering through the payment provider Stripe, with the payment methods offered there.',
        ],
      },
      {
        heading: '6. Delivery and pickup',
        body: [
          'Depending on the seller, a courier delivers through AoSell, the seller delivers, or you pick up. Times shown are estimates. Please be reachable at the address and phone number given.',
        ],
      },
      {
        heading: '7. Right of withdrawal',
        body: [
          'If you buy goods as a consumer from a business seller, you have a 14-day right of withdrawal. Details are in the withdrawal policy. You can withdraw directly in the order with “Withdraw from contract”.',
          'There is no right of withdrawal in particular for freshly prepared meals and perishable goods (§ 312g (2) no. 1 and 2 BGB), nor for purchases from private sellers.',
        ],
      },
      {
        heading: '8. Defects and allergens',
        body: [
          'For defects, the statutory warranty rights apply against business sellers. Contact the seller first; if they do not help, AoSell support will.',
          'Sellers must state the ingredients and allergens of their meals and goods before you order. The information shown when you order is saved with the order. If you have a severe allergy and are unsure, ask the seller.',
        ],
      },
      {
        heading: '9. Sellers’ obligations',
        body: [
          'Sellers must comply with all rules applying to their sales, in particular: trade registration, food business registration, infection-protection briefing (§ 43 IfSG), food hygiene, food information under the EU Food Information Regulation, product safety, price indication and tax law. Business sellers must publish a complete legal notice.',
          'Sellers declare truthfully whether they act as a business. Anyone selling regularly with a view to profit acts as a business.',
          'Selling alcohol and other age-restricted goods on AoSell is currently not allowed. Goods whose sale is prohibited by law, e.g. cosmetics with banned substances, are also prohibited.',
          'Sellers handle their customers’ withdrawals and complaints as required by law.',
        ],
      },
      {
        heading: '10. Fees, payouts and ranking (for sellers)',
        body: [
          'AoSell receives a commission of 15 % of the value of the goods of each completed order. Sellers who deliver themselves keep the delivery fee. The statement is available in the seller area. AoSell tells you the timing and method of payouts before the first payout.',
          'Ranking: search results are filtered by the search term and the filters chosen (e.g. city, cuisine, diet) and sorted by date, newest first. The feed shows the newest posts first. There are no paid placements and no seller is favoured.',
          'Changes to these terms affecting sellers are notified at least 15 days before they take effect (Art. 3 P2B Regulation). Sellers may terminate the contract until then.',
          `Sellers’ complaints (Art. 11 P2B Regulation) go to ${EMAIL}. We handle them swiftly and reply in writing.`,
        ],
      },
      {
        heading: '11. Couriers',
        body: [
          'Before accepting a job, couriers see the pickup and delivery address and their pay, and can decline any job. Couriers must hold the registrations and insurance their activity requires. A separate agreement sets out the details of the cooperation.',
        ],
      },
      {
        heading: '12. User content',
        body: [
          'You can publish photos, videos, texts and comments. You keep the rights to them. You grant AoSell a simple, free right to store, display and technically adapt this content in the app, on the website and to present your shop, for as long as it is published.',
          'Illegal content is prohibited, in particular insults, hate speech, violence, infringements of copyright, trademark or personality rights, misleading claims about meals and goods, and advertising for sales outside AoSell.',
        ],
      },
      {
        heading: '13. Reports and moderation (Art. 14 DSA)',
        body: [
          'Anyone can report content, items and shops with “Report”. Reports are reviewed by people; we do not use automated decisions. We confirm receipt and tell you the outcome.',
          'Possible measures for breaches of the law or these terms: removing or disabling content, hiding items, suspending an account or shop temporarily or permanently. We take into account the seriousness of the breach and everyone’s fundamental rights.',
          `Those affected receive a statement of reasons (Art. 17 DSA). You can object to a decision within six months at ${EMAIL}; we will then review it again. You may also turn to a certified out-of-court dispute settlement body (Art. 21 DSA) or to the courts.`,
        ],
      },
      {
        heading: '14. Suspension and termination',
        body: [
          'We may suspend accounts and shops for breaches of the law or these terms, fraud or repeated justified complaints, and tell you the reasons. We give at least 30 days’ notice before ending the cooperation with a seller entirely, unless the law requires immediate termination or the seller has repeatedly breached these terms (Art. 4 P2B Regulation).',
          'You can stop using AoSell at any time by deleting your account. Orders in progress are not affected.',
        ],
      },
      {
        heading: '15. Liability',
        body: [
          'AoSell is liable without limitation for intent and gross negligence, for injury to life, body or health, under the Product Liability Act and to the extent of any guarantee given.',
          'For slight negligence, AoSell is liable only for breach of an essential contractual obligation — one whose fulfilment makes the proper performance of the contract possible and on which you may regularly rely — and then limited to the foreseeable damage typical for the contract.',
          'The seller, as your contracting party, is liable for their meals and goods.',
        ],
      },
      {
        heading: '16. Dispute resolution',
        body: ['AoSell is neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.'],
      },
      {
        heading: '17. Changes to these terms',
        body: [
          'We may change these terms for the future when the law or our service changes. We tell you in advance in the app or by e-mail. Orders are always governed by the version you accepted when ordering. If you do not agree with a change, you can delete your account.',
        ],
      },
      {
        heading: '18. Final provisions',
        body: [
          'German law applies, excluding the UN Convention on Contracts for the International Sale of Goods. If you are a consumer habitually resident in another EU country, the mandatory consumer protection rules of that country remain unaffected.',
          'For merchants, the place of jurisdiction is the operator’s seat. If a provision is invalid, the others remain valid.',
        ],
      },
    ],
  },
  fr: {
    eyebrow: 'Informations légales',
    title: 'Conditions d’utilisation',
    updatedLabel: 'Mise à jour : {date}',
    sections: [
      {
        heading: '1. Champ d’application et exploitant',
        body: [
          `Ces conditions s’appliquent à l’utilisation de l’app et du site AoSell. L’exploitant est ${OPERATOR} (coordonnées dans les mentions légales), ci-après « AoSell ».`,
          'AoSell est une place de marché en ligne : des restaurants, boutiques et cuisiniers (« vendeurs ») proposent des plats et produits, des clients les commandent et des livreurs les livrent. Avec un seul compte, vous pouvez commander et, après avoir créé une boutique, vendre.',
          'Les conditions propres des utilisateurs ne s’appliquent pas.',
        ],
      },
      {
        heading: '2. Compte',
        body: [
          'Un compte est nécessaire pour commander et vendre. Vous devez avoir au moins 16 ans ; les mineurs ont besoin de l’accord de leurs parents pour commander. Vos informations doivent être exactes et vos identifiants doivent rester secrets.',
          'Vous pouvez supprimer votre compte à tout moment dans les réglages.',
        ],
      },
      {
        heading: '3. Votre cocontractant',
        body: [
          'Les contrats portant sur les plats et produits sont conclus avec le vendeur, pas avec AoSell. AoSell transmet la commande, gère le paiement et organise la livraison lorsqu’elle est proposée.',
          'Nous indiquons sur la page de la boutique et dans le panier si le vendeur agit en professionnel ou en particulier, selon sa déclaration. Les droits du consommateur de l’UE (par exemple le droit de rétractation) ne s’appliquent pas aux vendeurs particuliers.',
          'Le vendeur est responsable de la qualité, de la sécurité, de l’étiquetage et de l’hygiène des plats et produits.',
        ],
      },
      {
        heading: '4. Commande et conclusion du contrat',
        body: [
          'La présentation des plats et produits ne constitue pas encore une offre ferme. Vous ajoutez les articles d’un vendeur au panier, choisissez l’adresse de livraison et vérifiez la commande. Jusqu’à l’envoi, vous pouvez tout modifier ou annuler.',
          'En cliquant sur « Commander avec obligation de paiement », vous faites une offre ferme au vendeur et payez. Le contrat est conclu lorsque le vendeur accepte la commande, ce que vous voyez dans l’app. Si le vendeur refuse ou annule, le montant total est remboursé automatiquement.',
          'Après le paiement, vous recevez par e-mail une confirmation de commande avec tous les détails, ces conditions et, le cas échéant, l’information sur la rétractation. La commande est aussi enregistrée dans votre compte.',
          'Les langues du contrat sont l’allemand, l’anglais et le français.',
        ],
      },
      {
        heading: '5. Prix et paiement',
        body: [
          'Les prix affichés lors de la commande s’appliquent. Chez les vendeurs professionnels, ils incluent la TVA légale, sauf si le vendeur, en tant que petite entreprise (§ 19 UStG), ne facture pas de TVA, ce que nous indiquons. Les frais de livraison sont indiqués séparément avant la commande.',
          'Le paiement s’effectue lors de la commande via le prestataire de paiement Stripe, avec les moyens de paiement proposés.',
        ],
      },
      {
        heading: '6. Livraison et retrait',
        body: [
          'Selon le vendeur, un livreur livre via AoSell, le vendeur livre lui-même, ou vous retirez la commande. Les délais affichés sont des estimations. Merci d’être joignable à l’adresse et au numéro indiqués.',
        ],
      },
      {
        heading: '7. Droit de rétractation',
        body: [
          'Si vous achetez des biens en tant que consommateur à un vendeur professionnel, vous disposez d’un droit de rétractation de 14 jours. Les détails figurent dans l’information sur la rétractation. Vous pouvez vous rétracter directement depuis la commande avec « Se rétracter du contrat ».',
          'Il n’y a pas de droit de rétractation notamment pour les plats fraîchement préparés et les biens périssables (§ 312g al. 2 n° 1 et 2 BGB), ni pour les achats auprès de particuliers.',
        ],
      },
      {
        heading: '8. Défauts et allergènes',
        body: [
          'En cas de défaut, les garanties légales s’appliquent envers les vendeurs professionnels. Contactez d’abord le vendeur ; s’il n’aide pas, le support AoSell vous accompagne.',
          'Les vendeurs doivent indiquer les ingrédients et allergènes de leurs plats et produits avant la commande. Les informations affichées au moment de la commande sont enregistrées avec celle-ci. En cas d’allergie grave et de doute, demandez au vendeur.',
        ],
      },
      {
        heading: '9. Obligations des vendeurs',
        body: [
          'Les vendeurs doivent respecter toutes les règles applicables à leurs ventes, notamment : déclaration d’activité, enregistrement sanitaire, attestation § 43 IfSG, hygiène alimentaire, informations sur les denrées (règlement INCO/LMIV), sécurité des produits, indication des prix et droit fiscal. Les vendeurs professionnels doivent publier des mentions légales complètes.',
          'Les vendeurs déclarent honnêtement s’ils agissent en professionnels. Quiconque vend régulièrement dans un but lucratif agit en professionnel.',
          'La vente d’alcool et d’autres produits soumis à une limite d’âge n’est pas autorisée sur AoSell pour le moment. Les produits dont la vente est interdite par la loi, par exemple des cosmétiques contenant des substances interdites, sont également interdits.',
          'Les vendeurs traitent les rétractations et réclamations de leurs clients conformément à la loi.',
        ],
      },
      {
        heading: '10. Frais, versements et classement (pour les vendeurs)',
        body: [
          'AoSell perçoit une commission de 15 % sur la valeur des marchandises de chaque commande exécutée. Le vendeur qui livre lui-même conserve les frais de livraison. Le décompte est consultable dans l’espace vendeur. AoSell communique le calendrier et le mode de versement avant le premier versement.',
          'Classement : les résultats de recherche sont filtrés selon le terme recherché et les filtres choisis (ville, cuisine, régime…) et triés par date, les plus récents d’abord. Le fil affiche d’abord les publications les plus récentes. Il n’y a pas de placement payant et aucun vendeur n’est favorisé.',
          'Les modifications de ces conditions concernant les vendeurs sont notifiées au moins 15 jours avant leur entrée en vigueur (art. 3 du règlement P2B). Les vendeurs peuvent résilier le contrat d’ici là.',
          `Les réclamations des vendeurs (art. 11 du règlement P2B) sont à adresser à ${EMAIL}. Nous les traitons rapidement et répondons par écrit.`,
        ],
      },
      {
        heading: '11. Livreurs',
        body: [
          'Avant d’accepter une course, les livreurs voient l’adresse de retrait, l’adresse de livraison et leur rémunération, et peuvent refuser toute course. Les livreurs doivent disposer des déclarations et assurances nécessaires à leur activité. Un accord séparé précise les modalités de la collaboration.',
        ],
      },
      {
        heading: '12. Contenus des utilisateurs',
        body: [
          'Vous pouvez publier des photos, vidéos, textes et commentaires. Vous en conservez les droits. Vous accordez à AoSell un droit simple et gratuit de stocker, afficher et adapter techniquement ces contenus dans l’app, sur le site et pour présenter votre boutique, tant qu’ils sont publiés.',
          'Les contenus illicites sont interdits, notamment les insultes, discours de haine, violences, atteintes aux droits d’auteur, aux marques ou à la personnalité, les allégations trompeuses sur les plats et produits et la publicité pour des ventes hors d’AoSell.',
        ],
      },
      {
        heading: '13. Signalements et modération (art. 14 DSA)',
        body: [
          'Chacun peut signaler des contenus, articles et boutiques avec « Signaler ». Les signalements sont examinés par des personnes ; nous n’utilisons pas de décisions automatisées. Nous accusons réception et communiquons le résultat.',
          'Mesures possibles en cas d’infraction à la loi ou à ces conditions : retrait ou blocage de contenus, masquage d’articles, suspension temporaire ou définitive du compte ou de la boutique. Nous tenons compte de la gravité de l’infraction et des droits fondamentaux de chacun.',
          `Les personnes concernées reçoivent un exposé des motifs (art. 17 DSA). Vous pouvez contester une décision dans un délai de six mois à ${EMAIL} ; nous la réexaminerons alors. Vous pouvez aussi saisir un organisme certifié de règlement extrajudiciaire des litiges (art. 21 DSA) ou les tribunaux.`,
        ],
      },
      {
        heading: '14. Suspension et résiliation',
        body: [
          'Nous pouvons suspendre des comptes et boutiques en cas d’infraction à la loi ou à ces conditions, de fraude ou de plaintes justifiées répétées, et nous en indiquons les motifs. Nous annonçons au moins 30 jours à l’avance la fin complète de la collaboration avec un vendeur, sauf obligation légale de résiliation immédiate ou infractions répétées à ces conditions (art. 4 du règlement P2B).',
          'Vous pouvez cesser d’utiliser AoSell à tout moment en supprimant votre compte. Les commandes en cours ne sont pas concernées.',
        ],
      },
      {
        heading: '15. Responsabilité',
        body: [
          'AoSell est responsable sans limite en cas de faute intentionnelle ou de négligence grave, d’atteinte à la vie, au corps ou à la santé, en vertu de la loi sur la responsabilité du fait des produits et dans la mesure d’une garantie donnée.',
          'En cas de négligence légère, AoSell n’est responsable qu’en cas de manquement à une obligation contractuelle essentielle — dont l’exécution permet la bonne exécution du contrat et sur le respect de laquelle vous pouvez légitimement compter — et dans la limite du dommage prévisible et typique du contrat.',
          'Le vendeur, votre cocontractant, est responsable de ses plats et produits.',
        ],
      },
      {
        heading: '16. Règlement des litiges',
        body: ['AoSell n’est ni disposé ni tenu à participer à une procédure de règlement des litiges devant un organisme de médiation de la consommation.'],
      },
      {
        heading: '17. Modification des conditions',
        body: [
          'Nous pouvons modifier ces conditions pour l’avenir lorsque la loi ou notre service évolue. Nous vous en informons à l’avance dans l’app ou par e-mail. Une commande est toujours régie par la version acceptée au moment de la commande. Si vous n’êtes pas d’accord avec une modification, vous pouvez supprimer votre compte.',
        ],
      },
      {
        heading: '18. Dispositions finales',
        body: [
          'Le droit allemand s’applique, à l’exclusion de la Convention des Nations unies sur la vente internationale de marchandises. Si vous êtes un consommateur résidant habituellement dans un autre État de l’UE, les règles impératives de protection des consommateurs de cet État restent applicables.',
          'Pour les commerçants, le tribunal compétent est celui du siège de l’exploitant. Si une disposition est invalide, les autres restent valables.',
        ],
      },
    ],
  },
};
