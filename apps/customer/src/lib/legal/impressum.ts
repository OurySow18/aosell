import type { Locale } from '@/lib/i18n';

import {
  LEGAL_CONTACT_EMAIL as EMAIL,
  LEGAL_OPERATOR as OPERATOR,
  LEGAL_PHONE,
  LEGAL_VAT_ID,
  legalAddressLines,
  type LegalDocument,
} from './types';

// Impressum of the platform (§ 5 DDG), with the contact points the Digital
// Services Act asks for (Art. 11 and 12). Each shop has its own Impressum on
// its page (packages/core/business.ts).

export const IMPRESSUM_LAST_UPDATED = '2026-12-10';

function lines(locale: Locale, labels: { phone: string; email: string; vat: string }) {
  return [
    OPERATOR,
    ...legalAddressLines(locale),
    `${labels.email}: ${EMAIL}`,
    LEGAL_PHONE ? `${labels.phone}: ${LEGAL_PHONE}` : '',
    LEGAL_VAT_ID ? `${labels.vat}: ${LEGAL_VAT_ID}` : '',
  ].filter(Boolean);
}

export const IMPRESSUM: Record<Locale, LegalDocument> = {
  de: {
    eyebrow: 'Rechtliches',
    title: 'Impressum',
    updatedLabel: 'Stand: {date}',
    sections: [
      {
        heading: 'Angaben gemäß § 5 DDG',
        body: [lines('de', { phone: 'Telefon', email: 'E-Mail', vat: 'USt-IdNr.' }).join('\n')],
      },
      {
        heading: 'Plattform',
        body: [
          'AoSell ist ein Online-Marktplatz für Speisen und Waren lokaler Anbieter. Kaufverträge über Speisen und Waren kommen zwischen dir und dem jeweiligen Anbieter zustande. Die Angaben zu jedem Anbieter (Impressum) findest du auf seiner Shop-Seite.',
        ],
      },
      {
        heading: 'Kontaktstelle nach Art. 11 und 12 DSA',
        body: [
          `Für Behörden, die EU-Kommission, das Gremium für digitale Dienste sowie für Nutzerinnen und Nutzer: ${EMAIL}. Wir kommunizieren auf Deutsch, Englisch und Französisch.`,
          'Rechtswidrige Inhalte kannst du direkt in der App über „Melden“ bei jedem Beitrag, Artikel oder Shop anzeigen.',
        ],
      },
      {
        heading: 'Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV',
        body: [`${OPERATOR}, Anschrift wie oben.`],
      },
      {
        heading: 'Verbraucherstreitbeilegung',
        body: [
          'Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.',
        ],
      },
    ],
  },
  en: {
    eyebrow: 'Legal',
    title: 'Legal notice (Impressum)',
    updatedLabel: 'Last updated: {date}',
    sections: [
      {
        heading: 'Information under § 5 DDG',
        body: [lines('en', { phone: 'Phone', email: 'E-mail', vat: 'VAT ID' }).join('\n')],
      },
      {
        heading: 'Platform',
        body: [
          'AoSell is an online marketplace for meals and goods from local sellers. Contracts for meals and goods are concluded between you and the seller. Each seller’s legal notice is on their shop page.',
        ],
      },
      {
        heading: 'Points of contact under Art. 11 and 12 DSA',
        body: [
          `For authorities, the European Commission, the European Board for Digital Services and for users: ${EMAIL}. We communicate in German, English and French.`,
          'You can report illegal content directly in the app with “Report” on any post, item or shop.',
        ],
      },
      {
        heading: 'Responsible for content under § 18 (2) MStV',
        body: [`${OPERATOR}, address as above.`],
      },
      {
        heading: 'Consumer dispute resolution',
        body: ['We are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.'],
      },
    ],
  },
  fr: {
    eyebrow: 'Informations légales',
    title: 'Mentions légales (Impressum)',
    updatedLabel: 'Mise à jour : {date}',
    sections: [
      {
        heading: 'Informations selon le § 5 DDG',
        body: [lines('fr', { phone: 'Téléphone', email: 'E-mail', vat: 'N° de TVA' }).join('\n')],
      },
      {
        heading: 'Plateforme',
        body: [
          'AoSell est une place de marché en ligne pour les plats et produits de vendeurs locaux. Les contrats portant sur les plats et produits sont conclus entre vous et le vendeur. Les mentions légales de chaque vendeur figurent sur la page de sa boutique.',
        ],
      },
      {
        heading: 'Points de contact selon les art. 11 et 12 du DSA',
        body: [
          `Pour les autorités, la Commission européenne, le Comité européen des services numériques et les utilisateurs : ${EMAIL}. Nous communiquons en allemand, en anglais et en français.`,
          'Vous pouvez signaler un contenu illicite directement dans l’app avec « Signaler » sur chaque publication, article ou boutique.',
        ],
      },
      {
        heading: 'Responsable du contenu selon le § 18 al. 2 MStV',
        body: [`${OPERATOR}, adresse ci-dessus.`],
      },
      {
        heading: 'Règlement des litiges de consommation',
        body: ['Nous ne sommes ni disposés ni tenus à participer à une procédure de règlement des litiges devant un organisme de médiation de la consommation.'],
      },
    ],
  },
};
