// Consumer-law rules every app applies the same way (German and EU law).
//
// - Trader or private seller (§ 312l BGB, Art. 6a Directive 2011/83/EU): a
//   marketplace must say whether the seller is a business. Consumer rights
//   (withdrawal, warranty rules for consumers) only apply against a business.
// - Right of withdrawal (§§ 312g, 355, 356 BGB): 14 days for distance sales by
//   a business. Freshly prepared meals are excluded (§ 312g (2) no. 1 and 2:
//   made to order, perishable), and so are shop products the seller marks as
//   perishable (fresh fish, vegetables…). Other shop products keep the right.
// - Withdrawal button (§ 356a BGB, since 19 June 2026): while the right runs,
//   the buyer must be able to withdraw online in two steps, and gets a receipt
//   on a durable medium (e-mail, sent by the server).
// - Prices (PAngV § 3, § 6): total prices including VAT, plus delivery costs.
//   Small businesses (§ 19 UStG) charge no VAT and say so instead.

import type { BusinessInfo } from './business';
import type { Listing, Order, OrderItem, SellerProfile } from './types';

export type LegalLocale = 'en' | 'fr' | 'de';
type Localized = Record<LegalLocale, string>;

export const WITHDRAWAL_PERIOD_DAYS = 14;

// ── Trader or private seller ───────────────────────────────────────────

export type TraderStatus = 'trader' | 'private';

/**
 * Restaurants and shops are always businesses. A home cook counts as one once
 * they publish an Impressum (business info); otherwise the platform shows
 * them as a private seller, as they declared.
 */
export function sellerTraderStatus(seller: Pick<SellerProfile, 'type'> & { business?: BusinessInfo }): TraderStatus {
  return seller.type !== 'individual' || seller.business ? 'trader' : 'private';
}

export const TRADER_STATUS_LABELS: Record<TraderStatus, Localized> = {
  trader: { en: 'Business seller', fr: 'Vendeur professionnel', de: 'Gewerblicher Anbieter' },
  private: { en: 'Private seller', fr: 'Vendeur particulier', de: 'Privater Anbieter' },
};

export const TRADER_STATUS_HINTS: Record<TraderStatus, Localized> = {
  trader: {
    en: 'EU consumer protection law applies to your purchase.',
    fr: 'Le droit européen de la consommation s’applique à votre achat.',
    de: 'Für deinen Kauf gilt das Verbraucherschutzrecht der EU.',
  },
  private: {
    en: 'This seller declared they are not a business: EU consumer rights (e.g. the right of withdrawal) do not apply to this purchase.',
    fr: 'Ce vendeur a déclaré ne pas être un professionnel : les droits du consommateur de l’UE (par exemple le droit de rétractation) ne s’appliquent pas à cet achat.',
    de: 'Dieser Anbieter hat erklärt, kein Unternehmer zu sein: Verbraucherrechte nach EU-Recht (z. B. das Widerrufsrecht) gelten für diesen Kauf nicht.',
  },
};

// ── Prices ─────────────────────────────────────────────────────────────

export type VatNote = 'vatIncluded' | 'smallBusiness' | 'privateSeller';

export function sellerVatNote(seller: Pick<SellerProfile, 'type'> & { business?: BusinessInfo }): VatNote {
  if (sellerTraderStatus(seller) === 'private') return 'privateSeller';
  return seller.business?.smallBusiness ? 'smallBusiness' : 'vatIncluded';
}

export const VAT_NOTE_LABELS: Record<VatNote, Localized> = {
  vatIncluded: { en: 'Prices incl. VAT, plus delivery', fr: 'Prix TTC, livraison en sus', de: 'Preise inkl. MwSt., zzgl. Lieferkosten' },
  smallBusiness: {
    en: 'No VAT charged (§ 19 UStG), plus delivery',
    fr: 'TVA non applicable (§ 19 UStG), livraison en sus',
    de: 'Kein Ausweis der USt. (§ 19 UStG), zzgl. Lieferkosten',
  },
  privateSeller: { en: 'Private sale, no VAT, plus delivery', fr: 'Vente entre particuliers, sans TVA, livraison en sus', de: 'Privatverkauf ohne MwSt., zzgl. Lieferkosten' },
};

