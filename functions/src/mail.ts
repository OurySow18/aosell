// Outgoing e-mails. They are queued in the `mail` collection and sent by
// sendQueuedMail (send-mail.ts) through Google Workspace. Each document
// carries `expireAt`: a Firestore TTL policy (firestore.indexes.json) deletes
// it about a month later.
//
// Why e-mail and not only in-app notifications: German law asks for a
// "durable medium" (dauerhafter Datenträger) for the order confirmation
// (§ 312f BGB), the receipt of a withdrawal (§ 356a BGB) and the reply to a
// notice of illegal content (Digital Services Act Art. 16 and 17).
//
// Texts mirror apps/customer/src/lib/legal/withdrawal.ts (the withdrawal
// policy) and PLATFORM_* mirrors apps/customer/src/lib/legal/types.ts:
// functions/ cannot import the app, so change both together.

import { getFirestore } from 'firebase-admin/firestore';

export type MailLocale = 'de' | 'en' | 'fr';

export const PLATFORM_NAME = 'AoSell';
export const PLATFORM_OPERATOR = 'Amadou Oury Sow';
export const PLATFORM_EMAIL = 'kontakt@aosell.app';
/** Public web address used in e-mail links (mirrors SITE_URL in apps/customer/src/constants/site.ts). */
export const PUBLIC_SITE_URL = 'https://aosell.app';

export function mailLocale(value: unknown): MailLocale {
  const code = String(value ?? '').slice(0, 2).toLowerCase();
  return code === 'en' || code === 'fr' ? code : 'de';
}

/** Sent e-mails are kept this long in `mail`, then deleted by the TTL policy. */
export const MAIL_RETENTION_DAYS = 31;

export async function queueMail(to: string, subject: string, text: string) {
  if (!to || !to.includes('@')) return;
  await getFirestore()
    .collection('mail')
    .add({
      to,
      message: { subject, text, html: textToHtml(text) },
      createdAt: new Date(),
      expireAt: new Date(Date.now() + MAIL_RETENTION_DAYS * 24 * 60 * 60 * 1000),
    });
}

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function textToHtml(text: string) {
  const body = text
    .split('\n\n')
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('\n');
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1d2433">${body}</div>`;
}

export function formatEuro(cents: number, locale: MailLocale) {
  const intl = locale === 'de' ? 'de-DE' : locale === 'fr' ? 'fr-FR' : 'en-IE';
  return new Intl.NumberFormat(intl, { style: 'currency', currency: 'EUR' }).format((Number(cents) || 0) / 100);
}

