// Feed parsing shared by the scheduled fetch and the submission check. RSS 2.0 and Atom, no dependencies.
// Feed text is untrusted: titles come out as plain text, links only as http(s) URLs.

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(parseInt(e[1] === 'x' || e[1] === 'X' ? e.slice(2) : e.slice(1), e[1] === 'x' || e[1] === 'X' ? 16 : 10) || 32) : ENT[e.toLowerCase()] ?? m);

// CDATA kept as is, entities decoded, tags dropped (twice: some feeds escape their HTML), whitespace squeezed.
export const text = s => {
  let t = (s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  for (let i = 0; i < 2; i++) t = decode(t.replace(/<[^>]*>/g, ' '));
  return t.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
};

export function httpUrl(s) {
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && !u.username && !u.password && u.href.length <= 600 ? u.href : null; } catch { return null; }
}

const tag = (xml, name) => new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(xml)?.[1];

export function parseFeed(xml) {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blocks.map(b => {
    const href = /<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)/i.exec(b)?.[1] || /<link[^>]*href=["']([^"']+)/i.exec(b)?.[1];
    const link = httpUrl(text(tag(b, 'link') || '') || decode(href || '')) || httpUrl(text(tag(b, 'guid') || ''));
    const d = new Date(text(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date') || ''));
    const img = /<media:(?:content|thumbnail)[^>]*url=["']([^"']+)/i.exec(b)?.[1]
      || /<enclosure[^>]*url=["']([^"']+\.(?:jpe?g|png|webp|gif)[^"']*)/i.exec(b)?.[1]
      || /<enclosure[^>]*type=["']image[^>]*url=["']([^"']+)/i.exec(b)?.[1]
      || /<img[^>]*src=(?:["']|&quot;)([^"'&]+)/i.exec(decode(b.replace(/<!\[CDATA\[|\]\]>/g, '')))?.[1];
    const i = img && httpUrl(decode(img).replace(/^http:/, 'https:'));
    return { t: text(tag(b, 'title')).slice(0, 300), l: link, d: isNaN(d) ? null : d.toISOString(), ...(i && { i }) };
  }).filter(i => i.t && i.l);
}
