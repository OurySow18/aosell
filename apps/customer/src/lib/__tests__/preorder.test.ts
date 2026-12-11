import { emptyCookProfile, type CookProfile } from '@aosell/core/culinary';
import {
  availableSlots,
  canOrderNow,
  formatSlot,
  localIsoDate,
  offersSlots,
  sellerOrderingMode,
  slotsByDay,
  validateSlotChoice,
} from '@aosell/core/preorder';
import { sellerOrderChange } from '@aosell/core/seller-orders';

// Wednesday 16 December 2026, 10:00 local time.
const NOW = new Date(2026, 11, 16, 10, 0);

function seller(overrides: Partial<CookProfile> = {}) {
  return {
    cook: emptyCookProfile({
      ordering: { mode: 'both', minLeadTimeHours: 2 },
      schedule: [
        { day: 'wed', opensAt: '09:00', closesAt: '14:00' },
        { day: 'thu', opensAt: '12:00', closesAt: '13:00' },
      ],
      ...overrides,
    }),
  };
}

const local = (iso: string) => {
  const date = new Date(iso);
  return `${localIsoDate(date)} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

describe('ordering mode', () => {
  it('defaults to "order now" without a kitchen profile', () => {
    expect(sellerOrderingMode(undefined)).toBe('onDemand');
    expect(offersSlots({})).toBe(false);
    expect(canOrderNow({}, NOW)).toBe(true);
    expect(availableSlots({}, NOW)).toEqual([]);
  });
});

describe('availableSlots', () => {
  it('starts after the lead time, in 30-minute steps inside opening hours', () => {
    const slots = availableSlots(seller(), NOW).map((slot) => local(slot.startsAt));
    // Today: 12:00 (10:00 + 2 h) to 13:30; Thursday 12:00 and 12:30.
    expect(slots.slice(0, 4)).toEqual(['2026-12-16 12:00', '2026-12-16 12:30', '2026-12-16 13:00', '2026-12-16 13:30']);
    expect(slots).toContain('2026-12-17 12:30');
    expect(slots).not.toContain('2026-12-17 13:00');
  });

  it('skips closed days and same-day slots after the cutoff', () => {
    const closed = availableSlots(seller({ closedDates: ['2026-12-16'] }), NOW).map((slot) => local(slot.startsAt));
    expect(closed[0]).toBe('2026-12-17 12:00');
    const late = availableSlots(seller({ ordering: { mode: 'both', minLeadTimeHours: 0, dailyCutoff: '09:30' } }), NOW).map((slot) => local(slot.startsAt));
    expect(late[0]).toBe('2026-12-17 12:00');
  });

  it('groups slots by day', () => {
    const days = slotsByDay(availableSlots(seller(), NOW)).map((entry) => entry.day);
    expect(days.slice(0, 2)).toEqual(['2026-12-16', '2026-12-17']);
  });
});

describe('validateSlotChoice', () => {
  it('allows "as soon as possible" only while the kitchen is open', () => {
    expect(validateSlotChoice(seller(), undefined, NOW)).toBeNull();
    expect(validateSlotChoice(seller(), undefined, new Date(2026, 11, 16, 20, 0))).toBe('slotRequired');
    expect(validateSlotChoice(seller({ ordering: { mode: 'preorder', minLeadTimeHours: 2 } }), undefined, NOW)).toBe('slotRequired');
  });

  it('accepts an offered slot and refuses anything else', () => {
    const [first] = availableSlots(seller(), NOW);
    expect(validateSlotChoice(seller(), first, NOW)).toBeNull();
    expect(validateSlotChoice(seller(), { startsAt: new Date(2026, 11, 16, 10, 30).toISOString(), endsAt: new Date(2026, 11, 16, 11, 0).toISOString() }, NOW)).toBe('slotUnavailable');
  });
});

describe('pre-order accepted by the seller', () => {
  it('is due at the start of its slot', () => {
    const slot = { startsAt: new Date(2026, 11, 17, 12, 0).toISOString(), endsAt: new Date(2026, 11, 17, 12, 30).toISOString() };
    const change = sellerOrderChange({ status: 'paid', deliveryMode: 'aosell', scheduledSlot: slot }, 'accept', { now: NOW, prepMinutes: 15 });
    expect(change.estimatedReadyAt).toBe(slot.startsAt);
  });

  it('formats a slot', () => {
    const slot = { startsAt: new Date(2026, 11, 17, 12, 0).toISOString(), endsAt: new Date(2026, 11, 17, 12, 30).toISOString() };
    expect(formatSlot(slot, 'en-GB')).toMatch(/12:00–12:30$/);
  });
});
