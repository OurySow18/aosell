import type { Locale } from '@/lib/i18n';

import type { LegalDocument } from './types';

// Widerrufsbelehrung for goods (model of Annex 1 to Art. 246a § 1 (2) EGBGB),
// adapted to a marketplace: the seller is the contracting party. The order
// confirmation e-mail repeats it with the seller's name and address filled in
// (mirrors withdrawalPolicy in functions/src/mail.ts — change both together).

export const WITHDRAWAL_LAST_UPDATED = '2026-12-10';

export const WITHDRAWAL_POLICY: Record<Locale, LegalDocument> = {
  de: {
    eyebrow: 'Rechtliches',
    title: 'Widerrufsbelehrung',
    updatedLabel: 'Stand: {date}',
    sections: [
      {
        heading: 'Für wen gilt das?',
        body: [
          'Das Widerrufsrecht besteht, wenn du als Verbraucher bei einem gewerblichen Anbieter Waren kaufst, z. B. Lebensmittel mit langer Haltbarkeit, Kosmetik oder Textilien aus einem Shop. Ob ein Anbieter gewerblich ist, steht auf seiner Shop-Seite und im Warenkorb.',
          'Kein Widerrufsrecht besteht bei frisch zubereiteten Speisen, bei Waren, die nach deinen Wünschen angefertigt werden oder schnell verderben, und bei Käufen von privaten Anbietern.',
          'Vertragspartner ist der jeweilige Anbieter. Seinen Namen, seine Anschrift und seine E-Mail-Adresse findest du im Impressum auf seiner Shop-Seite und in deiner Bestellbestätigung.',
        ],
      },
      {
        heading: 'Widerrufsrecht',
        body: [
          'Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag, an dem Sie oder ein von Ihnen benannter Dritter, der nicht der Beförderer ist, die Waren in Besitz genommen haben bzw. hat.',
          'Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (dem Anbieter, Kontaktdaten siehe oben) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das unten stehende Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.',
          'Sie können den Vertrag auch direkt in der App oder auf der Website widerrufen: Öffnen Sie die Bestellung und tippen Sie auf „Vertrag widerrufen“. Den Eingang bestätigen wir Ihnen unverzüglich per E-Mail.',
          'Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.',
        ],
      },
      {
        heading: 'Folgen des Widerrufs',
        body: [
          'Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.',
          'Wir können die Rückzahlung verweigern, bis wir die Waren wieder zurückerhalten haben oder bis Sie den Nachweis erbracht haben, dass Sie die Waren zurückgesandt haben, je nachdem, welches der frühere Zeitpunkt ist.',
          'Sie haben die Waren unverzüglich und in jedem Fall spätestens binnen vierzehn Tagen ab dem Tag, an dem Sie uns über den Widerruf dieses Vertrags unterrichten, an uns zurückzusenden oder zu übergeben. Die Frist ist gewahrt, wenn Sie die Waren vor Ablauf der Frist von vierzehn Tagen absenden. Sie tragen die unmittelbaren Kosten der Rücksendung der Waren.',
          'Sie müssen für einen etwaigen Wertverlust der Waren nur aufkommen, wenn dieser Wertverlust auf einen zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise der Waren nicht notwendigen Umgang mit ihnen zurückzuführen ist.',
        ],
      },
      {
        heading: 'Ausschluss und vorzeitiges Erlöschen',
        body: [
          'Das Widerrufsrecht besteht nicht bei Verträgen über Waren, die nach Kundenspezifikation angefertigt werden, und über Waren, die schnell verderben können, insbesondere frisch zubereitete Speisen (§ 312g Abs. 2 Nr. 1 und 2 BGB).',
          'Es erlischt vorzeitig bei versiegelten Waren, die aus Gründen des Gesundheitsschutzes oder der Hygiene nicht zur Rückgabe geeignet sind, wenn ihre Versiegelung nach der Lieferung entfernt wurde (§ 312g Abs. 2 Nr. 3 BGB), z. B. geöffnete Kosmetik.',
        ],
      },
      {
        heading: 'Muster-Widerrufsformular',
        body: [
          '(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)',
          'An: [Name, Anschrift und E-Mail des Anbieters]\nHiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*):\nBestellt am (*) / erhalten am (*):\nName des/der Verbraucher(s):\nAnschrift des/der Verbraucher(s):\nUnterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier):\nDatum:\n(*) Unzutreffendes streichen.',
        ],
      },
    ],
  },
  en: {
    eyebrow: 'Legal',
    title: 'Right of withdrawal',
    updatedLabel: 'Last updated: {date}',
    sections: [
      {
        heading: 'When does it apply?',
        body: [
          'You have a right of withdrawal when you buy goods as a consumer from a business seller, for example long-life food, cosmetics or textiles from a shop. Whether a seller is a business is shown on their shop page and in the cart.',
          'There is no right of withdrawal for freshly prepared meals, for goods made to your specifications or liable to deteriorate rapidly, or for purchases from private sellers.',
          'Your contracting party is the seller. Their name, address and e-mail are in the legal notice on their shop page and in your order confirmation.',
        ],
      },
      {
        heading: 'Right of withdrawal',
        body: [
          'You have the right to withdraw from this contract within fourteen days without giving any reason. The withdrawal period expires after fourteen days from the day on which you, or a third party other than the carrier indicated by you, take physical possession of the goods.',
          'To exercise the right of withdrawal, you must inform us (the seller, contact details above) of your decision to withdraw from this contract by an unequivocal statement (e.g. a letter sent by post or an e-mail). You may use the model withdrawal form below, but it is not obligatory.',
          'You can also withdraw directly in the app or on the website: open the order and tap “Withdraw from contract”. We confirm receipt by e-mail without delay.',
          'To meet the withdrawal deadline, it is sufficient for you to send your communication concerning your exercise of the right of withdrawal before the withdrawal period has expired.',
        ],
      },
      {
        heading: 'Effects of withdrawal',
        body: [
          'If you withdraw from this contract, we shall reimburse to you all payments received from you, including the costs of delivery (with the exception of the supplementary costs resulting from your choice of a type of delivery other than the least expensive type of standard delivery offered by us), without undue delay and in any event not later than fourteen days from the day on which we are informed about your decision to withdraw from this contract. We will carry out such reimbursement using the same means of payment as you used for the initial transaction, unless you have expressly agreed otherwise; in any event, you will not incur any fees as a result of such reimbursement.',
          'We may withhold reimbursement until we have received the goods back or you have supplied evidence of having sent back the goods, whichever is the earliest.',
          'You shall send back the goods or hand them over to us without undue delay and in any event not later than fourteen days from the day on which you communicate your withdrawal from this contract to us. The deadline is met if you send back the goods before the period of fourteen days has expired. You will have to bear the direct cost of returning the goods.',
          'You are only liable for any diminished value of the goods resulting from handling other than what is necessary to establish the nature, characteristics and functioning of the goods.',
        ],
      },
      {
        heading: 'Exclusions',
        body: [
          'There is no right of withdrawal for goods made to the consumer’s specifications or liable to deteriorate rapidly, in particular freshly prepared meals (§ 312g (2) no. 1 and 2 BGB).',
          'The right expires early for sealed goods which are not suitable for return due to health protection or hygiene reasons if they were unsealed after delivery (§ 312g (2) no. 3 BGB), e.g. opened cosmetics.',
        ],
      },
      {
        heading: 'Model withdrawal form',
        body: [
          '(Complete and return this form only if you wish to withdraw from the contract.)',
          'To: [name, address and e-mail of the seller]\nI/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods (*):\nOrdered on (*) / received on (*):\nName of consumer(s):\nAddress of consumer(s):\nSignature of consumer(s) (only if this form is notified on paper):\nDate:\n(*) Delete as appropriate.',
        ],
      },
    ],
  },
  fr: {
    eyebrow: 'Informations légales',
    title: 'Droit de rétractation',
    updatedLabel: 'Mise à jour : {date}',
    sections: [
      {
        heading: 'Quand s’applique-t-il ?',
        body: [
          'Vous disposez d’un droit de rétractation lorsque vous achetez, en tant que consommateur, des biens à un vendeur professionnel : par exemple des aliments de longue conservation, des cosmétiques ou des textiles d’une boutique. Le statut du vendeur figure sur la page de sa boutique et dans le panier.',
          'Il n’y a pas de droit de rétractation pour les plats fraîchement préparés, les biens confectionnés selon vos spécifications ou qui se détériorent rapidement, ni pour les achats auprès de particuliers.',
          'Votre cocontractant est le vendeur. Son nom, son adresse et son e-mail figurent dans les mentions légales de sa boutique et dans votre confirmation de commande.',
        ],
      },
      {
        heading: 'Droit de rétractation',
        body: [
          'Vous avez le droit de vous rétracter du présent contrat sans donner de motif dans un délai de quatorze jours. Le délai de rétractation expire quatorze jours après le jour où vous-même, ou un tiers autre que le transporteur et désigné par vous, prenez physiquement possession des biens.',
          'Pour exercer le droit de rétractation, vous devez nous notifier (au vendeur, coordonnées ci-dessus) votre décision de vous rétracter du présent contrat au moyen d’une déclaration dénuée d’ambiguïté (par exemple une lettre envoyée par la poste ou un e-mail). Vous pouvez utiliser le modèle de formulaire de rétractation ci-dessous, mais ce n’est pas obligatoire.',
          'Vous pouvez aussi vous rétracter directement dans l’app ou sur le site : ouvrez la commande et touchez « Se rétracter du contrat ». Nous vous confirmons la réception sans délai par e-mail.',
          'Pour que le délai de rétractation soit respecté, il suffit que vous transmettiez votre communication relative à l’exercice du droit de rétractation avant l’expiration du délai.',
        ],
      },
      {
        heading: 'Effets de la rétractation',
        body: [
          'En cas de rétractation de votre part du présent contrat, nous vous rembourserons tous les paiements reçus de vous, y compris les frais de livraison (à l’exception des frais supplémentaires découlant du fait que vous avez choisi, le cas échéant, un mode de livraison autre que le mode moins coûteux de livraison standard proposé par nous) sans retard excessif et, en tout état de cause, au plus tard quatorze jours à compter du jour où nous sommes informés de votre décision de rétractation du présent contrat. Nous procéderons au remboursement en utilisant le même moyen de paiement que celui que vous aurez utilisé pour la transaction initiale, sauf si vous convenez expressément d’un moyen différent ; en tout état de cause, ce remboursement n’occasionnera pas de frais pour vous.',
          'Nous pouvons différer le remboursement jusqu’à ce que nous ayons reçu le bien ou jusqu’à ce que vous ayez fourni une preuve d’expédition du bien, la date retenue étant celle du premier de ces faits.',
          'Vous devrez renvoyer ou rendre le bien sans retard excessif et, en tout état de cause, au plus tard quatorze jours après que vous nous aurez communiqué votre décision de rétractation du présent contrat. Ce délai est réputé respecté si vous renvoyez le bien avant l’expiration du délai de quatorze jours. Vous devrez prendre en charge les frais directs de renvoi du bien.',
          'Votre responsabilité est engagée uniquement à l’égard de la dépréciation du bien résultant de manipulations autres que celles nécessaires pour établir la nature, les caractéristiques et le bon fonctionnement de ce bien.',
        ],
      },
      {
        heading: 'Exceptions',
        body: [
          'Il n’y a pas de droit de rétractation pour les biens confectionnés selon les spécifications du consommateur ou susceptibles de se détériorer rapidement, notamment les plats fraîchement préparés (§ 312g al. 2 n° 1 et 2 BGB).',
          'Le droit s’éteint de manière anticipée pour les biens scellés qui ne peuvent être renvoyés pour des raisons d’hygiène ou de protection de la santé s’ils ont été descellés après la livraison (§ 312g al. 2 n° 3 BGB), par exemple des cosmétiques ouverts.',
        ],
      },
      {
        heading: 'Modèle de formulaire de rétractation',
        body: [
          '(Veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat.)',
          'À l’attention de : [nom, adresse et e-mail du vendeur]\nJe/Nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente du bien (*) ci-dessous :\nCommandé le (*) / reçu le (*) :\nNom du (des) consommateur(s) :\nAdresse du (des) consommateur(s) :\nSignature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) :\nDate :\n(*) Rayez la mention inutile.',
        ],
      },
    ],
  },
};
