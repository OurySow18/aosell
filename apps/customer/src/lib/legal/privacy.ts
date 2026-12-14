import type { Locale } from '@/lib/i18n';

import {
  DATA_PROTECTION_AUTHORITY,
  LEGAL_CONTACT_EMAIL as EMAIL,
  LEGAL_OPERATOR as OPERATOR,
  LEGAL_PHONE,
  legalAddressLines,
  type LegalDocument,
} from './types';

// Privacy policy (Art. 13 and 14 GDPR). The German text is the reference;
// English and French say the same. Change all three together, and keep it in
// line with what the code really does (docs/juridique.md lists the facts:
// Firestore in the EU, Storage bucket in the US, Stripe, e-mails…).
export const PRIVACY_LAST_UPDATED = '2026-12-14';

function controller(locale: Locale) {
  return [OPERATOR, ...legalAddressLines(locale), `E-Mail: ${EMAIL}`, LEGAL_PHONE ? `Tel.: ${LEGAL_PHONE}` : ''].filter(Boolean).join('\n');
}

export const PRIVACY: Record<Locale, LegalDocument> = {
  de: {
    eyebrow: 'Datenschutz',
    title: 'Datenschutzerklärung',
    updatedLabel: 'Stand: {date}',
    sections: [
      {
        heading: '1. Verantwortlicher',
        body: [
          'Verantwortlich für die Verarbeitung personenbezogener Daten in der AoSell-App und auf der AoSell-Website ist:',
          controller('de'),
          'Ein Datenschutzbeauftragter ist nicht bestellt, da die gesetzlichen Voraussetzungen (§ 38 BDSG) nicht vorliegen. Für alle Datenschutzfragen erreichst du uns unter der oben genannten E-Mail-Adresse.',
          'Anbieter auf AoSell (Restaurants, Shops, Köchinnen und Köche) sind für die Daten, die sie zur Ausführung deiner Bestellung erhalten, selbst verantwortlich.',
        ],
      },
      {
        heading: '2. Konto und Anmeldung',
        body: [
          'Daten: E-Mail-Adresse, Passwort (nur verschlüsselt beim Anmeldedienst gespeichert), Name, Profilfoto, Sprache. Bei „Mit Apple anmelden“ oder „Mit Google anmelden“ erhalten wir von Apple bzw. Google deinen Namen und deine E-Mail-Adresse.',
          'Zweck und Rechtsgrundlage: Bereitstellung deines Kontos und der Plattform (Art. 6 Abs. 1 lit. b DSGVO).',
        ],
      },
      {
        heading: '3. Bestellungen, Lieferung und Zahlung',
        body: [
          'Daten: bestellte Artikel, Preise, Lieferadresse, Telefonnummer, Lieferhinweise, Bestellstatus und -verlauf, bei Allergenen die zum Bestellzeitpunkt angezeigten Angaben.',
          'Weitergabe: an den Anbieter, der deine Bestellung ausführt, und bei Lieferung durch AoSell an den Kurier – jeweils nur Name, Lieferadresse, Telefonnummer und Bestellinhalt.',
          'Zahlung: Die Zahlung wird von Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Irland, abgewickelt. Deine Kartendaten gibst du direkt bei Stripe ein; wir erhalten nur die Zahlungsbestätigung. Stripe verarbeitet Daten auch in den USA (siehe Abschnitt 9).',
          'Bestellbestätigung und Widerruf: Wir senden dir die Bestellbestätigung und gegebenenfalls die Eingangsbestätigung deines Widerrufs per E-Mail.',
          'Rechtsgrundlage: Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO) und gesetzliche Aufbewahrungspflichten (Art. 6 Abs. 1 lit. c DSGVO).',
        ],
      },
      {
        heading: '4. Allergien und Ernährungsvorlieben',
        body: [
          'Wenn du freiwillig Allergien oder Ernährungsweisen hinterlegst, kann das Angaben über deine Gesundheit enthalten. Wir speichern sie nur in deinem Konto, zeigen sie niemandem sonst und nutzen sie nur, um passende Gerichte hervorzuheben.',
          'Rechtsgrundlage: deine ausdrückliche Einwilligung (Art. 9 Abs. 2 lit. a DSGVO). Du kannst sie jederzeit widerrufen, indem du die Angaben in deinem Profil löschst.',
        ],
      },
      {
        heading: '5. Für Anbieter',
        body: [
          'Daten: Shop-Name, Beschreibung, Stadt, Artikel und Fotos; das Impressum (Name, Rechtsform, Anschrift, Kontakt, Register- und Steuernummern) wird öffentlich angezeigt, weil das Gesetz es verlangt (§ 5 DDG).',
          'Nachweise: Gewerbeanmeldung, Registrierung bei der Lebensmittelüberwachung, Belehrung nach § 43 IfSG, HACCP-Konzept und ähnliche Unterlagen. Sie sind nur für dich und für die Administratoren von AoSell sichtbar und dienen dazu, zu prüfen, ob du Lebensmittel rechtmäßig verkaufen darfst.',
          'Kartenposition: Wenn du deinen Shop auf der Karte platzierst, ist dieser Punkt für alle Nutzer sichtbar und dient als Startpunkt für Kuriere. Bei gewerblichen Anbietern ist es die genaue Stelle; bei privaten Anbietern wird der Punkt auf etwa 500 m gerundet, sodass deine Wohnung nicht auffindbar ist. Du kannst ihn jederzeit ändern. Deinen Gerätestandort nutzen wir dafür nur, wenn du „Meinen Standort verwenden“ tippst.',
          'Rechtsgrundlage: Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO), gesetzliche Pflichten (Art. 6 Abs. 1 lit. c DSGVO, u. a. Art. 30 DSA und das Plattformen-Steuertransparenzgesetz) und unser berechtigtes Interesse an einem sicheren Marktplatz (Art. 6 Abs. 1 lit. f DSGVO).',
        ],
      },
      {
        heading: '6. Für Kuriere',
        body: [
          'Daten: Name, Telefonnummer, Stadt, Fahrzeug, Verfügbarkeit, Verdienst und – wenn du dich als verfügbar meldest – dein zuletzt gemeldeter Standort. Damit wird dir der nächstgelegene Lieferauftrag angeboten. Die Zuweisung erfolgt automatisch nach Entfernung; sie hat keine rechtliche Wirkung dir gegenüber, du kannst jedes Angebot ablehnen.',
          'Während einer Lieferung (ab Abholung bis zur Zustellung) und solange die Liefer-Ansicht der Kurier-App geöffnet ist, wird dein Standort etwa alle 15 Sekunden an die Bestellung übermittelt. Nur der Kunde dieser Bestellung sieht ihn auf der Karte; nach Zustellung oder Stornierung wird er sofort gelöscht. Du kannst die Standortfreigabe in den Geräteeinstellungen verweigern; der Kunde kann die Lieferung dann nicht verfolgen.',
          'Rechtsgrundlage: Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO); für die Anzeige beim Kunden unser berechtigtes Interesse an einer nachvollziehbaren Lieferung (Art. 6 Abs. 1 lit. f DSGVO).',
        ],
      },
      {
        heading: '7. Beiträge, Kommentare und Meldungen',
        body: [
          'Fotos, Videos, Texte, Kommentare, Likes und gefolgte Shops, die du veröffentlichst, sind für alle Nutzer sichtbar. Hochgeladene Videos werden zur Wiedergabe technisch umgewandelt.',
          'Wenn du einen Inhalt meldest, speichern wir die Meldung, deine Begründung und – falls angegeben – Name und E-Mail-Adresse, um die Meldung zu bearbeiten und dich über die Entscheidung zu informieren. Die Person, deren Inhalt gemeldet wurde, erfährt deinen Namen nicht, außer bei Verletzung von Rechten, bei denen er für die Prüfung nötig ist.',
          'Rechtsgrundlage: Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO) und gesetzliche Pflichten aus dem Digital Services Act (Art. 6 Abs. 1 lit. c DSGVO).',
        ],
      },
      {
        heading: '8. Technische Daten, Speicherung auf deinem Gerät, Karten',
        body: [
          'Beim Aufruf verarbeiten unsere Dienstleister technisch notwendige Daten (IP-Adresse, Zeitpunkt, Gerätetyp, Fehlermeldungen), um den Dienst sicher zu betreiben (Art. 6 Abs. 1 lit. f DSGVO).',
          'Auf deinem Gerät speichern wir nur, was für den Dienst unbedingt erforderlich ist: deine Anmeldung, Sprache und Darstellung (§ 25 Abs. 2 Nr. 2 TDDDG). Wir setzen keine Analyse-, Tracking- oder Werbe-Cookies ein und geben keine Daten für Werbung weiter.',
          'Karten (Lieferverfolgung, Anbieter in der Nähe) verwenden Kartenkacheln von OpenStreetMap, betrieben von der OpenStreetMap Foundation (St John’s Innovation Centre, Cowley Road, Cambridge, CB4 0WS, Vereinigtes Königreich). Beim Laden erhält sie deine IP-Adresse und den angezeigten Kartenausschnitt. Für das Vereinigte Königreich besteht ein Angemessenheitsbeschluss der EU-Kommission. Die Kartenbibliothek (Leaflet) laden wir von unserer eigenen Website.',
        ],
      },
      {
        heading: '9. Dienstleister und Übermittlung in Drittländer',
        body: [
          'Wir nutzen Google Firebase (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland) als Auftragsverarbeiter (Art. 28 DSGVO): Anmeldung, Datenbank (Speicherort EU), Serverfunktionen (Belgien) und Dateispeicher für Fotos, Videos und Nachweise (Speicherort USA). Die Videoumwandlung läuft ebenfalls in den USA.',
          'Für den E-Mail-Versand (Bestellbestätigungen, Widerruf, Meldungen) nutzen wir Google Workspace (Gmail) der Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland, als Auftragsverarbeiter. Absender ist noreply@aosell.app; gesendete E-Mails löschen wir nach einem Monat aus unserer Versandwarteschlange.',
          'Übermittlungen in die USA (Google LLC, Stripe, Inc.) stützen sich auf den Angemessenheitsbeschluss der EU-Kommission zum EU-US Data Privacy Framework (Art. 45 DSGVO), unter dem diese Unternehmen zertifiziert sind, und ergänzend auf Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO).',
          'Wir verkaufen keine personenbezogenen Daten.',
        ],
      },
      {
        heading: '10. Speicherdauer',
        body: [
          'Kontodaten speichern wir, bis du dein Konto löschst. Beim Löschen entfernen wir Profil, Adressen, Ernährungsangaben, Benachrichtigungen, Kommentare, Beiträge und – bei Anbietern – die hochgeladenen Nachweise; Artikel werden archiviert.',
          'Bestellungen und Zahlungsbelege bewahren wir auf, solange es handels- und steuerrechtlich vorgeschrieben ist (bis zu zehn Jahre, § 147 AO, § 257 HGB), danach werden sie gelöscht.',
          'Meldungen und Moderationsentscheidungen speichern wir, solange sie zur Bearbeitung, für Widersprüche und als Nachweis erforderlich sind.',
        ],
      },
      {
        heading: '11. Deine Rechte',
        body: [
          'Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerruf erteilter Einwilligungen mit Wirkung für die Zukunft (Art. 7 Abs. 3). Dein Konto kannst du jederzeit selbst in den Einstellungen löschen.',
          'Widerspruchsrecht: Verarbeitungen auf Grundlage unseres berechtigten Interesses (Art. 6 Abs. 1 lit. f DSGVO) kannst du aus Gründen, die sich aus deiner besonderen Situation ergeben, jederzeit widersprechen (Art. 21 DSGVO).',
          `Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO), z. B. bei: ${DATA_PROTECTION_AUTHORITY}.`,
        ],
      },
      {
        heading: '12. Pflicht zur Bereitstellung, automatisierte Entscheidungen',
        body: [
          'Konto-, Bestell- und Lieferdaten brauchen wir, um Bestellungen auszuführen; ohne sie ist eine Bestellung nicht möglich. Alle weiteren Angaben sind freiwillig.',
          'Eine automatisierte Entscheidungsfindung mit rechtlicher Wirkung (Art. 22 DSGVO) findet nicht statt. Meldungen von Inhalten werden von Menschen geprüft.',
        ],
      },
      {
        heading: '13. Kinder',
        body: ['AoSell richtet sich nicht an Kinder. Ein Konto darf erst ab 16 Jahren angelegt werden (Art. 8 DSGVO).'],
      },
      {
        heading: '14. Änderungen',
        body: [
          'Wir passen diese Erklärung an, wenn sich unser Dienst oder die Rechtslage ändert. Über wesentliche Änderungen informieren wir dich in der App oder per E-Mail. Für Verarbeitungen, die deine Einwilligung brauchen, fragen wir dich erneut.',
        ],
      },
    ],
  },
  en: {
    eyebrow: 'Privacy',
    title: 'Privacy policy',
    updatedLabel: 'Last updated: {date}',
    sections: [
      {
        heading: '1. Controller',
        body: [
          'The controller for personal data processed in the AoSell app and on the AoSell website is:',
          controller('en'),
          'No data protection officer has been appointed because the legal requirements (§ 38 BDSG) are not met. For any privacy question, contact us at the e-mail address above.',
          'Sellers on AoSell (restaurants, shops, home cooks) are themselves responsible for the data they receive to fulfil your order.',
        ],
      },
      {
        heading: '2. Account and sign-in',
        body: [
          'Data: e-mail address, password (stored only in encrypted form by the sign-in service), name, profile photo, language. With “Sign in with Apple” or “Sign in with Google”, Apple or Google sends us your name and e-mail address.',
          'Purpose and legal basis: providing your account and the platform (Art. 6 (1) (b) GDPR).',
        ],
      },
      {
        heading: '3. Orders, delivery and payment',
        body: [
          'Data: items ordered, prices, delivery address, phone number, delivery notes, order status and history, and for allergens the information shown when you ordered.',
          'Sharing: with the seller fulfilling your order and, for deliveries by AoSell, with the courier — only name, delivery address, phone number and order contents.',
          'Payment: payments are processed by Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Ireland. You enter your card details directly with Stripe; we only receive the payment confirmation. Stripe also processes data in the USA (see section 9).',
          'Order confirmation and withdrawal: we send you the order confirmation and, where applicable, the receipt of your withdrawal by e-mail.',
          'Legal basis: performance of the contract (Art. 6 (1) (b) GDPR) and statutory retention duties (Art. 6 (1) (c) GDPR).',
        ],
      },
      {
        heading: '4. Allergies and dietary preferences',
        body: [
          'If you choose to save allergies or diets, this may include information about your health. We store it only in your account, show it to no one else and use it only to highlight suitable dishes.',
          'Legal basis: your explicit consent (Art. 9 (2) (a) GDPR). You can withdraw it at any time by deleting the information in your profile.',
        ],
      },
      {
        heading: '5. For sellers',
        body: [
          'Data: shop name, description, city, items and photos; the legal notice (name, legal form, address, contact, register and tax numbers) is public because the law requires it (§ 5 DDG).',
          'Proof documents: trade registration, food business registration, infection-protection briefing (§ 43 IfSG), HACCP concept and similar papers. Only you and AoSell’s administrators can see them; they are used to check that you may lawfully sell food.',
          'Map position: when you place your shop on the map, that point is visible to all users and is where couriers start from. For business sellers it is the exact spot; for private sellers it is rounded to about 500 m so your home cannot be found. You can change it at any time. We only use your device location for this when you tap “Use my position”.',
          'Legal basis: performance of the contract (Art. 6 (1) (b) GDPR), legal obligations (Art. 6 (1) (c) GDPR, including Art. 30 DSA and the German Platform Tax Transparency Act) and our legitimate interest in a safe marketplace (Art. 6 (1) (f) GDPR).',
        ],
      },
      {
        heading: '6. For couriers',
        body: [
          'Data: name, phone number, city, vehicle, availability, earnings and — when you mark yourself available — your last reported location, used to offer you the nearest delivery. The assignment is automatic, by distance; it has no legal effect on you and you can decline any offer.',
          'During a delivery (from pickup until it is delivered), and while the delivery screen of the courier app is open, your location is sent to the order about every 15 seconds. Only the customer of that order sees it on the map; it is deleted as soon as the order is delivered or cancelled. You can refuse location access in your device settings; the customer then cannot follow the delivery.',
          'Legal basis: performance of the contract (Art. 6 (1) (b) GDPR); for showing it to the customer, our legitimate interest in a traceable delivery (Art. 6 (1) (f) GDPR).',
        ],
      },
      {
        heading: '7. Posts, comments and reports',
        body: [
          'Photos, videos, texts, comments, likes and followed shops you publish are visible to all users. Uploaded videos are converted for playback.',
          'When you report content, we store the report, your explanation and — if given — your name and e-mail address to handle the report and tell you our decision. The person whose content was reported does not learn your name, except for infringements of rights where it is needed for the review.',
          'Legal basis: performance of the contract (Art. 6 (1) (b) GDPR) and legal obligations under the Digital Services Act (Art. 6 (1) (c) GDPR).',
        ],
      },
      {
        heading: '8. Technical data, storage on your device, maps',
        body: [
          'When you use the service, our providers process technically necessary data (IP address, time, device type, error messages) to run it securely (Art. 6 (1) (f) GDPR).',
          'On your device we store only what is strictly necessary for the service: your sign-in, language and display settings (§ 25 (2) no. 2 TDDDG). We use no analytics, tracking or advertising cookies and share no data for advertising.',
          'Maps (delivery tracking, sellers nearby) use map tiles from OpenStreetMap, run by the OpenStreetMap Foundation (St John’s Innovation Centre, Cowley Road, Cambridge, CB4 0WS, United Kingdom). When the map loads, it receives your IP address and the map area shown. The EU Commission has issued an adequacy decision for the United Kingdom. The map library (Leaflet) is loaded from our own website.',
        ],
      },
      {
        heading: '9. Service providers and transfers outside the EU',
        body: [
          'We use Google Firebase (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland) as a processor (Art. 28 GDPR): sign-in, database (stored in the EU), server functions (Belgium) and file storage for photos, videos and proof documents (stored in the USA). Video conversion also runs in the USA.',
          'To send e-mails (order confirmations, withdrawals, reports), we use Google Workspace (Gmail) by Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland, as a processor. The sender is noreply@aosell.app; sent e-mails are deleted from our sending queue after one month.',
          'Transfers to the USA (Google LLC, Stripe, Inc.) rely on the European Commission’s adequacy decision for the EU-US Data Privacy Framework (Art. 45 GDPR), under which these companies are certified, and additionally on standard contractual clauses (Art. 46 (2) (c) GDPR).',
          'We do not sell personal data.',
        ],
      },
      {
        heading: '10. Retention',
        body: [
          'We keep account data until you delete your account. On deletion we remove your profile, addresses, dietary information, notifications, comments, posts and — for sellers — the uploaded proof documents; items are archived.',
          'Orders and payment records are kept as long as commercial and tax law requires (up to ten years, § 147 AO, § 257 HGB), then deleted.',
          'Reports and moderation decisions are kept as long as needed to handle them, for objections and as evidence.',
        ],
      },
      {
        heading: '11. Your rights',
        body: [
          'You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to withdraw consent with effect for the future (Art. 7 (3)). You can delete your account yourself at any time in the settings.',
          'Right to object: you may object at any time, on grounds relating to your particular situation, to processing based on our legitimate interest (Art. 6 (1) (f) GDPR) (Art. 21 GDPR).',
          `You may lodge a complaint with a data protection supervisory authority (Art. 77 GDPR), for example: ${DATA_PROTECTION_AUTHORITY}.`,
        ],
      },
      {
        heading: '12. Obligation to provide data, automated decisions',
        body: [
          'We need account, order and delivery data to fulfil orders; without them you cannot order. Everything else is optional.',
          'There is no automated decision-making with legal effect (Art. 22 GDPR). Reports of content are reviewed by people.',
        ],
      },
      {
        heading: '13. Children',
        body: ['AoSell is not directed at children. You must be at least 16 to create an account (Art. 8 GDPR).'],
      },
      {
        heading: '14. Changes',
        body: [
          'We update this policy when our service or the law changes. We tell you about material changes in the app or by e-mail. Where a processing needs your consent, we ask you again.',
        ],
      },
    ],
  },
  fr: {
    eyebrow: 'Confidentialité',
    title: 'Politique de confidentialité',
    updatedLabel: 'Mise à jour : {date}',
    sections: [
      {
        heading: '1. Responsable du traitement',
        body: [
          'Le responsable des données personnelles traitées dans l’app et sur le site AoSell est :',
          controller('fr'),
          'Aucun délégué à la protection des données n’est désigné, les conditions légales (§ 38 BDSG) n’étant pas remplies. Pour toute question, écrivez-nous à l’adresse e-mail ci-dessus.',
          'Les vendeurs sur AoSell (restaurants, boutiques, cuisiniers) sont eux-mêmes responsables des données qu’ils reçoivent pour exécuter votre commande.',
        ],
      },
      {
        heading: '2. Compte et connexion',
        body: [
          'Données : adresse e-mail, mot de passe (stocké uniquement sous forme chiffrée par le service de connexion), nom, photo de profil, langue. Avec « Se connecter avec Apple » ou « avec Google », Apple ou Google nous transmet votre nom et votre adresse e-mail.',
          'Finalité et base légale : fourniture de votre compte et de la plateforme (art. 6, par. 1, b) RGPD).',
        ],
      },
      {
        heading: '3. Commandes, livraison et paiement',
        body: [
          'Données : articles commandés, prix, adresse de livraison, téléphone, consignes, statut et historique des commandes et, pour les allergènes, les informations affichées au moment de la commande.',
          'Transmission : au vendeur qui exécute votre commande et, en cas de livraison par AoSell, au livreur — uniquement nom, adresse de livraison, téléphone et contenu de la commande.',
          'Paiement : les paiements sont traités par Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Irlande. Vous saisissez votre carte directement chez Stripe ; nous ne recevons que la confirmation de paiement. Stripe traite aussi des données aux États-Unis (voir section 9).',
          'Confirmation de commande et rétractation : nous vous envoyons par e-mail la confirmation de commande et, le cas échéant, l’accusé de réception de votre rétractation.',
          'Base légale : exécution du contrat (art. 6, par. 1, b) RGPD) et obligations légales de conservation (art. 6, par. 1, c) RGPD).',
        ],
      },
      {
        heading: '4. Allergies et préférences alimentaires',
        body: [
          'Si vous enregistrez volontairement des allergies ou un régime, il peut s’agir de données de santé. Nous les conservons uniquement dans votre compte, ne les montrons à personne et ne les utilisons que pour mettre en avant des plats adaptés.',
          'Base légale : votre consentement explicite (art. 9, par. 2, a) RGPD). Vous pouvez le retirer à tout moment en supprimant ces informations de votre profil.',
        ],
      },
      {
        heading: '5. Pour les vendeurs',
        body: [
          'Données : nom de la boutique, description, ville, articles et photos ; les mentions légales (nom, forme juridique, adresse, contact, numéros de registre et fiscaux) sont publiques car la loi l’exige (§ 5 DDG).',
          'Justificatifs : déclaration d’activité, enregistrement sanitaire, attestation § 43 IfSG, plan HACCP et documents similaires. Seuls vous et les administrateurs d’AoSell les voient ; ils servent à vérifier que vous pouvez légalement vendre des aliments.',
          'Position sur la carte : quand vous placez votre boutique sur la carte, ce point est visible par tous les utilisateurs et sert de point de départ aux livreurs. Pour un vendeur professionnel, c’est l’endroit exact ; pour un vendeur particulier, il est arrondi à environ 500 m pour que votre domicile ne puisse pas être retrouvé. Vous pouvez le modifier à tout moment. Nous n’utilisons la position de votre appareil pour cela que si vous touchez « Utiliser ma position ».',
          'Base légale : exécution du contrat (art. 6, par. 1, b) RGPD), obligations légales (art. 6, par. 1, c) RGPD, notamment l’art. 30 DSA et la loi allemande sur la transparence fiscale des plateformes) et notre intérêt légitime à une place de marché sûre (art. 6, par. 1, f) RGPD).',
        ],
      },
      {
        heading: '6. Pour les livreurs',
        body: [
          'Données : nom, téléphone, ville, véhicule, disponibilité, gains et — lorsque vous vous déclarez disponible — votre dernière position transmise, utilisée pour vous proposer la livraison la plus proche. L’attribution est automatique, selon la distance ; elle n’a pas d’effet juridique sur vous et vous pouvez refuser toute offre.',
          'Pendant une livraison (du retrait jusqu’à la remise) et tant que l’écran de livraison de l’app livreur est ouvert, votre position est transmise à la commande environ toutes les 15 secondes. Seul le client de cette commande la voit sur la carte ; elle est supprimée dès que la commande est livrée ou annulée. Vous pouvez refuser l’accès à la localisation dans les réglages de l’appareil ; le client ne peut alors pas suivre la livraison.',
          'Base légale : exécution du contrat (art. 6, par. 1, b) RGPD) ; pour l’affichage au client, notre intérêt légitime à une livraison traçable (art. 6, par. 1, f) RGPD).',
        ],
      },
      {
        heading: '7. Publications, commentaires et signalements',
        body: [
          'Les photos, vidéos, textes, commentaires, mentions « j’aime » et boutiques suivies que vous publiez sont visibles par tous. Les vidéos envoyées sont converties pour la lecture.',
          'Lorsque vous signalez un contenu, nous conservons le signalement, votre explication et, s’ils sont indiqués, votre nom et votre e-mail pour le traiter et vous informer de notre décision. La personne signalée n’apprend pas votre nom, sauf pour une atteinte à des droits où il est nécessaire à l’examen.',
          'Base légale : exécution du contrat (art. 6, par. 1, b) RGPD) et obligations légales du règlement sur les services numériques (art. 6, par. 1, c) RGPD).',
        ],
      },
      {
        heading: '8. Données techniques, stockage sur votre appareil, cartes',
        body: [
          'Lors de l’utilisation, nos prestataires traitent des données techniquement nécessaires (adresse IP, heure, type d’appareil, messages d’erreur) pour faire fonctionner le service en sécurité (art. 6, par. 1, f) RGPD).',
          'Sur votre appareil, nous ne stockons que le strict nécessaire : votre connexion, la langue et l’affichage (§ 25 al. 2 n° 2 TDDDG). Nous n’utilisons aucun cookie d’analyse, de suivi ou publicitaire et ne transmettons aucune donnée à des fins publicitaires.',
          'Les cartes (suivi de livraison, vendeurs à proximité) utilisent les tuiles d’OpenStreetMap, exploitées par la OpenStreetMap Foundation (St John’s Innovation Centre, Cowley Road, Cambridge, CB4 0WS, Royaume-Uni). Au chargement, elle reçoit votre adresse IP et la zone affichée. La Commission européenne a adopté une décision d’adéquation pour le Royaume-Uni. La bibliothèque de cartes (Leaflet) est chargée depuis notre propre site.',
        ],
      },
      {
        heading: '9. Prestataires et transferts hors de l’UE',
        body: [
          'Nous utilisons Google Firebase (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irlande) comme sous-traitant (art. 28 RGPD) : connexion, base de données (hébergée dans l’UE), fonctions serveur (Belgique) et stockage des photos, vidéos et justificatifs (hébergé aux États-Unis). La conversion des vidéos se fait aussi aux États-Unis.',
          'Pour l’envoi des e-mails (confirmations de commande, rétractation, signalements), nous utilisons Google Workspace (Gmail) de Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irlande, comme sous-traitant. L’expéditeur est noreply@aosell.app ; les e-mails envoyés sont supprimés de notre file d’envoi après un mois.',
          'Les transferts vers les États-Unis (Google LLC, Stripe, Inc.) reposent sur la décision d’adéquation de la Commission européenne relative au EU-US Data Privacy Framework (art. 45 RGPD), sous lequel ces sociétés sont certifiées, et en complément sur des clauses contractuelles types (art. 46, par. 2, c) RGPD).',
          'Nous ne vendons pas de données personnelles.',
        ],
      },
      {
        heading: '10. Durée de conservation',
        body: [
          'Les données du compte sont conservées jusqu’à sa suppression. À la suppression, nous effaçons profil, adresses, préférences alimentaires, notifications, commentaires, publications et, pour les vendeurs, les justificatifs envoyés ; les articles sont archivés.',
          'Les commandes et justificatifs de paiement sont conservés aussi longtemps que le droit commercial et fiscal l’impose (jusqu’à dix ans, § 147 AO, § 257 HGB), puis supprimés.',
          'Les signalements et décisions de modération sont conservés aussi longtemps que nécessaire à leur traitement, aux contestations et comme preuve.',
        ],
      },
      {
        heading: '11. Vos droits',
        body: [
          'Vous disposez d’un droit d’accès (art. 15 RGPD), de rectification (art. 16), d’effacement (art. 17), de limitation (art. 18), de portabilité (art. 20) et du droit de retirer votre consentement pour l’avenir (art. 7, par. 3). Vous pouvez supprimer votre compte vous-même à tout moment dans les réglages.',
          'Droit d’opposition : vous pouvez vous opposer à tout moment, pour des raisons tenant à votre situation particulière, aux traitements fondés sur notre intérêt légitime (art. 6, par. 1, f) RGPD) (art. 21 RGPD).',
          `Vous pouvez introduire une réclamation auprès d’une autorité de contrôle (art. 77 RGPD), par exemple : ${DATA_PROTECTION_AUTHORITY}.`,
        ],
      },
      {
        heading: '12. Caractère obligatoire, décisions automatisées',
        body: [
          'Les données de compte, de commande et de livraison sont nécessaires pour exécuter une commande ; sans elles, vous ne pouvez pas commander. Tout le reste est facultatif.',
          'Il n’y a pas de prise de décision automatisée produisant des effets juridiques (art. 22 RGPD). Les signalements sont examinés par des personnes.',
        ],
      },
      {
        heading: '13. Enfants',
        body: ['AoSell ne s’adresse pas aux enfants. Il faut avoir au moins 16 ans pour créer un compte (art. 8 RGPD).'],
      },
      {
        heading: '14. Modifications',
        body: [
          'Nous mettons à jour cette politique lorsque notre service ou la loi change. Nous vous informons des changements importants dans l’app ou par e-mail. Lorsqu’un traitement nécessite votre consentement, nous vous le redemandons.',
        ],
      },
    ],
  },
};
