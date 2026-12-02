// Scheduled: fetches every feed in feeds.json and writes news.json for the page, because browsers
// cannot fetch these feeds directly (no CORS). Only headline, link, source and time are kept.
// Each run doubles as the link check: a feed's ok/failed state is listed in news.json `sources`.
import { readFile, writeFile } from 'node:fs/promises';
import { parseFeed } from './feeds.mjs';
import { topic, districtMatcher, topStories } from './enrich.mjs';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'; // some publishers refuse bot-looking agents
const DAYS = 3, PER_FEED = 40;

export async function fetchFeed(url, fetchFn = fetch) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 20000);
  try {
    const r = await fetchFn(url, { signal: ac.signal, headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return parseFeed(await r.text());
  } finally { clearTimeout(t); }
}

// Newest first, recent only, one copy per link. Undated items keep the time we first saw them.
export function merge(fresh, old, now = Date.now()) {
  const seen = new Map(old.map(i => [i.l, i.d]));
  const cutoff = now - DAYS * 864e5, out = new Map();
  for (const i of fresh) {
    const d = i.d && Date.parse(i.d) <= now + 36e5 ? i.d : seen.get(i.l) || new Date(now).toISOString();
    if (Date.parse(d) >= cutoff && !out.has(i.l)) out.set(i.l, { ...i, d });
  }
  return [...out.values()].sort((a, b) => b.d.localeCompare(a.d));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const feeds = JSON.parse(await readFile('feeds.json', 'utf8'));
  const old = JSON.parse(await readFile('news.json', 'utf8').catch(() => '{"items":[]}'));
  const items = [], sources = [];
  await Promise.all(feeds.map(async f => {
    try {
      const got = (await fetchFeed(f.url)).slice(0, PER_FEED);
      if (!got.length) throw new Error('no items');
      items.push(...got.map(i => ({ ...i, s: f.name, tab: f.tab })));
      sources.push({ name: f.name, tab: f.tab, site: f.site, ok: true, n: got.length, img: got.filter(i => i.i).length, ...(f.tv && { tv: f.tv }) });
    } catch (e) {
      // a failed feed keeps its last headlines, so a blip does not empty the page
      items.push(...old.items.filter(i => i.s === f.name));
      sources.push({ name: f.name, tab: f.tab, site: f.site, ok: false, error: e.message, ...(f.tv && { tv: f.tv }) });
      console.log('fail', f.name, e.message);
    }
  }));
  const ok = sources.filter(s => s.ok).length;
  console.log(`${ok}/${feeds.length} feeds ok`);
  if (!ok) { console.log('Every feed failed; keeping the old news.json'); process.exit(0); }
  sources.sort((a, b) => feeds.findIndex(f => f.name === a.name) - feeds.findIndex(f => f.name === b.name));
  const dist = districtMatcher(JSON.parse(await readFile('districts.json', 'utf8')).districts);
  const all = merge(items, old.items).map(({ top, ds, ...i }) => {
    const f = feeds.find(f => f.name === i.s), k = topic(i, f?.topic), d = i.tab === 'kannada' || i.tab === 'india' ? dist(i.t) : [];
    return { ...i, ...(k && { top: k }), ...(d.length && { ds: d }) };
  });
  await writeFile('news.json', JSON.stringify({ updated: new Date().toISOString(), sources, top: topStories(all), items: all }) + '\n');
}