export function formatDate(value: Date, locale: MailLocale) {
  const intl = locale === 'de' ? 'de-DE' : locale === 'fr' ? 'fr-FR' : 'en-IE';
  return new Intl.DateTimeFormat(intl, { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(value);
}

// ── Seller identity ────────────────────────────────────────────────────

export type SellerIdentity = { name: string; address?: string; email?: string; phone?: string; trader: boolean };

export function sellerIdentity(seller: Record<string, any> | undefined): SellerIdentity {
  const business = seller?.business as Record<string, any> | undefined;
  const address = business?.address
    ? [business.address.street, `${business.address.postalCode ?? ''} ${business.address.city ?? ''}`.trim()].filter(Boolean).join(', ')
    : undefined;
  return {
    name: String(business?.legalName || seller?.brandName || 'AoSell seller'),
    address,
    email: business?.email || seller?.email,
    phone: business?.phone,
    trader: seller?.type !== 'individual' || Boolean(business),
  };
}

function sellerBlock(seller: SellerIdentity) {
  return [seller.name, seller.address, seller.email, seller.phone].filter(Boolean).join('\n');
}

// ── Withdrawal policy (Widerrufsbelehrung, model of Art. 246a § 1 (2) EGBGB) ──

export function withdrawalPolicy(locale: MailLocale, seller: SellerIdentity) {
  const who = sellerBlock(seller);
  if (locale === 'en') {
    return `RIGHT OF WITHDRAWAL

You have the right to withdraw from this contract within fourteen days without giving any reason. The withdrawal period expires after fourteen days from the day on which you, or a third party other than the carrier indicated by you, take physical possession of the goods.

To exercise the right of withdrawal, you must inform us:
${who}
of your decision to withdraw from this contract by an unequivocal statement (e.g. a letter sent by post or an e-mail). You may use the model withdrawal form below, but it is not obligatory. You can also withdraw directly in the AoSell app or on ${PUBLIC_SITE_URL} with the "Withdraw from contract" button on your order. To meet the withdrawal deadline, it is sufficient for you to send your communication before the withdrawal period has expired.

EFFECTS OF WITHDRAWAL

If you withdraw from this contract, we shall reimburse to you all payments received from you, including the costs of delivery (with the exception of supplementary costs resulting from your choice of a type of delivery other than the least expensive standard delivery offered by us), without undue delay and in any event not later than fourteen days from the day on which we are informed about your decision to withdraw from this contract. We will carry out such reimbursement using the same means of payment as you used for the initial transaction, unless you have expressly agreed otherwise; in any event, you will not incur any fees as a result of such reimbursement. We may withhold reimbursement until we have received the goods back or you have supplied evidence of having sent back the goods, whichever is the earliest.

You shall send back the goods or hand them over to us without undue delay and in any event not later than fourteen days from the day on which you communicate your withdrawal from this contract. The deadline is met if you send back the goods before the period of fourteen days has expired. You will have to bear the direct cost of returning the goods. You are only liable for any diminished value of the goods resulting from handling other than what is necessary to establish their nature, characteristics and functioning.

EXCLUSIONS

There is no right of withdrawal for freshly prepared meals and other goods made to order or liable to deteriorate rapidly, and the right expires for sealed goods which are not suitable for return due to health protection or hygiene reasons if they were unsealed after delivery.

MODEL WITHDRAWAL FORM
(complete and return this form only if you wish to withdraw from the contract)
To: ${who.replace(/\n/g, ', ')}
I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods (*):
Ordered on (*) / received on (*):
Name of consumer(s):
Address of consumer(s):
Signature of consumer(s) (only if this form is notified on paper):
Date:
(*) Delete as appropriate.`;
  }
  if (locale === 'fr') {
    return `DROIT DE RÉTRACTATION

Vous avez le droit de vous rétracter du présent contrat sans donner de motif dans un délai de quatorze jours. Le délai de rétractation expire quatorze jours après le jour où vous-même, ou un tiers autre que le transporteur et désigné par vous, prenez physiquement possession des biens.

Pour exercer le droit de rétractation, vous devez nous notifier :
${who}
votre décision de vous rétracter du présent contrat au moyen d’une déclaration dénuée d’ambiguïté (par exemple une lettre envoyée par la poste ou un e-mail). Vous pouvez utiliser le modèle de formulaire de rétractation ci-dessous, mais ce n’est pas obligatoire. Vous pouvez aussi vous rétracter directement dans l’app AoSell ou sur ${PUBLIC_SITE_URL} avec le bouton « Se rétracter du contrat » de votre commande. Pour que le délai de rétractation soit respecté, il suffit que vous transmettiez votre communication avant l’expiration du délai.

EFFETS DE LA RÉTRACTATION

En cas de rétractation de votre part du présent contrat, nous vous rembourserons tous les paiements reçus de vous, y compris les frais de livraison (à l’exception des frais supplémentaires découlant du fait que vous avez choisi, le cas échéant, un mode de livraison autre que le mode moins coûteux de livraison standard proposé par nous) sans retard excessif et, en tout état de cause, au plus tard quatorze jours à compter du jour où nous sommes informés de votre décision de rétractation. Nous procéderons au remboursement en utilisant le même moyen de paiement que celui que vous aurez utilisé pour la transaction initiale, sauf si vous convenez expressément d’un moyen différent ; en tout état de cause, ce remboursement n’occasionnera pas de frais pour vous. Nous pouvons différer le remboursement jusqu’à ce que nous ayons reçu le bien ou jusqu’à ce que vous ayez fourni une preuve d’expédition du bien, la date retenue étant celle du premier de ces faits.

Vous devrez renvoyer ou rendre le bien sans retard excessif et, en tout état de cause, au plus tard quatorze jours après que vous nous aurez communiqué votre décision de rétractation. Ce délai est réputé respecté si vous renvoyez le bien avant l’expiration du délai de quatorze jours. Vous devrez prendre en charge les frais directs de renvoi du bien. Votre responsabilité est engagée uniquement à l’égard de la dépréciation du bien résultant de manipulations autres que celles nécessaires pour établir la nature, les caractéristiques et le bon fonctionnement de ce bien.

EXCEPTIONS

Il n’y a pas de droit de rétractation pour les plats fraîchement préparés et les autres biens confectionnés sur commande ou susceptibles de se détériorer rapidement ; le droit s’éteint pour les biens scellés qui ne peuvent être renvoyés pour des raisons d’hygiène ou de protection de la santé s’ils ont été descellés après la livraison.

MODÈLE DE FORMULAIRE DE RÉTRACTATION
(veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat)
À l’attention de : ${who.replace(/\n/g, ', ')}
Je/Nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente du bien (*) ci-dessous :
Commandé le (*) / reçu le (*) :
Nom du (des) consommateur(s) :
Adresse du (des) consommateur(s) :
Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) :
Date :
(*) Rayez la mention inutile.`;
  }
  return `WIDERRUFSBELEHRUNG

Widerrufsrecht
Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag, an dem Sie oder ein von Ihnen benannter Dritter, der nicht der Beförderer ist, die Waren in Besitz genommen haben bzw. hat.

Um Ihr Widerrufsrecht auszuüben, müssen Sie uns:
${who}
mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das unten stehende Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist. Sie können den Vertrag auch direkt in der AoSell-App oder auf ${PUBLIC_SITE_URL} über die Schaltfläche „Vertrag widerrufen“ in Ihrer Bestellung widerrufen. Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.

Folgen des Widerrufs
Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet. Wir können die Rückzahlung verweigern, bis wir die Waren wieder zurückerhalten haben oder bis Sie den Nachweis erbracht haben, dass Sie die Waren zurückgesandt haben, je nachdem, welches der frühere Zeitpunkt ist.

Sie haben die Waren unverzüglich und in jedem Fall spätestens binnen vierzehn Tagen ab dem Tag, an dem Sie uns über den Widerruf dieses Vertrags unterrichten, an uns zurückzusenden oder zu übergeben. Die Frist ist gewahrt, wenn Sie die Waren vor Ablauf der Frist von vierzehn Tagen absenden. Sie tragen die unmittelbaren Kosten der Rücksendung der Waren. Sie müssen für einen etwaigen Wertverlust der Waren nur aufkommen, wenn dieser Wertverlust auf einen zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise der Waren nicht notwendigen Umgang mit ihnen zurückzuführen ist.

Ausschluss und vorzeitiges Erlöschen
Das Widerrufsrecht besteht nicht bei frisch zubereiteten Speisen sowie bei Waren, die nach Kundenspezifikation angefertigt werden oder schnell verderben können (§ 312g Abs. 2 Nr. 1 und 2 BGB). Es erlischt vorzeitig bei versiegelten Waren, die aus Gründen des Gesundheitsschutzes oder der Hygiene nicht zur Rückgabe geeignet sind, wenn ihre Versiegelung nach der Lieferung entfernt wurde (§ 312g Abs. 2 Nr. 3 BGB).

MUSTER-WIDERRUFSFORMULAR
(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)
An: ${who.replace(/\n/g, ', ')}
Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*):
Bestellt am (*) / erhalten am (*):
Name des/der Verbraucher(s):
Anschrift des/der Verbraucher(s):
Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier):
Datum:
(*) Unzutreffendes streichen.`;
}

// ── Templates ──────────────────────────────────────────────────────────

const FOOTER: Record<MailLocale, string> = {
  de: `${PLATFORM_NAME} · betrieben von ${PLATFORM_OPERATOR} · ${PLATFORM_EMAIL}\nImpressum: ${PUBLIC_SITE_URL}/impressum · AGB: ${PUBLIC_SITE_URL}/terms · Datenschutz: ${PUBLIC_SITE_URL}/privacy`,
  en: `${PLATFORM_NAME} · operated by ${PLATFORM_OPERATOR} · ${PLATFORM_EMAIL}\nLegal notice: ${PUBLIC_SITE_URL}/impressum · Terms: ${PUBLIC_SITE_URL}/terms · Privacy: ${PUBLIC_SITE_URL}/privacy`,
  fr: `${PLATFORM_NAME} · exploité par ${PLATFORM_OPERATOR} · ${PLATFORM_EMAIL}\nMentions légales : ${PUBLIC_SITE_URL}/impressum · CGU : ${PUBLIC_SITE_URL}/terms · Confidentialité : ${PUBLIC_SITE_URL}/privacy`,
};

type OrderLine = { title: string; quantity: number; unitCents: number; withdrawalRight: boolean; options?: string };

export type OrderMailInput = {
  locale: MailLocale;
  orderId: string;
  orderedAt: Date;
  seller: SellerIdentity;
  lines: OrderLine[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  deliveryAddress: string;
  /** Set for pickup orders: where to collect. */
  pickupAddress?: string;
  /** Pre-order: the chosen slot, already formatted. */
  slot?: string;
  vatNote: string;
};

export function orderConfirmationMail(input: OrderMailInput) {
  const { locale } = input;
  const money = (cents: number) => formatEuro(cents, locale);
  const lines = input.lines
    .map((line) => `${line.quantity} × ${line.title}${line.options ? ` (${line.options})` : ''}: ${money(line.unitCents * line.quantity)}`)
    .join('\n');
  const withdrawable = input.seller.trader && input.lines.some((line) => line.withdrawalRight);
  const excluded = input.lines.filter((line) => !line.withdrawalRight).map((line) => line.title);
  const date = formatDate(input.orderedAt, locale);

  const t = {
    de: {
      subject: `Bestellbestätigung ${input.orderId}`,
      intro: `vielen Dank für deine Bestellung vom ${date}. Hiermit bestätigen wir den Eingang und die Zahlung. Der Kaufvertrag kommt mit dem Verkäufer zustande; AoSell vermittelt die Bestellung und wickelt die Zahlung ab.`,
      seller: 'Verkäufer',
      items: 'Bestellte Artikel',
      subtotal: 'Zwischensumme',
      delivery: 'Lieferkosten',
      total: 'Gesamtbetrag (bezahlt)',
      address: 'Lieferadresse',
      pickup: 'Abholung beim Verkäufer',
      pickupDelivery: 'Abholung',
      slot: 'Gewünschter Zeitraum',
      privateSeller: 'Dieser Verkäufer hat erklärt, kein Unternehmer zu sein. Verbraucherrechte nach EU-Recht, insbesondere das Widerrufsrecht, gelten für diesen Kauf nicht.',
      noRight: 'Für diese Bestellung besteht kein Widerrufsrecht: frisch zubereitete Speisen und schnell verderbliche Waren sind ausgenommen (§ 312g Abs. 2 Nr. 1 und 2 BGB).',
      excluded: 'Ausgenommen vom Widerrufsrecht (frisch zubereitet oder schnell verderblich)',
      terms: `Es gelten die Nutzungsbedingungen (AGB) von AoSell in der Fassung, die du bei der Bestellung akzeptiert hast: ${PUBLIC_SITE_URL}/terms`,
      hello: 'Hallo,',
    },
    en: {
      subject: `Order confirmation ${input.orderId}`,
      intro: `thank you for your order of ${date}. This confirms that we received it and your payment. The contract of sale is concluded with the seller; AoSell arranges the order and handles the payment.`,
      seller: 'Seller',
      items: 'Items ordered',
      subtotal: 'Subtotal',
      delivery: 'Delivery',
      total: 'Total (paid)',
      address: 'Delivery address',
      pickup: 'Pickup at the seller',
      pickupDelivery: 'Pickup',
      slot: 'Requested time',
      privateSeller: 'This seller declared they are not a business. EU consumer rights, including the right of withdrawal, do not apply to this purchase.',
      noRight: 'There is no right of withdrawal for this order: freshly prepared meals and goods liable to deteriorate rapidly are excluded (§ 312g (2) no. 1 and 2 BGB).',
      excluded: 'Excluded from the right of withdrawal (freshly prepared or perishable)',
      terms: `AoSell’s terms of use apply in the version you accepted when ordering: ${PUBLIC_SITE_URL}/terms`,
      hello: 'Hello,',
    },
    fr: {
      subject: `Confirmation de commande ${input.orderId}`,
      intro: `merci pour votre commande du ${date}. Nous confirmons sa réception et votre paiement. Le contrat de vente est conclu avec le vendeur ; AoSell transmet la commande et gère le paiement.`,
      seller: 'Vendeur',
      items: 'Articles commandés',
      subtotal: 'Sous-total',
      delivery: 'Livraison',
      total: 'Total (payé)',
      address: 'Adresse de livraison',
      pickup: 'Retrait chez le vendeur',
      pickupDelivery: 'Retrait',
      slot: 'Créneau choisi',
      privateSeller: 'Ce vendeur a déclaré ne pas être un professionnel. Les droits du consommateur de l’UE, dont le droit de rétractation, ne s’appliquent pas à cet achat.',
      noRight: 'Cette commande n’ouvre pas de droit de rétractation : les plats fraîchement préparés et les biens qui se détériorent rapidement en sont exclus (§ 312g al. 2 n° 1 et 2 BGB).',
      excluded: 'Exclus du droit de rétractation (préparés à la commande ou périssables)',
      terms: `Les conditions d’utilisation d’AoSell s’appliquent dans la version acceptée lors de la commande : ${PUBLIC_SITE_URL}/terms`,
      hello: 'Bonjour,',
    },
  }[locale];

  const rights = !input.seller.trader
    ? t.privateSeller
    : withdrawable
      ? [excluded.length ? `${t.excluded}: ${excluded.join(', ')}` : '', withdrawalPolicy(locale, input.seller)].filter(Boolean).join('\n\n')
      : t.noRight;

  const text = [
    t.hello,
    t.intro,
    `${t.seller}:\n${sellerBlock(input.seller)}`,
    `${t.items}:\n${lines}`,
    `${t.subtotal}: ${money(input.subtotalCents)}\n${input.pickupAddress !== undefined ? t.pickupDelivery : t.delivery}: ${money(input.deliveryFeeCents)}\n${t.total}: ${money(input.totalCents)}\n${input.vatNote}`,
    input.pickupAddress !== undefined ? `${t.pickup}:\n${input.pickupAddress}` : `${t.address}:\n${input.deliveryAddress}`,
    ...(input.slot ? [`${t.slot}: ${input.slot}`] : []),
    rights,
    t.terms,
    FOOTER[locale],
  ].join('\n\n');
  return { subject: t.subject, text };
}

export function withdrawalReceiptMail(input: {
  locale: MailLocale;
  orderId: string;
  declaredAt: Date;
  name: string;
  seller: SellerIdentity;
  items: string[];
  message?: string;
}) {
  const { locale } = input;
  const date = formatDate(input.declaredAt, locale);
  const t = {
    de: {
      subject: `Eingangsbestätigung deines Widerrufs – Bestellung ${input.orderId}`,
      body: `Hallo ${input.name},\n\nwir bestätigen den Eingang deines Widerrufs vom ${date} für die Bestellung ${input.orderId} bei ${input.seller.name}.`,
      items: 'Widerrufene Artikel',
      message: 'Deine Nachricht',
      next: 'So geht es weiter: Bitte gib die Waren innerhalb von 14 Tagen an den Verkäufer zurück (Kontakt siehe unten). Die Erstattung erfolgt spätestens 14 Tage nach Eingang deines Widerrufs über dasselbe Zahlungsmittel; sie kann zurückgehalten werden, bis die Waren zurück sind oder du die Rücksendung nachweist.',
      seller: 'Verkäufer',
    },
    en: {
      subject: `Receipt of your withdrawal – order ${input.orderId}`,
      body: `Hello ${input.name},\n\nwe confirm receipt of your withdrawal of ${date} for order ${input.orderId} from ${input.seller.name}.`,
      items: 'Items withdrawn',
      message: 'Your message',
      next: 'Next steps: please return the goods to the seller within 14 days (contact below). You will be refunded through the same means of payment no later than 14 days after we received your withdrawal; the refund may be withheld until the goods are back or you show proof of return.',
      seller: 'Seller',
    },
    fr: {
      subject: `Accusé de réception de votre rétractation – commande ${input.orderId}`,
      body: `Bonjour ${input.name},\n\nnous accusons réception de votre rétractation du ${date} pour la commande ${input.orderId} chez ${input.seller.name}.`,
      items: 'Articles concernés',
      message: 'Votre message',
      next: 'Suite : merci de rendre les biens au vendeur dans les 14 jours (coordonnées ci-dessous). Le remboursement se fait par le même moyen de paiement au plus tard 14 jours après réception de votre rétractation ; il peut être différé jusqu’au retour des biens ou à la preuve de leur renvoi.',
      seller: 'Vendeur',
    },
  }[locale];
  const text = [
    t.body,
    `${t.items}:\n${input.items.map((item) => `- ${item}`).join('\n')}`,
    input.message ? `${t.message}:\n${input.message}` : '',
    t.next,
    `${t.seller}:\n${sellerBlock(input.seller)}`,
    FOOTER[locale],
  ]
    .filter(Boolean)
    .join('\n\n');
  return { subject: t.subject, text };
}

export function reportReceiptMail(locale: MailLocale, reportId: string) {
  const t = {
    de: {
      subject: `Wir haben deine Meldung erhalten (${reportId})`,
      body: `Hallo,\n\nwir haben deine Meldung eines möglicherweise rechtswidrigen Inhalts erhalten (Aktenzeichen ${reportId}). Wir prüfen sie zeitnah, sorgfältig und objektiv und teilen dir unsere Entscheidung mit. Automatisierte Mittel setzen wir für die Entscheidung nicht ein.`,
    },
    en: {
      subject: `We received your report (${reportId})`,
      body: `Hello,\n\nwe received your notice of potentially illegal content (reference ${reportId}). We will review it in a timely, diligent and objective manner and tell you our decision. No automated means are used to take the decision.`,
    },
    fr: {
      subject: `Nous avons reçu votre signalement (${reportId})`,
      body: `Bonjour,\n\nnous avons reçu votre signalement d’un contenu potentiellement illicite (référence ${reportId}). Nous l’examinons rapidement, avec soin et objectivité, et vous informerons de notre décision. Aucun moyen automatisé n’est utilisé pour décider.`,
    },
  }[locale];
  return { subject: t.subject, text: `${t.body}\n\n${FOOTER[locale]}` };
}

const REDRESS: Record<MailLocale, string> = {
  de: `Rechtsbehelfe: Du kannst innerhalb von sechs Monaten über ${PLATFORM_EMAIL} widersprechen; wir prüfen die Entscheidung dann erneut. Außerdem kannst du eine zertifizierte außergerichtliche Streitbeilegungsstelle (Art. 21 DSA) anrufen oder den Rechtsweg beschreiten.`,
  en: `Redress: you can object within six months by writing to ${PLATFORM_EMAIL}; we will then review the decision again. You may also turn to a certified out-of-court dispute settlement body (Art. 21 DSA) or to the courts.`,
  fr: `Recours : vous pouvez contester dans un délai de six mois en écrivant à ${PLATFORM_EMAIL} ; nous réexaminerons alors la décision. Vous pouvez aussi saisir un organisme certifié de règlement extrajudiciaire des litiges (art. 21 DSA) ou les tribunaux.`,
};

export function reportDecisionMail(locale: MailLocale, reportId: string, removed: boolean, statement: string) {
  const t = {
    de: {
      subject: `Entscheidung zu deiner Meldung (${reportId})`,
      decision: removed ? 'Wir haben den gemeldeten Inhalt entfernt bzw. gesperrt.' : 'Wir haben den gemeldeten Inhalt geprüft und nicht entfernt.',
      reasons: 'Begründung',
    },
    en: {
      subject: `Decision on your report (${reportId})`,
      decision: removed ? 'We removed or disabled the reported content.' : 'We reviewed the reported content and did not remove it.',
      reasons: 'Reasons',
    },
    fr: {
      subject: `Décision sur votre signalement (${reportId})`,
      decision: removed ? 'Nous avons retiré ou bloqué le contenu signalé.' : 'Nous avons examiné le contenu signalé et ne l’avons pas retiré.',
      reasons: 'Motifs',
    },
  }[locale];
  return { subject: t.subject, text: [t.decision, `${t.reasons}:\n${statement}`, REDRESS[locale], FOOTER[locale]].join('\n\n') };
}

/** Statement of reasons for the owner of removed content (Art. 17 DSA), also sent in-app. */
export function contentRemovedText(locale: MailLocale, targetLabel: string, statement: string) {
  const t = {
    de: { title: 'Inhalt entfernt', body: `Dein Inhalt (${targetLabel}) wurde nach einer Meldung entfernt bzw. gesperrt. Begründung: ${statement}` },
    en: { title: 'Content removed', body: `Your content (${targetLabel}) was removed or disabled after a report. Reasons: ${statement}` },
    fr: { title: 'Contenu retiré', body: `Votre contenu (${targetLabel}) a été retiré ou bloqué à la suite d’un signalement. Motifs : ${statement}` },
  }[locale];
  return { title: t.title, body: `${t.body}\n\n${REDRESS[locale]}` };
}
