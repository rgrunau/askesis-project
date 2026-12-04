// The newest Substack post, read from the RSS feed when the site is built.
// If the feed can't be reached the section is left out rather than failing
// the build. A new post shows up on the next deploy.

const FEED = 'https://askesisproject.substack.com/feed';

export interface LatestPost {
  title: string;
  subtitle: string;
  firstParagraph: string;
  url: string;
  image: string | null;
  date: Date | null;
}

const cdata = (s: string) => s.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1');

function tag(xml: string, name: string): string {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? cdata(m[1]).trim() : '';
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(s: string): string {
  return s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, e: string) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[e.toLowerCase()] ?? whole;
  });
}

/**
 * Plain text of the first paragraph of the post itself, minus footnote markers.
 * Only top-level paragraphs count: Substack wraps image captions and its
 * "Thanks for reading… Subscribe" box in <div>s and <figure>s.
 */
function firstParagraph(html: string): string {
  const count = (s: string, re: RegExp) => s.match(re)?.length ?? 0;
  for (const m of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
    const before = html.slice(0, m.index);
    const nested =
      count(before, /<(div|figure|blockquote)\b/g) - count(before, /<\/(div|figure|blockquote)>/g);
    if (nested > 0) continue;
    const text = decode(
      m[1]
        .replace(/<a[^>]*class="footnote-anchor"[^>]*>[\s\S]*?<\/a>/g, '')
        .replace(/<[^>]+>/g, ''),
    )
      .replace(/\s+/g, ' ')
      .trim();
    if (text) return text;
  }
  return '';
}

/** Substack serves the full-size original; ask its image CDN for a web-sized copy. */
function sized(url: string): string {
  return url.includes('substackcdn.com/image/fetch/') && !/[/,]w_\d+/.test(url)
    ? url.replace(/(\/image\/fetch\/(?:\$s_![^,/]+!,)?)/, '$1w_960,c_limit,')
    : url;
}

export async function latestPost(): Promise<LatestPost | null> {
  try {
    const res = await fetch(FEED, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const item = xml.match(/<item>([\s\S]*?)<\/item>/)?.[1];
    if (!item) return null;
    const image = item.match(/<enclosure[^>]*url="([^"]+)"[^>]*type="image\//)?.[1] ?? null;
    const date = tag(item, 'pubDate');
    return {
      title: decode(tag(item, 'title')),
      subtitle: decode(tag(item, 'description')),
      firstParagraph: firstParagraph(tag(item, 'content:encoded')),
      url: tag(item, 'link'),
      image: image ? sized(decode(image)) : null,
      date: date ? new Date(date) : null,
    };
  } catch (e) {
    console.warn(`[substack] Couldn't read the feed, so the latest-post section is hidden: ${e}`);
    return null;
  }
}
