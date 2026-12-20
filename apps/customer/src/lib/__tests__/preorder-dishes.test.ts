import { emptyCookProfile, validateCookProfile } from '@aosell/core/culinary';
import { canOrderNow, cartTiming, formatSlot, isWholeDaySlot, listingOrdering, validateCartSlot } from '@aosell/core/preorder';
import { weekKey } from '@aosell/core/weekly-portions';

// Sunday 20 December 2026, 10:00 local time.
const NOW = new Date(2026, 11, 20, 10, 0);
const local = (iso: string) => {
  const date = new Date(iso);
  return `${date.getDate()}/${date.getMonth() + 1} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const dish = (extra: Record<string, unknown> = {}) => ({ id: 'd1', inventory: { weeklyPortions: 5 }, ...extra });
const homeCook = { type: 'individual' as const, cook: emptyCookProfile({ ordering: { mode: 'onDemand' } }) };
const restaurant = {
  type: 'restaurant' as const,
  cook: emptyCookProfile({ ordering: { mode: 'both', minLeadTimeHours: 0 }, schedule: [{ day: 'sat', opensAt: '12:00', closesAt: '14:00' }] }),
};

describe('pre-ordering a home cook\'s dishes: by day', () => {
  it('orders a dish served every day right now', () => {
    expect(listingOrdering(homeCook, dish(), NOW)).toEqual({ kind: 'now' });
  });

  it('pre-orders a dish served on Saturday only, for next Saturday, the whole day', () => {
    const ordering = listingOrdering(homeCook, dish({ availability: { days: ['sat'] } }), NOW);
    expect(ordering.kind).toBe('preorder');
    if (ordering.kind !== 'preorder') return;
    expect(local(ordering.firstSlot.startsAt)).toBe('26/12 00:00');
    expect(local(ordering.firstSlot.endsAt)).toBe('26/12 23:59');
    expect(isWholeDaySlot(ordering.firstSlot)).toBe(true);
    expect(formatSlot(ordering.firstSlot, 'fr-FR')).toBe('samedi 26 décembre');
  });

  it('keeps the dish hours when it has some', () => {
    const ordering = listingOrdering(homeCook, dish({ availability: { days: ['sat'], from: '12:00', until: '15:00' } }), NOW);
    if (ordering.kind !== 'preorder') throw new Error('expected a pre-order');
    expect([local(ordering.firstSlot.startsAt), local(ordering.firstSlot.endsAt)]).toEqual(['26/12 12:00', '26/12 15:00']);
    expect(isWholeDaySlot(ordering.firstSlot)).toBe(false);
  });

  it('pre-orders a dish sold out this week for next week', () => {
    const ordering = listingOrdering(homeCook, dish({ weekSales: { [weekKey(NOW)]: 5 } }), NOW);
    expect(ordering.kind).toBe('preorder');
    if (ordering.kind === 'preorder') expect(local(ordering.firstSlot.startsAt)).toBe('21/12 00:00');
  });

  it('offers one day per serving day, in weeks with enough portions', () => {
    const items = [{ listing: dish({ availability: { days: ['sat'] }, weekSales: { [weekKey(new Date(2026, 11, 26))]: 4 } }), quantity: 2 }];
    const timing = cartTiming(homeCook, items, NOW);
    expect(timing).toMatchObject({ asapAllowed: false, showWhen: true, byDay: true });
    // This Saturday has 1 portion left for 2 wanted: the first day is the Saturday after.
    expect(timing.slots.map((slot) => local(slot.startsAt))).toEqual(['2/1 00:00']);
  });

  it('requires a day when the dish cannot be ordered now, and refuses another day', () => {
    const items = [{ listing: dish({ availability: { days: ['sat'] } }), quantity: 1 }];
    expect(validateCartSlot(homeCook, items, undefined, NOW)).toBe('slotRequired');
    const monday = { startsAt: new Date(2026, 11, 21).toISOString(), endsAt: new Date(2026, 11, 21, 23, 59).toISOString() };
    expect(validateCartSlot(homeCook, items, monday, NOW)).toBe('slotUnavailable');
    expect(validateCartSlot(homeCook, items, cartTiming(homeCook, items, NOW).slots[0], NOW)).toBeNull();
  });

  it('needs no opening hours from a home cook', () => {
    expect(canOrderNow({ type: 'individual', cook: emptyCookProfile({ ordering: { mode: 'both' }, schedule: [] }) }, NOW)).toBe(true);
    expect(validateCookProfile(emptyCookProfile({ ordering: { mode: 'both' }, schedule: [] }), 'individual')).not.toContain('noSchedule');
    expect(validateCookProfile(emptyCookProfile({ ordering: { mode: 'both' }, schedule: [] }), 'restaurant')).toContain('noSchedule');
  });
});

describe('pre-ordering at a restaurant: 30-minute slots in opening hours', () => {
  it('offers slots in the opening hours of a day the dish is served', () => {
    const timing = cartTiming(restaurant, [{ listing: dish({ availability: { days: ['sat'] } }), quantity: 1 }], NOW);
    expect(timing.byDay).toBe(false);
    expect(timing.slots.slice(0, 4).map((slot) => local(slot.startsAt))).toEqual(['26/12 12:00', '26/12 12:30', '26/12 13:00', '26/12 13:30']);
  });
});
