import {
  LISTING_CODE_ALPHABET,
  captionCodes,
  generateListingCode,
  isListingCode,
  normalizeListingCode,
  splitCaptionCodes,
} from '@aosell/core/listing-codes';

describe('listing codes', () => {
  it('generates 6-character codes with letters and digits only from the alphabet', () => {
    for (let i = 0; i < 500; i += 1) {
      const code = generateListingCode();
      expect(code).toHaveLength(6);
      expect([...code].every((char) => LISTING_CODE_ALPHABET.includes(char))).toBe(true);
      expect(isListingCode(code)).toBe(true);
    }
  });

  it('never takes a plain word or ambiguous characters for a code', () => {
    expect(isListingCode('DGT8MH')).toBe(true);
    expect(isListingCode('BREMEN')).toBe(false); // no digit
    expect(isListingCode('234567')).toBe(false); // no letter
    expect(isListingCode('DGT0MH')).toBe(false); // 0 is not in the alphabet
    expect(isListingCode('DGT8M')).toBe(false);
  });

  it('normalizes what people type', () => {
    expect(normalizeListingCode(' dgt8mh ')).toBe('DGT8MH');
    expect(normalizeListingCode('#DGT8MH')).toBe('DGT8MH');
    expect(normalizeListingCode('merci')).toBeNull();
  });

  it('finds codes in a caption, whole words only, keeping the rest of the text', () => {
    const caption = 'Le yassa DGT8MH est de retour ! Aussi k7pq2x. BREMEN XDGT8MH';
    expect(captionCodes(caption)).toEqual(['DGT8MH', 'K7PQ2X']);
    const parts = splitCaptionCodes(caption);
    expect(parts.map((part) => part.text).join('')).toBe(caption);
    expect(parts.filter((part) => part.code).map((part) => part.text)).toEqual(['DGT8MH', 'k7pq2x']);
  });
});
