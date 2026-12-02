import assert from 'node:assert/strict';
import { parseFeed, text, httpUrl } from '../scripts/feeds.mjs';
import { merge } from '../scripts/fetch-news.mjs';
import { parseIssue, safeUrl, validate } from '../scripts/add-feed.mjs';

const rss = `<?xml version="1.0"?><rss><channel><title>X</title>
<item><title><![CDATA[ಮಳೆ &amp; <b>ಬಿಸಿಲು</b>]]></title><link>https://a.in/1</link><pubDate>Tue, 02 Dec 2026 10:00:00 +0530</pubDate></item>
<item><title>Bad link</title><link>javascript:alert(1)</link></item>
<item><title>&lt;img src=x onerror=alert(1)&gt;Safe</title><guid>https://a.in/3</guid></item>
</channel></rss>`;
const r = parseFeed(rss);
assert.equal(r.length, 2, 'javascript: link dropped');
assert.deepEqual(r[0], { t: 'ಮಳೆ & ಬಿಸಿಲು', l: 'https://a.in/1', d: '2026-12-02T04:30:00.000Z' });
assert.equal(r[1].t, 'Safe', 'escaped markup stripped');
assert.equal(r[1].d, null);

const atom = `<feed><entry><title type="html">A &#x0C95;</title><link rel="alternate" href="https://b.in/x?a=1&amp;b=2"/><updated>2026-12-01T00:00:00Z</updated></entry></feed>`;
assert.deepEqual(parseFeed(atom), [{ t: 'A ಕ', l: 'https://b.in/x?a=1&b=2', d: '2026-12-01T00:00:00.000Z' }]);
assert.equal(text('a\n\t b'), 'a b');
assert.equal(httpUrl('ftp://x'), null);

const now = Date.parse('2026-12-02T12:00:00Z');
const m = merge([
  { t: 'old', l: 'o', d: '2026-11-20T00:00:00Z' },
  { t: 'new', l: 'n', d: '2026-12-02T11:00:00Z' },
  { t: 'dup', l: 'n', d: '2026-12-02T11:00:00Z' },
  { t: 'undated', l: 'u', d: null },
  { t: 'future', l: 'f', d: '2027-01-01T00:00:00Z' },
], [{ l: 'u', d: '2026-12-02T09:00:00.000Z' }], now);
assert.deepEqual(m.map(i => i.t), ['future', 'new', 'undated'], 'old dropped, dup dropped, sorted');
assert.equal(m.find(i => i.t === 'undated').d, '2026-12-02T09:00:00.000Z', 'undated keeps first-seen time');
assert.equal(m[0].d, '2026-12-02T12:00:00.000Z', 'future date clamped to now');

const body = (n, u = 'https://n.in/feed') => `### Source name\n\n${n}\n\n### Feed URL\n\n${u}\n\n### Section\n\nKannada news\n\n### Website\n\n_No response_`;
const ok = validate(parseIssue(body('ಹೊಸ ಪತ್ರಿಕೆ')), []);
assert.deepEqual(ok.entry, { name: 'ಹೊಸ ಪತ್ರಿಕೆ', url: 'https://n.in/feed', site: 'https://n.in', tab: 'kannada' });
assert.equal(validate(parseIssue(body('<script>"x"</script>')), []).entry.name, 'scriptx/script');
for (const bad of ['http://a.com/f', 'https://localhost/f', 'https://10.0.0.1/f', 'https://u:p@a.com/f', 'javascript:alert(1)', 'https://[::1]/f'])
  assert.equal(safeUrl(bad), null, bad);
assert.ok(validate(parseIssue(body('X Y')), [{ name: 'Z', url: 'https://n.in/feed/' }]).errs[0].includes('already'));
assert.ok(validate({ ...parseIssue(body('X Y')), Section: 'Sports' }, []).errs.length);
console.log('ok news');
