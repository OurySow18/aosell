/**
 * Link previews for shared posts: WhatsApp, iMessage, Telegram… read the page's
 * Open Graph tags to draw a card (photo, shop name, caption) that people tap.
 * The site is a static export with one generic set of tags, so /post/{id} is
 * routed here (firebase.json): we take the exported page and swap in the post's
 * own tags. Real visitors get the same page, which then runs as usual.
 */
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { onRequest } from 'firebase-functions/v2/https';

const SITE_URL = 'https://aosell.app';
// The exported page itself (a static file: Hosting serves it before any rewrite, so no loop).
const TEMPLATE_URL = `${SITE_URL}/post/%5BpostId%5D`;
const TEMPLATE_TTL_MS = 10 * 60 * 1000;

let template: { html: string; at: number } | undefined;

async function pageTemplate(): Promise<string> {
  if (template && Date.now() - template.at < TEMPLATE_TTL_MS) return template.html;
  const response = await fetch(TEMPLATE_URL);
  if (!response.ok) throw new Error(`template ${response.status}`);
  template = { html: await response.text(), at: Date.now() };
  return template.html;
}

export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function shorten(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}

export type PreviewTags = { title: string; description: string; url: string; image?: string };

/** The exported page with its generic title / Open Graph / Twitter tags replaced by the post's. */
export function withPreviewTags(html: string, tags: PreviewTags): string {
  const meta = [
    `<title>${escapeHtml(tags.title)}</title>`,
    `<meta name="description" content="${escapeHtml(tags.description)}" />`,
    `<meta property="og:site_name" content="AoSell" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:title" content="${escapeHtml(tags.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(tags.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(tags.url)}" />`,
    ...(tags.image
      ? [
          `<meta property="og:image" content="${escapeHtml(tags.image)}" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
          `<meta name="twitter:image" content="${escapeHtml(tags.image)}" />`,
        ]
      : [`<meta name="twitter:card" content="summary" />`]),
  ].join('');
  const stripped = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+(?:property|name)="(?:og:[^"]*|twitter:[^"]*|description)"[^>]*>/gi, '');
  return stripped.replace(/<head>/i, `<head>${meta}`);
}

// Every card carries a picture: the photo, a video's cover frame (written by
// onPostVideoTranscoded), or the AoSell card for text posts and videos whose
// cover is not ready yet.
const FALLBACK_IMAGE = `${SITE_URL}/share/aosell-card.jpg`;

function previewImage(post: Record<string, unknown>) {
  if (post.mediaType === 'image' && typeof post.mediaUrl === 'string') return post.mediaUrl;
  if (post.mediaType === 'video' && typeof post.posterUrl === 'string') return post.posterUrl;
  return FALLBACK_IMAGE;
}

export const postPreview = onRequest({ memory: '256MiB', maxInstances: 5 }, async (req, res) => {
  const postId = req.path.split('/').filter(Boolean)[1] ?? '';
  let html: string;
  try {
    html = await pageTemplate();
  } catch (error) {
    logger.error('postPreview: template unavailable', error);
    res.redirect(302, SITE_URL);
    return;
  }

  let tags: PreviewTags | undefined;
  if (/^[A-Za-z0-9_-]{1,64}$/.test(postId)) {
    try {
      const db = getFirestore();
      const post = (await db.doc(`posts/${postId}`).get()).data();
      if (post) {
        const seller = post.sellerId ? (await db.doc(`seller_profiles/${post.sellerId}`).get()).data() : undefined;
        const brand = typeof seller?.brandName === 'string' && seller.brandName ? seller.brandName : 'AoSell';
        const caption = typeof post.caption === 'string' ? post.caption : '';
        tags = {
          title: `${brand} sur AoSell`,
          description: caption ? shorten(caption, 200) : 'Les cuisines de Bremen, livrées chez vous.',
          url: `${SITE_URL}/post/${postId}`,
          image: previewImage(post),
        };
      }
    } catch (error) {
      logger.warn('postPreview: post not readable', { postId, error });
    }
  }

  // Cached at the edge: a link shared in a group is fetched once, not once per member.
  res.set('Cache-Control', 'public, max-age=300, s-maxage=1800');
  res.status(200).send(tags ? withPreviewTags(html, tags) : html);
});
