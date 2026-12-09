// Short public code of a listing (dish or product), e.g. "DGT8MH". Anyone can
// type it in a post caption or the search bar to reach the listing.
// Codes are assigned server-side (functions/src/listing-codes.ts mirrors the
// alphabet and rule below) and reserved in `listing_codes/{code}`.

/** No 0/O, 1/I/L: a code read aloud or copied by hand stays unambiguous. */
export const LISTING_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const LISTING_CODE_LENGTH = 6;

const CODE_CHARS = `[${LISTING_CODE_ALPHABET}]`;
const STRICT = new RegExp(`^${CODE_CHARS}{${LISTING_CODE_LENGTH}}$`);
const HAS_DIGIT = /[2-9]/;
const HAS_LETTER = /[A-Z]/;

/**
 * Every code mixes letters and digits, so ordinary words in a caption
 * ("BREMEN", "MERCI") are never taken for one.
 */
export function isListingCode(value: string) {
  return STRICT.test(value) && HAS_DIGIT.test(value) && HAS_LETTER.test(value);
}

/** "dgt8mh " → "DGT8MH", or null when it cannot be a code. */
export function normalizeListingCode(value: string): string | null {
  const code = value.trim().replace(/^#/, '').toUpperCase();
  return isListingCode(code) ? code : null;
}

export function generateListingCode(random: () => number = Math.random): string {
  for (;;) {
    let code = '';
    for (let i = 0; i < LISTING_CODE_LENGTH; i += 1) {
      code += LISTING_CODE_ALPHABET[Math.floor(random() * LISTING_CODE_ALPHABET.length)];
    }
    if (isListingCode(code)) return code;
  }
}

export type CaptionPart = { text: string; code?: string };

const TOKEN = /[A-Za-z0-9]+/g;

/**
 * Splits a caption into plain text and code candidates (case-insensitive,
 * whole words only). Candidates still have to resolve to a listing before
 * they are shown as links.
 */
export function splitCaptionCodes(caption: string): CaptionPart[] {
  const parts: CaptionPart[] = [];
  let last = 0;
  for (const match of caption.matchAll(TOKEN)) {
    const code = match[0].length === LISTING_CODE_LENGTH ? normalizeListingCode(match[0]) : null;
    if (!code) continue;
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: caption.slice(last, start) });
    parts.push({ text: match[0], code });
    last = start + match[0].length;
  }
  if (last < caption.length) parts.push({ text: caption.slice(last) });
  return parts;
}

export function captionCodes(caption: string): string[] {
  return [...new Set(splitCaptionCodes(caption).flatMap((part) => (part.code ? [part.code] : [])))];
}
