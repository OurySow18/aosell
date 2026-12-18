import { weekKey, weeklyRemaining } from '@aosell/core/weekly-portions';
import { isOutOfStock } from '@aosell/core/seller-orders';
import { formatEuroInput, parseEuroInput } from '@/lib/money-input';

describe('weekKey (ISO weeks, German time)', () => {
  it('numbers weeks from Monday', () => {
    expect(weekKey(new Date('2026-12-14T10:00:00Z'))).toBe('2026-W51'); // Monday
    expect(weekKey(new Date('2026-12-20T20:00:00Z'))).toBe('2026-W51'); // Sunday 21:00 in Berlin
    expect(weekKey(new Date('2026-12-21T08:00:00Z'))).toBe('2026-W52'); // next Monday
  });

  it('uses German midnight, not UTC', () => {
    // Sunday 23:30 UTC is already Monday 00:30 in Berlin.
    expect(weekKey(new Date('2026-12-20T23:30:00Z'))).toBe('2026-W52');
  });

  it('puts early January in the previous ISO year when needed', () => {
    expect(weekKey(new Date('2027-01-01T12:00:00Z'))).toBe('2026-W53');
    expect(weekKey(new Date('2027-01-04T12:00:00Z'))).toBe('2027-W01');
  });
});

describe('weeklyRemaining', () => {
  const at = new Date('2026-12-16T12:00:00Z');

  it('is undefined without a weekly limit', () => {
    expect(weeklyRemaining({ inventory: {} }, at)).toBeUndefined();
  });

  it('subtracts this week only', () => {
    const listing = { inventory: { weeklyPortions: 20 }, weekSales: { '2026-W51': 12, '2026-W50': 20 } };
    expect(weeklyRemaining(listing, at)).toBe(8);
  });

  it('never goes below zero, and counts as out of stock', () => {
    const listing = { inventory: { isUnlimited: true, weeklyPortions: 5 }, weekSales: { [weekKey(new Date())]: 7 } };
    expect(weeklyRemaining(listing)).toBe(0);
    expect(isOutOfStock(listing)).toBe(true);
  });
});

describe('euro price input', () => {
  it('reads commas, dots and the euro sign', () => {
    expect(parseEuroInput('12,50')).toBe(1250);
    expect(parseEuroInput('12.5')).toBe(1250);
    expect(parseEuroInput('8 €')).toBe(800);
    expect(parseEuroInput('0,99')).toBe(99);
  });

  it('refuses what is not an amount', () => {
    expect(parseEuroInput('')).toBeNull();
    expect(parseEuroInput('abc')).toBeNull();
    expect(parseEuroInput('1,234')).toBeNull();
    expect(parseEuroInput('-3')).toBeNull();
  });

  it('formats cents back for the field', () => {
    expect(formatEuroInput(1250)).toBe('12,50');
    expect(formatEuroInput(800)).toBe('8');
    expect(formatEuroInput(0)).toBe('');
  });
});
