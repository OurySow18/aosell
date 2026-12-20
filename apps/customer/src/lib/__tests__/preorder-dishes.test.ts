import { cartTiming, listingOrdering, validateCartSlot } from '@aosell/core/preorder';
import { weekKey } from '@aosell/core/weekly-portions';

// Sunday 20 December 2026, 10:00 local time.
const NOW = new Date(2026, 11, 20, 10, 0);
const local = (iso: string) => {
  const date = new Date(iso);
  return `${date.getDate()}/${date.getMonth() + 1} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const dish = (extra: Record<string, unknown> = {}) => ({ id: 'd1', inventory: { weeklyPortions: 5 }, ...extra });
const onDemandSeller = { cook: undefined };

describe('pre-ordering dishes at any time', () => {
  it('orders a dish served every day right now', () => {
    expect(listingOrdering(onDemandSeller, dish(), NOW)).toEqual({ kind: 'now' });
  });

  it('pre-orders a dish served on Saturday only, for next Saturday', () => {
    const ordering = listingOrdering(onDemandSeller, dish({ availability: { days: ['sat'] } }), NOW);
    expect(ordering.kind).toBe('preorder');
    if (ordering.kind === 'preorder') expect(local(ordering.firstSlot.startsAt)).toBe('26/12 11:00');
  });

  it('pre-orders a dish sold out this week for next week', () => {
    const soldOut = dish({ weekSales: { [weekKey(NOW)]: 5 } });
    const ordering = listingOrdering(onDemandSeller, soldOut, NOW);
    expect(ordering.kind).toBe('preorder');
    if (ordering.kind === 'preorder') expect(local(ordering.firstSlot.startsAt)).toBe('21/12 11:00');
  });

  it('offers only slots on serving days and in weeks with enough portions', () => {
    const items = [{ listing: dish({ availability: { days: ['sat'] }, weekSales: { [weekKey(new Date(2026, 11, 26))]: 4 } }), quantity: 2 }];
    const timing = cartTiming(onDemandSeller, items, NOW);
    expect(timing.asapAllowed).toBe(false);
    expect(timing.showWhen).toBe(true);
    // This Saturday has 1 portion left for 2 wanted: the first slot is the Saturday after.
    expect(local(timing.slots[0].startsAt)).toBe('2/1 11:00');
    expect(timing.slots.every((slot) => new Date(slot.startsAt).getDay() === 6)).toBe(true);
  });

  it('requires a slot when the dish cannot be ordered now, and refuses one on another day', () => {
    const items = [{ listing: dish({ availability: { days: ['sat'] } }), quantity: 1 }];
    expect(validateCartSlot(onDemandSeller, items, undefined, NOW)).toBe('slotRequired');
    const monday = { startsAt: new Date(2026, 11, 21, 12).toISOString(), endsAt: new Date(2026, 11, 21, 12, 30).toISOString() };
    expect(validateCartSlot(onDemandSeller, items, monday, NOW)).toBe('slotUnavailable');
    const saturday = cartTiming(onDemandSeller, items, NOW).slots[0];
    expect(validateCartSlot(onDemandSeller, items, saturday, NOW)).toBeNull();
  });
});
