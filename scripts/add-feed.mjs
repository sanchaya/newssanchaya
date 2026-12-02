// Handles an "Add a news feed" issue: validates the form, fetches the feed, and adds it to feeds.json.
// The issue body is untrusted, read from the ISSUE_BODY env var only. Writes the reply to reply.md;
// exits 0 when added, 1 when rejected.
import { readFile, writeFile } from 'node:fs/promises';
import { fetchFeed } from './fetch-news.mjs';

export function parseIssue(body) {
  const f = {};
  for (const [, label, value] of body.replace(/\r/g, '').matchAll(/^### (.+)\n+([\s\S]*?)(?=\n### |$)/gm)) f[label.trim()] = value.trim() === '_No response_' ? '' : value.trim();
  return f;
}

export function safeUrl(s) {
  let u;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || s.length > 500 || /\s/.test(s)) return null;
  const h = u.hostname;
  if (/^(localhost|.*\.local|.*\.internal)$/i.test(h) || /^\[/.test(h) || /^\d+\.\d+\.\d+\.\d+$/.test(h)) return null;
  return u.href;
}

const clean = s => s.replace(/[\u0000-\u001f\u007f<>`"\\]/g, '').replace(/\s+/g, ' ').trim();
export const TABS = { 'Kannada news': 'kannada', 'India news (any language)': 'india', 'World news': 'world' };

export function validate(f, feeds) {
  const name = clean(f['Source name'] || ''), url = safeUrl(f['Feed URL'] || ''), tab = TABS[f['Section']];
  const site = f['Website'] ? safeUrl(f['Website']) : '';
  const errs = [];
  if (name.length < 2 || name.length > 60) errs.push('The source name must be 2 to 60 characters.');
  if (!url) errs.push('The feed URL must be a public `https://` address.');
  if (site === null) errs.push('The website must be an `https://` address or left empty.');
  if (!tab) errs.push('Pick a section from the list.');
  if (url && feeds.some(x => x.url.replace(/\/+$/, '') === url.replace(/\/+$/, ''))) errs.push('This feed is already on the site.');
  if (feeds.some(x => x.name.toLowerCase() === name.toLowerCase())) errs.push('A source with this name is already listed. Use a more specific name.');
  return errs.length ? { errs } : { entry: { name, url, site: site || new URL(url).origin, tab } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const reply = async (msg, ok) => { await writeFile('reply.md', msg + '\n'); process.exit(ok ? 0 : 1); };
  const feeds = JSON.parse(await readFile('feeds.json', 'utf8'));
  const v = validate(parseIssue(process.env.ISSUE_BODY || ''), feeds);
  if (v.errs) await reply('❌ ' + v.errs.join('\n❌ ') + '\n\nEdit the issue to fix it and the check runs again.', false);
  let items = [];
  try { items = await fetchFeed(v.entry.url); } catch (e) { await reply(`❌ Could not read the feed (${clean(e.message)}). It must be a public RSS or Atom feed. Edit the issue to try another link.`, false); }
  if (items.length < 3) await reply('❌ The link did not return an RSS or Atom feed with at least 3 headlines. Edit the issue to try another link.', false);
  feeds.push(v.entry);
  await writeFile('feeds.json', JSON.stringify(feeds, null, 1) + '\n');
  await reply(`✅ Added **${v.entry.name}**. We read ${items.length} headlines, for example: “${items[0].t.replace(/[`*_<>[\]]/g, '')}”. They show on the site after the next refresh. Thank you!`, true);
}
