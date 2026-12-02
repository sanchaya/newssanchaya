const $ = id => document.getElementById(id);
const PAGE = 60;
const rel = new Intl.RelativeTimeFormat('kn', { numeric: 'auto' });

let tab = 'kannada', data = { items: [], sources: [] }, shown = [], limit = PAGE;

function readFavs() {
  try { return JSON.parse(localStorage.getItem('news-saved')) || []; } catch { return []; }
}
function writeFavs(f) {
  try { localStorage.setItem('news-saved', JSON.stringify(f)); } catch { /* private mode: saved list just won't persist */ }
}
const isFav = n => readFavs().some(f => f.l === n.l);

function ago(iso) {
  const s = (Date.parse(iso) - Date.now()) / 1000;
  for (const [u, n] of [['day', 86400], ['hour', 3600], ['minute', 60]]) if (Math.abs(s) >= n) return rel.format(Math.round(s / n), u);
  return rel.format(0, 'minute');
}

// Matches Kannada or English text, ignoring case.
const matches = (n, q) => !q || (n.t + ' ' + n.s).toLowerCase().includes(q.toLowerCase());

async function load() {
  try {
    data = await fetch('news.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : Promise.reject()));
  } catch {
    $('status').textContent = 'Could not load the headlines. Check your connection and try again.';
    return;
  }
  sourceList();
  pick();
}

function pick() {
  const names = data.sources.filter(s => s.tab === tab).map(s => s.name);
  $('source').hidden = tab === 'favs';
  $('source').replaceChildren(new Option('ಎಲ್ಲ ಮೂಲಗಳು · All sources', ''), ...names.map(n => new Option(n, n)));
  limit = PAGE;
  render();
}

function render() {
  const q = $('filter').value.trim(), src = $('source').value;
  const pool = tab === 'favs' ? readFavs() : data.items.filter(n => n.tab === tab);
  shown = pool.filter(n => (!src || n.s === src) && matches(n, q));
  $('status').textContent = tab === 'favs' && !pool.length
    ? 'Nothing saved yet. Tap ☆ on any headline to keep it here.'
    : `${shown.length} ಸುದ್ದಿಗಳು · ${shown.length} headlines` + (data.updated ? ` · ನವೀಕರಿಸಲಾಗಿದೆ ${ago(data.updated)}` : '');
  $('list').replaceChildren(...shown.slice(0, limit).map(item));
  $('more').hidden = shown.length <= limit;
}

function item(n) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = /^https?:\/\//.test(n.l) ? n.l : '#'; // feed links are untrusted: never a javascript: URL
  a.target = '_blank'; a.rel = 'noopener noreferrer';
  a.textContent = n.t;
  const meta = document.createElement('span');
  meta.className = 'meta';
  meta.textContent = `${n.s} · ${ago(n.d)}`;
  meta.title = new Date(n.d).toLocaleString('kn-IN');
  const fav = document.createElement('button');
  fav.className = 'fav' + (isFav(n) ? ' on' : '');
  fav.textContent = isFav(n) ? '★' : '☆';
  fav.setAttribute('aria-label', 'Save headline');
  fav.onclick = () => { toggleFav(n); fav.classList.toggle('on', isFav(n)); fav.textContent = isFav(n) ? '★' : '☆'; };
  const body = document.createElement('div');
  body.append(a, meta);
  li.append(body, fav);
  return li;
}

function toggleFav(n) {
  const f = readFavs(), i = f.findIndex(x => x.l === n.l);
  i >= 0 ? f.splice(i, 1) : f.unshift({ t: n.t, l: n.l, s: n.s, d: n.d });
  writeFavs(f.slice(0, 200));
  if (tab === 'favs') render();
}

function sourceList() {
  const bad = data.sources.filter(s => !s.ok).length;
  $('srcSummary').textContent = `ಮೂಲಗಳು · ${data.sources.length} sources` + (bad ? ` (${bad} not responding)` : '');
  $('sources').replaceChildren(...data.sources.map(s => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = /^https:\/\//.test(s.site) ? s.site : '#'; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = s.name;
    li.append(a, s.ok ? '' : ' · ಲಭ್ಯವಿಲ್ಲ (not responding)');
    return li;
  }));
}

document.querySelectorAll('nav.tabs button').forEach(btn => btn.onclick = () => {
  document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('active', b === btn));
  tab = btn.dataset.tab;
  pick();
});
$('filter').oninput = () => { limit = PAGE; render(); };
$('source').onchange = () => { limit = PAGE; render(); };
$('more').onclick = () => { limit += PAGE; render(); };

load();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