// ── Right of withdrawal ────────────────────────────────────────────────

/** Whether buying this listing from a business comes with the 14-day right of withdrawal. */
export function listingHasWithdrawalRight(listing: Pick<Listing, 'type' | 'product'> | undefined): boolean {
  if (!listing || listing.type !== 'product' || !listing.product) return false;
  return !(listing.product.kind === 'food' && listing.product.perishable);
}

/** Order statuses in which a withdrawal can still be declared (paid and not cancelled). */
export const WITHDRAWABLE_STATUSES: readonly Order['status'][] = ['paid', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];

export type WithdrawalState =
  | { kind: 'none'; reason: 'privateSeller' | 'excludedItems' | 'status' }
  | { kind: 'open'; items: OrderItem[]; deadline?: string }
  | { kind: 'expired'; deadline: string }
  | { kind: 'declared'; declaredAt: string };

/** When the goods reached the buyer (the 'delivered' timeline entry). */
export function orderDeliveredAt(order: Pick<Order, 'timeline'>): string | undefined {
  return order.timeline.find((entry) => entry.status === 'delivered')?.at;
}

/**
 * Last moment to withdraw: the period starts the day after delivery and ends
 * at the end of the 14th day (§§ 187, 188 BGB), Berlin time is approximated by
 * the device's local day.
 */
export function withdrawalDeadline(deliveredAt: string): string {
  const end = new Date(deliveredAt);
  end.setDate(end.getDate() + WITHDRAWAL_PERIOD_DAYS);
  end.setHours(23, 59, 59, 999);
  return end.toISOString();
}

export function orderWithdrawalState(order: Order, now: Date = new Date()): WithdrawalState {
  if (order.withdrawal) return { kind: 'declared', declaredAt: order.withdrawal.declaredAt };
  if (order.sellerTraderStatus !== 'trader') return { kind: 'none', reason: 'privateSeller' };
  const items = order.items.filter((item) => item.withdrawalRight);
  if (!items.length) return { kind: 'none', reason: 'excludedItems' };
  if (!WITHDRAWABLE_STATUSES.includes(order.status)) return { kind: 'none', reason: 'status' };
  const deliveredAt = orderDeliveredAt(order);
  if (!deliveredAt) return { kind: 'open', items };
  const deadline = withdrawalDeadline(deliveredAt);
  return now.getTime() <= new Date(deadline).getTime() ? { kind: 'open', items, deadline } : { kind: 'expired', deadline };
}

export type WithdrawalIssue = 'nameMissing' | 'emailInvalid' | 'noItems';

export function validateWithdrawal(input: { name: string; email: string; itemIds: readonly string[] }): WithdrawalIssue[] {
  const issues: WithdrawalIssue[] = [];
  if (!input.name.trim()) issues.push('nameMissing');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) issues.push('emailInvalid');
  if (!input.itemIds.length) issues.push('noItems');
  return issues;
}

// ── Reports of illegal content (Digital Services Act, Art. 16) ─────────

export type ReportTargetType = 'post' | 'comment' | 'listing' | 'seller';

export type ReportReason =
  | 'illegalProduct'
  | 'foodSafety'
  | 'productSafety'
  | 'intellectualProperty'
  | 'fraud'
  | 'hate'
  | 'violence'
  | 'minors'
  | 'privacy'
  | 'other';

export const REPORT_REASONS: readonly ReportReason[] = [
  'illegalProduct',
  'foodSafety',
  'productSafety',
  'intellectualProperty',
  'fraud',
  'hate',
  'violence',
  'minors',
  'privacy',
  'other',
];

