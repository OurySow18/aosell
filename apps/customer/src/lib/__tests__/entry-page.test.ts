import { countActiveSellers, FEED_FIRST_MIN_ACTIVE_SELLERS, shouldOpenFeedFirst } from '@aosell/core/entry-page';

const photo = [{ id: 'm', type: 'image' as const, url: 'https://example.com/a.jpg', sortOrder: 0 }];

describe('countActiveSellers', () => {
  const sellers = [
    { id: 'cook', type: 'individual' as const, verificationStatus: 'pending' as const },
    { id: 'shop', type: 'shop' as const, verificationStatus: 'verified' as const },
    { id: 'unverified', type: 'restaurant' as const, verificationStatus: 'pending' as const },
    { id: 'no-photo', type: 'shop' as const, verificationStatus: 'verified' as const },
  ];
  const listings = [
    { sellerId: 'cook', status: 'active' as const, media: photo },
    { sellerId: 'cook', status: 'active' as const, media: photo },
    { sellerId: 'shop', status: 'active' as const, media: photo },
    { sellerId: 'unverified', status: 'active' as const, media: photo },
    { sellerId: 'no-photo', status: 'active' as const, media: [] },
  ];

  it('counts public sellers with at least one active listing with a photo, once each', () => {
    expect(countActiveSellers(sellers, listings as never)).toBe(2);
  });

  it('ignores inactive listings', () => {
    expect(countActiveSellers(sellers, [{ sellerId: 'shop', status: 'paused', media: photo }] as never)).toBe(0);
  });
});

describe('shouldOpenFeedFirst', () => {
  it('waits for enough active sellers', () => {
    expect(shouldOpenFeedFirst(FEED_FIRST_MIN_ACTIVE_SELLERS - 1)).toBe(false);
    expect(shouldOpenFeedFirst(FEED_FIRST_MIN_ACTIVE_SELLERS)).toBe(true);
  });
});
