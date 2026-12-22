import { SITE_URL } from '@/constants/site';
import type { Listing, PostLinkTarget } from '@/types/domain';

/**
 * A web link, clickable in any messenger: it opens the app when installed
 * (iOS universal link / Android app link, see app.config.ts), else the post on aosell.app.
 */
export function buildPostShareUrl(postId: string): string {
  return `${SITE_URL}/post/${postId}`;
}

export function buildPostShareMessage(params: { caption: string; postId: string }): string {
  const trimmed = params.caption.trim();
  const prefix = trimmed ? `${trimmed}\n\n` : '';
  return `${prefix}${buildPostShareUrl(params.postId)}`;
}

export function canSellerLinkTarget(params: {
  sellerId: string;
  linkTarget: PostLinkTarget;
  ownedListings: Listing[];
}): boolean {
  const { sellerId, linkTarget, ownedListings } = params;

  if (linkTarget.type === 'seller') {
    return linkTarget.sellerId === sellerId;
  }

  return ownedListings.some(
    (listing) => listing.id === linkTarget.listingId && listing.sellerId === sellerId,
  );
}

/** A text post is nothing but its text: without any, there is nothing to show. */
export function isBlankTextPost(post: { mediaType: string; caption: string }): boolean {
  return post.mediaType === 'text' && !post.caption.trim();
}