export const REPORT_REASON_LABELS: Record<ReportReason, Localized> = {
  illegalProduct: { en: 'Illegal or banned product', fr: 'Produit illégal ou interdit', de: 'Illegales oder verbotenes Produkt' },
  foodSafety: { en: 'Food safety or hygiene', fr: 'Sécurité alimentaire ou hygiène', de: 'Lebensmittelsicherheit oder Hygiene' },
  productSafety: { en: 'Unsafe product or missing labelling', fr: 'Produit dangereux ou étiquetage manquant', de: 'Unsicheres Produkt oder fehlende Kennzeichnung' },
  intellectualProperty: { en: 'Copyright, trademark or counterfeit', fr: 'Droit d’auteur, marque ou contrefaçon', de: 'Urheberrecht, Marke oder Fälschung' },
  fraud: { en: 'Scam, fraud or misleading offer', fr: 'Arnaque, fraude ou offre trompeuse', de: 'Betrug oder irreführendes Angebot' },
  hate: { en: 'Hate speech, insults or harassment', fr: 'Discours de haine, insultes ou harcèlement', de: 'Hassrede, Beleidigung oder Belästigung' },
  violence: { en: 'Violence or threats', fr: 'Violence ou menaces', de: 'Gewalt oder Drohungen' },
  minors: { en: 'Danger to minors', fr: 'Danger pour les mineurs', de: 'Gefährdung von Minderjährigen' },
  privacy: { en: 'Personal data or images without consent', fr: 'Données ou images personnelles sans accord', de: 'Personenbezogene Daten oder Bilder ohne Einwilligung' },
  other: { en: 'Other illegal content', fr: 'Autre contenu illégal', de: 'Sonstiger rechtswidriger Inhalt' },
};

export const REPORT_TARGET_LABELS: Record<ReportTargetType, Localized> = {
  post: { en: 'Post', fr: 'Publication', de: 'Beitrag' },
  comment: { en: 'Comment', fr: 'Commentaire', de: 'Kommentar' },
  listing: { en: 'Item', fr: 'Article', de: 'Artikel' },
  seller: { en: 'Shop', fr: 'Boutique', de: 'Shop' },
};

export type ReportStatus = 'open' | 'actioned' | 'dismissed';

export interface ReportDecision {
  /** 'removed': content taken down; 'none': no action. */
  action: 'removed' | 'none';
  /** Statement of reasons sent to the reporter and the content owner (DSA Art. 17). */
  statement: string;
  decidedAt: string;
  decidedByUserId: string;
}

export interface ContentReport {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  /** For comments: the post the comment belongs to. */
  parentId?: string;
  /** Seller who owns the content, when known. */
  sellerId?: string;
  reason: ReportReason;
  explanation: string;
  reporterUserId?: string;
  reporterName?: string;
  reporterEmail?: string;
  /** The reporter confirmed the notice is accurate and complete (DSA Art. 16 (2) d). */
  goodFaith: boolean;
  status: ReportStatus;
  decision?: ReportDecision;
  createdAt: string;
}

export const REPORT_EXPLANATION_MIN = 10;
export const REPORT_EXPLANATION_MAX = 2000;

export type ReportIssue = 'explanationTooShort' | 'explanationTooLong' | 'emailInvalid' | 'goodFaithMissing';

/** Signed-out reporters must leave an e-mail so we can confirm receipt and our decision. */
export function validateReport(input: { explanation: string; email?: string; signedIn: boolean; goodFaith: boolean }): ReportIssue[] {
  const issues: ReportIssue[] = [];
  const length = input.explanation.trim().length;
  if (length < REPORT_EXPLANATION_MIN) issues.push('explanationTooShort');
  if (length > REPORT_EXPLANATION_MAX) issues.push('explanationTooLong');
  const email = input.email?.trim() ?? '';
  if ((!input.signedIn || email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) issues.push('emailInvalid');
  if (!input.goodFaith) issues.push('goodFaithMissing');
  return issues;
}
