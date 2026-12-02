const $ = id => document.getElementById(id);
const rel = new Intl.RelativeTimeFormat('kn', { numeric: 'auto' });

let tab = 'kannada', data = { items: [], sources: [] }, shown = [], start = 0, end = 0, back = [];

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
  pick();
}

function pick() {
  const names = data.sources.filter(s => s.tab === tab).map(s => s.name);
  $('source').hidden = $('filter').hidden = tab === 'favs' || tab === 'sources';
  $('source').replaceChildren(new Option('ಎಲ್ಲ ಮೂಲಗಳು · All sources', ''), ...names.map(n => new Option(n, n)));
  render();
}

function render() {
  const q = $('filter').value.trim(), src = $('source').value;
  if (tab === 'sources') {
    shown = data.sources;
    const bad = shown.filter(s => !s.ok).length;
    $('status').textContent = `${shown.length} ಮೂಲಗಳು · ${shown.length} sources` + (bad ? ` · ${bad} not responding` : '');
  } else {
    const pool = tab === 'favs' ? readFavs() : data.items.filter(n => n.tab === tab);
    shown = pool.filter(n => (!src || n.s === src) && matches(n, q));
    $('status').textContent = tab === 'favs' && !pool.length
      ? 'Nothing saved yet. Tap ☆ on any headline to keep it here.'
      : `${shown.length} ಸುದ್ದಿಗಳು · ${shown.length} headlines` + (data.updated ? ` · ನವೀಕರಿಸಲಾಗಿದೆ ${ago(data.updated)}` : '');
  }
  start = 0; back = [];
  fill();
}

// No page scroll: show only the items that fit the list's height, then page with the buttons or keys.
function fill() {
  const list = $('list'), make = tab === 'sources' ? srcItem : item;
  list.replaceChildren();
  let i = start;
  for (; i < shown.length; i++) {
    list.append(make(shown[i]));
    if (list.scrollHeight > list.clientHeight + 1 && i > start) { list.lastChild.remove(); break; }
  }
  end = i;
  list.scrollTop = 0;
  $('prev').disabled = start === 0;
  $('next').disabled = end >= shown.length;
  $('range').textContent = shown.length ? `${start + 1}–${end} / ${shown.length}` : '';
}
const next = () => { if (end < shown.length) { back.push(start); start = end; fill(); } };
const prev = () => { if (back.length) { start = back.pop(); fill(); } };

function item(n) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = /^https?:\/\//.test(n.l) ? n.l : '#'; // feed links are untrusted: never a javascript: URL
  a.target = '_blank'; a.rel = 'noopener noreferrer';
  a.textContent = n.t;
  a.title = n.t; // long headlines are clamped to three lines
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

function srcItem(s) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = /^https:\/\//.test(s.site) ? s.site : '#'; a.target = '_blank'; a.rel = 'noopener';
  a.textContent = s.name;
  const meta = document.createElement('span');
  meta.className = 'meta';
  meta.textContent = s.ok ? `${s.n} headlines` : 'ಲಭ್ಯವಿಲ್ಲ · not responding';
  const body = document.createElement('div');
  body.append(a, meta);
  li.append(body);
  return li;
}

document.querySelectorAll('nav.tabs button').forEach(btn => btn.onclick = () => {
  document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('active', b === btn));
  tab = btn.dataset.tab;
  pick();
});
$('filter').oninput = render;
$('source').onchange = render;
$('next').onclick = next;
$('prev').onclick = prev;
document.addEventListener('keydown', e => {
  if (e.target.matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
});
let raf;
addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fill); });

load();
document.fonts?.ready.then(() => shown.length && fill()); // web fonts change line heights

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
