import type { Locale } from '@/lib/i18n';

import { LEGAL_CONTACT_EMAIL as EMAIL, LEGAL_OPERATOR as OPERATOR, type LegalDocument } from './types';

// The English text is the original; French and German are translations of it.
// Change all three together.
export const PRIVACY_LAST_UPDATED = '2026-09-30';

export const PRIVACY: Record<Locale, LegalDocument> = {
  en: {
    eyebrow: 'Privacy',
    title: 'Privacy policy',
    updatedLabel: 'Last updated: {date}',
    sections: [
      {
        heading: '1. Who we are',
        body: [
          `AoSell ("we", "us", "our") is a local delivery marketplace operated by ${OPERATOR}, connecting independent restaurants and shops in Bremen, Germany with local customers. This policy explains what personal data AoSell collects through its mobile app and website, why, and what rights you have over it.`,
          `Contact: ${EMAIL}`,
        ],
      },
      {
        heading: '2. What data we collect',
        body: [
          'Account data: name, email address, and password (stored in hashed form by our authentication provider). If you sign in with Apple or Google, we receive your name and email from that provider instead of a password.',
          'Delivery data: delivery address, postal code, city, and phone number, used to fulfill your orders.',
          'Order data: items ordered, order status, and order history.',
          'Payment data: payments are processed by Stripe, Inc. We never see or store your full card number — Stripe shares with us only a payment confirmation and the last digits of your card for your own order history.',
          'Content you choose to share: if you use the social feed, we store the photos, videos, comments, likes, and follows you post or interact with. Sellers additionally provide a business name, description, and product listings.',
          'Technical data: basic app diagnostics (e.g. crash reports) needed to keep the service running reliably.',
        ],
      },
      {
        heading: '3. How we use your data',
        body: [
          'To create and manage your account, and let you sign in.',
          'To process and deliver your orders, including sharing your delivery address and phone number with the seller fulfilling your order, and with the courier when applicable.',
          'To process payments securely through Stripe.',
          'To operate the social feed and seller tools you choose to use.',
          'To communicate with you about your orders or account.',
          'To maintain the security and reliability of the service.',
        ],
      },
      {
        heading: '4. Who we share data with',
        body: [
          'Sellers and couriers, limited to what is needed to fulfill an order (name, delivery address, phone number, order contents).',
          'Google Firebase (Google Ireland Ltd.), which hosts our database, file storage, authentication, and backend functions.',
          'Stripe, Inc., which processes payments on our behalf.',
          'Apple and Google, only if you choose to sign in with Apple or Google — they authenticate your identity to us; we do not share your AoSell data back with them beyond what their sign-in SDK requires to function.',
          'We do not sell your personal data to third parties, and we do not share it for third-party advertising.',
        ],
      },
      {
        heading: '5. Data retention',
        body: [
          'We keep account and order data for as long as your account is active, and afterward only as needed to meet legal obligations (e.g. tax and accounting records) or to resolve disputes. You can request deletion of your account at any time (see Section 6).',
        ],
      },
      {
        heading: '6. Your rights',
        body: [
          'If you are located in the European Economic Area, you have the right, under the GDPR, to access, correct, export, or delete your personal data, and to object to or restrict certain processing. To exercise any of these rights, contact us at the email address above. We will respond within the timeframes required by applicable law.',
          'You may also lodge a complaint with your local data protection authority.',
        ],
      },
      {
        heading: '7. Children',
        body: ['AoSell is not directed at children, and we do not knowingly collect personal data from children under 16.'],
      },
      {
        heading: '8. Changes to this policy',
        body: [
          'We may update this policy from time to time. We will update the "last updated" date above when we do. Continued use of AoSell after a change means you accept the updated policy.',
        ],
      },
    ],
  },
  fr: {
    eyebrow: 'Confidentialité',
    title: 'Politique de confidentialité',
    updatedLabel: 'Dernière mise à jour : {date}',
    sections: [
      {
        heading: '1. Qui sommes-nous',
        body: [
          `AoSell (« nous ») est une place de marché de livraison locale exploitée par ${OPERATOR}, qui met en relation des restaurants et des commerces indépendants de Brême (Allemagne) avec des clients locaux. Cette politique explique quelles données personnelles AoSell collecte via son application mobile et son site web, pourquoi, et quels droits vous avez sur ces données.`,
          `Contact : ${EMAIL}`,
        ],
      },
      {
        heading: '2. Les données que nous collectons',
        body: [
          'Données de compte : nom, adresse e-mail et mot de passe (conservé sous forme chiffrée par notre prestataire d’authentification). Si vous vous connectez avec Apple ou Google, nous recevons votre nom et votre e-mail de ce prestataire à la place d’un mot de passe.',
          'Données de livraison : adresse de livraison, code postal, ville et numéro de téléphone, utilisés pour exécuter vos commandes.',
          'Données de commande : articles commandés, statut de la commande et historique des commandes.',
          'Données de paiement : les paiements sont traités par Stripe, Inc. Nous ne voyons ni ne conservons jamais votre numéro de carte complet : Stripe nous transmet seulement une confirmation de paiement et les derniers chiffres de votre carte pour votre propre historique de commandes.',
          'Contenus que vous choisissez de partager : si vous utilisez le fil social, nous conservons les photos, vidéos, commentaires, mentions « j’aime » et abonnements que vous publiez ou avec lesquels vous interagissez. Les vendeurs fournissent en plus un nom commercial, une description et des fiches articles.',
          'Données techniques : diagnostics de base de l’application (par ex. rapports de plantage) nécessaires au bon fonctionnement du service.',
        ],
      },
      {
        heading: '3. Comment nous utilisons vos données',
        body: [
          'Pour créer et gérer votre compte, et vous permettre de vous connecter.',
          'Pour traiter et livrer vos commandes, y compris en transmettant votre adresse de livraison et votre numéro de téléphone au vendeur qui exécute votre commande, et au livreur le cas échéant.',
          'Pour traiter les paiements de façon sécurisée via Stripe.',
          'Pour faire fonctionner le fil social et les outils vendeurs que vous choisissez d’utiliser.',
          'Pour communiquer avec vous au sujet de vos commandes ou de votre compte.',
          'Pour assurer la sécurité et la fiabilité du service.',
        ],
      },
      {
        heading: '4. Avec qui nous partageons vos données',
        body: [
          'Les vendeurs et les livreurs, dans la limite de ce qui est nécessaire pour exécuter une commande (nom, adresse de livraison, numéro de téléphone, contenu de la commande).',
          'Google Firebase (Google Ireland Ltd.), qui héberge notre base de données, le stockage des fichiers, l’authentification et nos fonctions serveur.',
          'Stripe, Inc., qui traite les paiements pour notre compte.',
          'Apple et Google, uniquement si vous choisissez de vous connecter avec Apple ou Google : ils nous confirment votre identité ; nous ne leur transmettons pas vos données AoSell au-delà de ce que leur module de connexion exige pour fonctionner.',
          'Nous ne vendons pas vos données personnelles à des tiers et ne les partageons pas à des fins de publicité de tiers.',
        ],
      },
      {
        heading: '5. Durée de conservation',
        body: [
          'Nous conservons les données de compte et de commande tant que votre compte est actif, puis seulement dans la mesure nécessaire pour respecter nos obligations légales (par ex. pièces fiscales et comptables) ou régler des litiges. Vous pouvez demander la suppression de votre compte à tout moment (voir la section 6).',
        ],
      },
      {
        heading: '6. Vos droits',
        body: [
          'Si vous vous trouvez dans l’Espace économique européen, vous avez le droit, en vertu du RGPD, d’accéder à vos données personnelles, de les rectifier, de les exporter ou de les supprimer, ainsi que de vous opposer à certains traitements ou d’en demander la limitation. Pour exercer l’un de ces droits, écrivez-nous à l’adresse e-mail ci-dessus. Nous répondrons dans les délais prévus par la loi applicable.',
          'Vous pouvez également introduire une réclamation auprès de l’autorité de protection des données de votre lieu de résidence.',
        ],
      },
      {
        heading: '7. Enfants',
        body: ['AoSell ne s’adresse pas aux enfants, et nous ne collectons pas sciemment de données personnelles d’enfants de moins de 16 ans.'],
      },
      {
        heading: '8. Modifications de cette politique',
        body: [
          'Nous pouvons mettre à jour cette politique de temps à autre. Nous modifions alors la date de « dernière mise à jour » ci-dessus. Continuer à utiliser AoSell après une modification vaut acceptation de la politique mise à jour.',
        ],
      },
    ],
  },
  de: {
    eyebrow: 'Datenschutz',
    title: 'Datenschutzerklärung',
    updatedLabel: 'Stand: {date}',
    sections: [
      {
        heading: '1. Wer wir sind',
        body: [
          `AoSell („wir“, „uns“) ist ein lokaler Liefermarktplatz, betrieben von ${OPERATOR}, der unabhängige Restaurants und Geschäfte in Bremen mit Kundinnen und Kunden vor Ort verbindet. Diese Erklärung beschreibt, welche personenbezogenen Daten AoSell über seine App und seine Website erhebt, zu welchem Zweck und welche Rechte Sie in Bezug auf diese Daten haben.`,
          `Kontakt: ${EMAIL}`,
        ],
      },
      {
        heading: '2. Welche Daten wir erheben',
        body: [
          'Kontodaten: Name, E-Mail-Adresse und Passwort (von unserem Authentifizierungsdienst verschlüsselt gespeichert). Wenn Sie sich mit Apple oder Google anmelden, erhalten wir von diesem Anbieter Ihren Namen und Ihre E-Mail-Adresse anstelle eines Passworts.',
          'Lieferdaten: Lieferadresse, Postleitzahl, Stadt und Telefonnummer, die wir zur Ausführung Ihrer Bestellungen verwenden.',
          'Bestelldaten: bestellte Artikel, Bestellstatus und Bestellverlauf.',
          'Zahlungsdaten: Zahlungen werden von Stripe, Inc. abgewickelt. Wir sehen oder speichern niemals Ihre vollständige Kartennummer – Stripe übermittelt uns nur eine Zahlungsbestätigung und die letzten Ziffern Ihrer Karte für Ihren eigenen Bestellverlauf.',
          'Inhalte, die Sie teilen: Wenn Sie den sozialen Feed nutzen, speichern wir die Fotos, Videos, Kommentare, Likes und Abonnements, die Sie veröffentlichen oder mit denen Sie interagieren. Verkäufer geben zusätzlich einen Geschäftsnamen, eine Beschreibung und Artikelangebote an.',
          'Technische Daten: grundlegende App-Diagnosedaten (z. B. Absturzberichte), die für einen zuverlässigen Betrieb des Dienstes erforderlich sind.',
        ],
      },
      {
        heading: '3. Wofür wir Ihre Daten verwenden',
        body: [
          'Um Ihr Konto anzulegen und zu verwalten und Ihnen die Anmeldung zu ermöglichen.',
          'Um Ihre Bestellungen zu bearbeiten und zu liefern, einschließlich der Weitergabe Ihrer Lieferadresse und Telefonnummer an den Verkäufer, der Ihre Bestellung ausführt, und gegebenenfalls an den Kurier.',
          'Um Zahlungen sicher über Stripe abzuwickeln.',
          'Um den sozialen Feed und die Verkäuferfunktionen bereitzustellen, die Sie nutzen.',
          'Um mit Ihnen über Ihre Bestellungen oder Ihr Konto zu kommunizieren.',
          'Um die Sicherheit und Zuverlässigkeit des Dienstes zu gewährleisten.',
        ],
      },
      {
        heading: '4. An wen wir Daten weitergeben',
        body: [
          'An Verkäufer und Kuriere, beschränkt auf das, was zur Ausführung einer Bestellung nötig ist (Name, Lieferadresse, Telefonnummer, Bestellinhalt).',
          'An Google Firebase (Google Ireland Ltd.), das unsere Datenbank, Dateispeicherung, Authentifizierung und Server-Funktionen bereitstellt.',
          'An Stripe, Inc., das Zahlungen in unserem Auftrag abwickelt.',
          'An Apple und Google, nur wenn Sie sich mit Apple oder Google anmelden – diese bestätigen uns Ihre Identität; wir geben Ihre AoSell-Daten nicht an sie weiter, soweit es nicht für die Funktion ihrer Anmeldesoftware erforderlich ist.',
          'Wir verkaufen Ihre personenbezogenen Daten nicht an Dritte und geben sie nicht für Werbung Dritter weiter.',
        ],
      },
      {
        heading: '5. Speicherdauer',
        body: [
          'Wir speichern Konto- und Bestelldaten, solange Ihr Konto aktiv ist, und danach nur, soweit dies zur Erfüllung gesetzlicher Pflichten (z. B. steuer- und handelsrechtliche Aufbewahrung) oder zur Klärung von Streitigkeiten erforderlich ist. Sie können die Löschung Ihres Kontos jederzeit verlangen (siehe Abschnitt 6).',
        ],
      },
      {
        heading: '6. Ihre Rechte',
        body: [
          'Wenn Sie sich im Europäischen Wirtschaftsraum befinden, haben Sie nach der DSGVO das Recht auf Auskunft, Berichtigung, Datenübertragbarkeit und Löschung Ihrer personenbezogenen Daten sowie das Recht, bestimmten Verarbeitungen zu widersprechen oder deren Einschränkung zu verlangen. Um eines dieser Rechte auszuüben, schreiben Sie uns an die oben genannte E-Mail-Adresse. Wir antworten innerhalb der gesetzlichen Fristen.',
          'Sie können sich außerdem bei der für Sie zuständigen Datenschutzaufsichtsbehörde beschweren.',
        ],
      },
      {
        heading: '7. Kinder',
        body: ['AoSell richtet sich nicht an Kinder, und wir erheben wissentlich keine personenbezogenen Daten von Kindern unter 16 Jahren.'],
      },
      {
        heading: '8. Änderungen dieser Erklärung',
        body: [
          'Wir können diese Erklärung von Zeit zu Zeit aktualisieren und passen dann das oben angegebene Datum („Stand“) an. Wenn Sie AoSell nach einer Änderung weiter nutzen, akzeptieren Sie die aktualisierte Erklärung.',
        ],
      },
    ],
  },
};
