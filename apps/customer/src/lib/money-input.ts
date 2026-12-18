// Prices are typed in euros ("12,50", "12.5", "12 €"), stored in cents.

/** "12,50" → 1250; null when it is not a valid amount. */
export function parseEuroInput(input: string): number | null {
  const cleaned = input.replace(/€/g, '').replace(/\s/g, '').replace(',', '.');
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

/** 1250 → "12,50" (the input field's starting value). */
export function formatEuroInput(cents: number, decimalSeparator = ','): string {
  if (!cents) return '';
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  return rest ? `${euros}${decimalSeparator}${String(rest).padStart(2, '0')}` : String(euros);
}
