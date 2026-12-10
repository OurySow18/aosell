import type { Locale } from '@/lib/i18n';

import { LEGAL_CONTACT_EMAIL as EMAIL, LEGAL_OPERATOR as OPERATOR, type LegalDocument } from './types';

// The English text is the original; French and German are translations of it.
// Change all three together.
export const TERMS_LAST_UPDATED = '2026-11-04';

export const TERMS: Record<Locale, LegalDocument> = {
  en: {
    eyebrow: 'Terms',
    title: 'Terms of service',
    updatedLabel: 'Last updated: {date}',
    sections: [
      {
        heading: '1. Acceptance of these terms',
        body: [
          `These terms govern your use of AoSell, a local delivery marketplace operated by ${OPERATOR}, connecting independent restaurants, shops, and individual cooks ("sellers") in Bremen, Germany with local customers ("buyers"). By creating an account or using the app, you agree to these terms. If you do not agree, do not use AoSell.`,
          `Contact: ${EMAIL}`,
        ],
      },
      {
        heading: '2. Who can use AoSell',
        body: [
          'You must be at least 16 years old and able to form a binding contract to create an account. You are responsible for the accuracy of the information you provide and for keeping your login credentials secure.',
          'Any signed-in user may act as both a buyer and a seller — for example, by publishing a home-cooked dish or product for sale. Publishing your first item automatically opens a lightweight seller profile; no separate application is required for individuals. Restaurants and shops may additionally complete a full seller onboarding for a verified storefront.',
        ],
      },
      {
        heading: '3. AoSell is a marketplace, not the seller',
        body: [
          'AoSell provides the platform that connects buyers and sellers, and facilitates ordering, payment, and (where applicable) delivery logistics. Each listing — a dish, product, or service — is created, priced, and fulfilled by the independent seller who posted it, not by AoSell.',
          'Sellers, not AoSell, are responsible for the accuracy of their listings, the quality, safety, and hygienic preparation of any food or product sold, compliance with applicable food-safety and business regulations, and fulfilling orders as described.',
          'AoSell does not inspect, certify, or guarantee any seller’s food-safety practices, licenses, or the quality of what they sell. If you have a food allergy or dietary restriction, confirm ingredients directly with the seller before ordering.',
        ],
      },
      {
        heading: '4. Orders and payments',
        body: [
          'When you place an order, you enter into a direct transaction with the seller; AoSell facilitates that transaction. Prices, delivery fees, and estimated timing are shown before you confirm an order.',
          'Payments are processed securely by Stripe, Inc. AoSell does not store your full card details.',
          'Cancellations and refunds are handled case by case between you and the seller, or through AoSell support if the seller is unresponsive. Once a seller has started preparing an order, cancellation may no longer be possible.',
          'Your statutory consumer rights under German and EU law (including, where applicable, the right of withdrawal) are not affected by these terms, except to the extent such rights do not apply to made-to-order perishable goods like freshly prepared food.',
        ],
      },
      {
        heading: '5. Content you post',
        body: [
          'AoSell lets you publish posts — photos, videos, captions, and comments — and link them to your shop or a listing, or simply share without selling anything. You keep ownership of what you post.',
          'By posting content, you grant AoSell a non-exclusive, worldwide, royalty-free license to host, display, and distribute it within the app and its promotional materials, for as long as the content remains posted (or as required to operate the service).',
          'You are solely responsible for what you post. Do not post content that is illegal, infringes someone else’s rights, is misleading about a product’s safety or ingredients, or violates these terms. AoSell may remove content or suspend accounts that violate this section.',
        ],
      },
      {
        heading: '6. Delivery',
        body: [
          'Depending on the seller, delivery is carried out by AoSell’s own delivery option, by the seller directly, or by pickup. Delivery times shown in the app are estimates, not guarantees. AoSell is not liable for delays caused by the seller, a courier, weather, or circumstances outside its reasonable control.',
        ],
      },
      {
        heading: '7. Account suspension and termination',
        body: [
          'You may delete your account at any time from the app. AoSell may suspend or terminate accounts that violate these terms, repeatedly cause unresolved disputes, or engage in fraudulent or unsafe activity.',
        ],
      },
      {
        heading: '8. Limitation of liability',
        body: [
          `To the maximum extent permitted by law, ${OPERATOR} and AoSell are not liable for indirect, incidental, or consequential damages arising from your use of the app, or from a transaction between a buyer and a seller. Nothing in these terms limits liability for intent, gross negligence, or harm to life, body, or health, where such a limitation would not be permitted under German law.`,
        ],
      },
      {
        heading: '9. Governing law',
        body: [
          'These terms are governed by German law. If you are a consumer habitually resident in another EU country, you also benefit from any mandatory consumer-protection provisions of that country’s law.',
        ],
      },
      {
        heading: '10. Changes to these terms',
        body: [
          'We may update these terms from time to time. We will update the "last updated" date above when we do. Continued use of AoSell after a change means you accept the updated terms.',
        ],
      },
    ],
  },
  fr: {
    eyebrow: 'Conditions',
    title: 'Conditions d’utilisation',
    updatedLabel: 'Dernière mise à jour : {date}',
    sections: [
      {
        heading: '1. Acceptation des conditions',
        body: [
          `Les présentes conditions régissent votre utilisation d’AoSell, une place de marché de livraison locale exploitée par ${OPERATOR}, qui met en relation des restaurants, des commerces et des cuisiniers indépendants (les « vendeurs ») de Brême (Allemagne) avec des clients locaux (les « acheteurs »). En créant un compte ou en utilisant l’application, vous acceptez ces conditions. Si vous ne les acceptez pas, n’utilisez pas AoSell.`,
          `Contact : ${EMAIL}`,
        ],
      },
      {
        heading: '2. Qui peut utiliser AoSell',
        body: [
          'Vous devez avoir au moins 16 ans et être en mesure de conclure un contrat valable pour créer un compte. Vous êtes responsable de l’exactitude des informations fournies et de la sécurité de vos identifiants de connexion.',
          'Tout utilisateur connecté peut être à la fois acheteur et vendeur, par exemple en publiant à la vente un plat fait maison ou un produit. La publication de votre premier article ouvre automatiquement un profil vendeur simplifié ; aucune demande séparée n’est nécessaire pour les particuliers. Les restaurants et les commerces peuvent en plus effectuer une inscription vendeur complète pour obtenir une boutique vérifiée.',
        ],
      },
      {
        heading: '3. AoSell est une place de marché, pas le vendeur',
        body: [
          'AoSell fournit la plateforme qui met en relation acheteurs et vendeurs et facilite la commande, le paiement et, le cas échéant, la logistique de livraison. Chaque article (plat, produit ou service) est créé, tarifé et fourni par le vendeur indépendant qui l’a publié, et non par AoSell.',
          'Ce sont les vendeurs, et non AoSell, qui sont responsables de l’exactitude de leurs fiches, de la qualité, de la sécurité et de la préparation hygiénique des aliments ou produits vendus, du respect des règles applicables en matière d’hygiène alimentaire et d’activité commerciale, et de l’exécution des commandes telles que décrites.',
          'AoSell n’inspecte, ne certifie ni ne garantit les pratiques d’hygiène, les autorisations d’un vendeur ou la qualité de ce qu’il vend. Si vous avez une allergie ou un régime alimentaire particulier, vérifiez les ingrédients directement auprès du vendeur avant de commander.',
        ],
      },
      {
        heading: '4. Commandes et paiements',
        body: [
          'Lorsque vous passez une commande, vous concluez une transaction directe avec le vendeur ; AoSell facilite cette transaction. Les prix, les frais de livraison et le délai estimé sont affichés avant la confirmation de la commande.',
          'Les paiements sont traités de façon sécurisée par Stripe, Inc. AoSell ne conserve pas vos données de carte complètes.',
          'Les annulations et remboursements sont traités au cas par cas entre vous et le vendeur, ou par le support AoSell si le vendeur ne répond pas. Une fois que le vendeur a commencé la préparation, l’annulation peut ne plus être possible.',
          'Vos droits légaux de consommateur en droit allemand et européen (y compris, le cas échéant, le droit de rétractation) ne sont pas affectés par ces conditions, sauf dans la mesure où ces droits ne s’appliquent pas aux biens périssables confectionnés à la demande, comme les plats fraîchement préparés.',
        ],
      },
      {
        heading: '5. Contenus que vous publiez',
        body: [
          'AoSell vous permet de publier des contenus (photos, vidéos, légendes et commentaires) et de les relier à votre boutique ou à un article, ou simplement de partager sans rien vendre. Vous restez propriétaire de ce que vous publiez.',
          'En publiant un contenu, vous accordez à AoSell une licence non exclusive, mondiale et gratuite pour l’héberger, l’afficher et le diffuser dans l’application et dans ses supports promotionnels, aussi longtemps que le contenu reste publié (ou dans la mesure nécessaire au fonctionnement du service).',
          'Vous êtes seul responsable de ce que vous publiez. Ne publiez pas de contenu illégal, portant atteinte aux droits d’autrui, trompeur sur la sécurité ou les ingrédients d’un produit, ou contraire à ces conditions. AoSell peut supprimer des contenus ou suspendre des comptes qui ne respectent pas cette section.',
        ],
      },
      {
        heading: '6. Livraison',
        body: [
          'Selon le vendeur, la livraison est assurée par l’option de livraison d’AoSell, directement par le vendeur, ou par retrait sur place. Les délais affichés dans l’application sont des estimations et non des garanties. AoSell n’est pas responsable des retards causés par le vendeur, un livreur, la météo ou des circonstances échappant à son contrôle raisonnable.',
        ],
      },
      {
        heading: '7. Suspension et résiliation du compte',
        body: [
          'Vous pouvez supprimer votre compte à tout moment depuis l’application. AoSell peut suspendre ou résilier les comptes qui ne respectent pas ces conditions, provoquent de façon répétée des litiges non résolus, ou se livrent à des activités frauduleuses ou dangereuses.',
        ],
      },
      {
        heading: '8. Limitation de responsabilité',
        body: [
          `Dans toute la mesure permise par la loi, ${OPERATOR} et AoSell ne sont pas responsables des dommages indirects, accessoires ou consécutifs résultant de votre utilisation de l’application ou d’une transaction entre un acheteur et un vendeur. Rien dans ces conditions ne limite la responsabilité en cas de faute intentionnelle, de négligence grave ou d’atteinte à la vie, au corps ou à la santé, lorsque le droit allemand n’autorise pas une telle limitation.`,
        ],
      },
      {
        heading: '9. Droit applicable',
        body: [
          'Ces conditions sont régies par le droit allemand. Si vous êtes un consommateur résidant habituellement dans un autre pays de l’UE, vous bénéficiez également des dispositions impératives de protection des consommateurs du droit de ce pays.',
        ],
      },
      {
        heading: '10. Modifications des conditions',
        body: [
          'Nous pouvons mettre à jour ces conditions de temps à autre. Nous modifions alors la date de « dernière mise à jour » ci-dessus. Continuer à utiliser AoSell après une modification vaut acceptation des conditions mises à jour.',
        ],
      },
    ],
  },
  de: {
    eyebrow: 'Nutzungsbedingungen',
    title: 'Nutzungsbedingungen',
    updatedLabel: 'Stand: {date}',
    sections: [
      {
        heading: '1. Geltung dieser Bedingungen',
        body: [
          `Diese Bedingungen regeln Ihre Nutzung von AoSell, einem lokalen Liefermarktplatz, betrieben von ${OPERATOR}, der unabhängige Restaurants, Geschäfte und private Köchinnen und Köche („Verkäufer“) in Bremen mit Kundinnen und Kunden vor Ort („Käufer“) verbindet. Mit dem Anlegen eines Kontos oder der Nutzung der App stimmen Sie diesen Bedingungen zu. Wenn Sie nicht zustimmen, nutzen Sie AoSell bitte nicht.`,
          `Kontakt: ${EMAIL}`,
        ],
      },
      {
        heading: '2. Wer AoSell nutzen kann',
        body: [
          'Sie müssen mindestens 16 Jahre alt und in der Lage sein, einen verbindlichen Vertrag zu schließen, um ein Konto anzulegen. Sie sind für die Richtigkeit Ihrer Angaben und die sichere Aufbewahrung Ihrer Zugangsdaten verantwortlich.',
          'Jede angemeldete Person kann sowohl kaufen als auch verkaufen – zum Beispiel, indem sie ein selbst gekochtes Gericht oder ein Produkt zum Verkauf anbietet. Mit dem ersten veröffentlichten Artikel wird automatisch ein einfaches Verkäuferprofil angelegt; für Privatpersonen ist keine gesonderte Bewerbung nötig. Restaurants und Geschäfte können zusätzlich eine vollständige Verkäuferanmeldung für einen verifizierten Shop durchlaufen.',
        ],
      },
      {
        heading: '3. AoSell ist ein Marktplatz, nicht der Verkäufer',
        body: [
          'AoSell stellt die Plattform bereit, die Käufer und Verkäufer verbindet, und unterstützt Bestellung, Zahlung und gegebenenfalls die Lieferlogistik. Jedes Angebot – ein Gericht, ein Produkt oder eine Dienstleistung – wird von dem unabhängigen Verkäufer erstellt, bepreist und erfüllt, der es veröffentlicht hat, nicht von AoSell.',
          'Für die Richtigkeit der Angebote, die Qualität, Sicherheit und hygienische Zubereitung der verkauften Lebensmittel oder Produkte, die Einhaltung der geltenden lebensmittel- und gewerberechtlichen Vorschriften sowie die ordnungsgemäße Ausführung der Bestellungen sind die Verkäufer verantwortlich, nicht AoSell.',
          'AoSell prüft, zertifiziert oder garantiert weder die Hygienepraxis noch die Genehmigungen eines Verkäufers oder die Qualität seiner Waren. Wenn Sie eine Lebensmittelallergie oder besondere Ernährungsbedürfnisse haben, klären Sie die Zutaten vor der Bestellung direkt mit dem Verkäufer.',
        ],
      },
      {
        heading: '4. Bestellungen und Zahlungen',
        body: [
          'Mit einer Bestellung schließen Sie ein Geschäft direkt mit dem Verkäufer ab; AoSell vermittelt dieses Geschäft. Preise, Liefergebühren und voraussichtliche Zeiten werden vor der Bestätigung der Bestellung angezeigt.',
          'Zahlungen werden sicher von Stripe, Inc. abgewickelt. AoSell speichert Ihre vollständigen Kartendaten nicht.',
          'Stornierungen und Erstattungen werden im Einzelfall zwischen Ihnen und dem Verkäufer geklärt oder über den AoSell-Support, wenn der Verkäufer nicht reagiert. Sobald der Verkäufer mit der Zubereitung begonnen hat, ist eine Stornierung unter Umständen nicht mehr möglich.',
          'Ihre gesetzlichen Verbraucherrechte nach deutschem und EU-Recht (einschließlich, soweit anwendbar, des Widerrufsrechts) bleiben von diesen Bedingungen unberührt, außer soweit diese Rechte für nach Kundenwunsch angefertigte, schnell verderbliche Waren wie frisch zubereitete Speisen nicht gelten.',
        ],
      },
      {
        heading: '5. Von Ihnen veröffentlichte Inhalte',
        body: [
          'Mit AoSell können Sie Beiträge veröffentlichen – Fotos, Videos, Bildunterschriften und Kommentare – und sie mit Ihrem Shop oder einem Angebot verknüpfen oder einfach etwas teilen, ohne zu verkaufen. Die Rechte an Ihren Inhalten bleiben bei Ihnen.',
          'Mit der Veröffentlichung räumen Sie AoSell ein nicht ausschließliches, weltweites, unentgeltliches Recht ein, die Inhalte in der App und in Werbematerialien zu speichern, anzuzeigen und zu verbreiten, solange sie veröffentlicht sind (oder soweit dies für den Betrieb des Dienstes erforderlich ist).',
          'Sie sind allein für Ihre Inhalte verantwortlich. Veröffentlichen Sie keine Inhalte, die rechtswidrig sind, Rechte Dritter verletzen, über die Sicherheit oder die Zutaten eines Produkts täuschen oder gegen diese Bedingungen verstoßen. AoSell kann Inhalte entfernen oder Konten sperren, die gegen diesen Abschnitt verstoßen.',
        ],
      },
      {
        heading: '6. Lieferung',
        body: [
          'Je nach Verkäufer erfolgt die Lieferung über die Lieferoption von AoSell, direkt durch den Verkäufer oder per Abholung. Die in der App angezeigten Lieferzeiten sind Schätzungen, keine Zusagen. AoSell haftet nicht für Verzögerungen, die durch den Verkäufer, einen Kurier, das Wetter oder Umstände außerhalb seines zumutbaren Einflusses verursacht werden.',
        ],
      },
      {
        heading: '7. Sperrung und Kündigung des Kontos',
        body: [
          'Sie können Ihr Konto jederzeit in der App löschen. AoSell kann Konten sperren oder kündigen, die gegen diese Bedingungen verstoßen, wiederholt ungelöste Streitfälle verursachen oder betrügerisch oder gefährdend handeln.',
        ],
      },
      {
        heading: '8. Haftungsbeschränkung',
        body: [
          `Soweit gesetzlich zulässig, haften ${OPERATOR} und AoSell nicht für mittelbare Schäden, Neben- oder Folgeschäden, die aus Ihrer Nutzung der App oder aus einem Geschäft zwischen Käufer und Verkäufer entstehen. Diese Bedingungen beschränken nicht die Haftung für Vorsatz, grobe Fahrlässigkeit oder die Verletzung von Leben, Körper oder Gesundheit, soweit eine solche Beschränkung nach deutschem Recht unzulässig wäre.`,
        ],
      },
      {
        heading: '9. Anwendbares Recht',
        body: [
          'Diese Bedingungen unterliegen deutschem Recht. Wenn Sie als Verbraucher Ihren gewöhnlichen Aufenthalt in einem anderen EU-Land haben, gelten zusätzlich die zwingenden Verbraucherschutzvorschriften dieses Landes.',
        ],
      },
      {
        heading: '10. Änderungen dieser Bedingungen',
        body: [
          'Wir können diese Bedingungen von Zeit zu Zeit aktualisieren und passen dann das oben angegebene Datum („Stand“) an. Wenn Sie AoSell nach einer Änderung weiter nutzen, akzeptieren Sie die aktualisierten Bedingungen.',
        ],
      },
    ],
  },
};
