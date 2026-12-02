const $ = id => document.getElementById(id);
const rel = new Intl.RelativeTimeFormat('kn', { numeric: 'auto' });
const TOPICS = [['', 'ಎಲ್ಲ', 'All'], ['politics', 'ರಾಜಕೀಯ', 'Politics'], ['cinema', 'ಸಿನಿಮಾ', 'Cinema'], ['sports', 'ಕ್ರೀಡೆ', 'Sports'], ['tech', 'ತಂತ್ರಜ್ಞಾನ', 'Tech'], ['business', 'ವಾಣಿಜ್ಯ', 'Business']];
const NEWS_TABS = ['top', 'kannada', 'district', 'india', 'world'];

let tab = 'top', topicPick = '', district = '', data = { items: [], sources: [], top: [] }, shown = [], start = 0, end = 0, back = [];
let srcInfo = {}, districts = null;

function readFavs() {
  try { return JSON.parse(localStorage.getItem('news-saved')) || []; } catch { return []; }
}
function writeFavs(f) {
  try { localStorage.setItem('news-saved', JSON.stringify(f)); } catch { /* private mode: saved list just won't persist */ }
}
const isFav = n => readFavs().some(f => f.l === n.l);
const safe = u => (/^https?:\/\//.test(u || '') ? u : '#'); // feed links are untrusted: never a javascript: URL
const short = s => s.split(' · ')[0];

function ago(iso) {
  const s = (Date.parse(iso) - Date.now()) / 1000;
  for (const [u, n] of [['day', 86400], ['hour', 3600], ['minute', 60]]) if (Math.abs(s) >= n) return rel.format(Math.round(s / n), u);
  return rel.format(0, 'minute');
}

const matches = (n, q) => !q || (n.t + ' ' + n.s).toLowerCase().includes(q.toLowerCase());

async function load() {
  try {
    data = await fetch('news.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : Promise.reject()));
  } catch {
    $('status').textContent = 'Could not load the headlines. Check your connection and try again.';
    return;
  }
  data.top ||= [];
  srcInfo = Object.fromEntries(data.sources.map(s => [s.name, s]));
  pick();
}

function pick() {
  stopSpeech();
  const news = NEWS_TABS.includes(tab);
  const names = data.sources.filter(s => s.tab === (tab === 'district' ? 'kannada' : tab)).map(s => s.name);
  $('source').hidden = !news || tab === 'top';
  $('filter').hidden = !news;
  $('topics').hidden = !news || tab === 'district';
  $('map').hidden = tab !== 'district';
  $('source').replaceChildren(new Option('ಎಲ್ಲ ಮೂಲಗಳು · All sources', ''), ...names.map(n => new Option(n, n)));
  if (tab === 'district') showMap();
  render();
}

function pool() {
  if (tab === 'favs') return readFavs();
  if (tab === 'top') return data.top;
  if (tab === 'district') return data.items.filter(n => n.ds && (!district || n.ds.includes(district)));
  return data.items.filter(n => n.tab === tab);
}

function render() {
  const q = $('filter').value.trim(), src = $('source').value;
  if (tab === 'sources') {
    shown = data.sources;
    const bad = shown.filter(s => !s.ok).length;
    $('status').textContent = `${shown.length} ಮೂಲಗಳು · ${shown.length} sources` + (bad ? ` · ${bad} not responding` : '');
  } else {
    const all = pool();
    shown = all.filter(n => (!src || n.s === src) && (!topicPick || tab === 'district' || n.top === topicPick) && matches(n, q));
    const where = tab === 'district' ? (district ? `${districtName(district)} · ` : 'ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ · pick a district · ') : '';
    $('status').textContent = tab === 'favs' && !all.length
      ? 'Nothing saved yet. Tap ☆ on any headline to keep it here.'
      : where + `${shown.length} ಸುದ್ದಿಗಳು · ${shown.length} ${tab === 'top' ? 'stories in several papers' : 'headlines'}` + (data.updated ? ` · ನವೀಕರಿಸಲಾಗಿದೆ ${ago(data.updated)}` : '');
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
  $('listen').hidden = tab === 'sources' || !shown.length;
}
const next = () => { if (end < shown.length) { back.push(start); start = end; fill(); return true; } };
const prev = () => { if (back.length) { start = back.pop(); fill(); } };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function link(href, text, cls) {
  const a = el('a', cls, text);
  a.href = safe(href); a.target = '_blank'; a.rel = 'noopener noreferrer';
  return a;
}

function item(n) {
  const li = el('li');
  if (n.i && /^https:\/\//.test(n.i)) {
    const img = el('img', 'thumb');
    img.src = n.i; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.decoding = 'async';
    img.onerror = () => img.remove();
    li.append(img);
  }
  const a = link(n.l, n.t);
  a.title = n.t; // long headlines are clamped to three lines
  const meta = el('span', 'meta');
  if (n.also?.length) {
    meta.append(el('b', 'count', `${n.also.length + 1} ಮೂಲಗಳು`), ' · ', short(n.s));
    for (const x of n.also) meta.append(', ', link(x.l, short(x.s)));
  } else meta.textContent = `${n.s} · ${ago(n.d)}`;
  meta.title = new Date(n.d).toLocaleString('kn-IN');
  const body = el('div');
  body.append(a, meta);
  const side = el('div', 'side');
  const fav = el('button', 'fav' + (isFav(n) ? ' on' : ''), isFav(n) ? '★' : '☆');
  fav.setAttribute('aria-label', 'Save headline');
  fav.onclick = () => { toggleFav(n); fav.classList.toggle('on', isFav(n)); fav.textContent = isFav(n) ? '★' : '☆'; };
  side.append(fav);
  const tv = srcInfo[n.s]?.tv;
  if (tv) {
    const live = link(`https://tv.sanchaya.net/?q=${encodeURIComponent(tv)}`, '📺', 'live');
    live.title = live.ariaLabel = `${tv} ನೇರ ಪ್ರಸಾರ · watch live on TV Sanchaya`;
    side.append(live);
  }
  li.append(body, side);
  return li;
}

function toggleFav(n) {
  const f = readFavs(), i = f.findIndex(x => x.l === n.l);
  i >= 0 ? f.splice(i, 1) : f.unshift({ t: n.t, l: n.l, s: n.s, d: n.d, ...(n.i && { i: n.i }) });
  writeFavs(f.slice(0, 200));
  if (tab === 'favs') render();
}

function srcItem(s) {
  const li = el('li');
  const meta = el('span', 'meta', s.ok ? `${s.n} headlines` : 'ಲಭ್ಯವಿಲ್ಲ · not responding');
  const body = el('div');
  body.append(link(s.site, s.name), meta);
  li.append(body);
  return li;
}

// Topic chips
$('topics').replaceChildren(...TOPICS.map(([k, kn, en]) => {
  const b = el('button', 'chip' + (k === topicPick ? ' on' : ''), kn);
  b.title = en; b.setAttribute('aria-pressed', k === topicPick);
  b.onclick = () => {
    topicPick = k;
    $('topics').querySelectorAll('.chip').forEach(c => { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); });
    render();
  };
  return b;
}));

// District map, shared with radio.sanchaya.net. Loaded only when the tab opens.
const districtName = en => (districts?.districts.find(d => d.en === en)?.kn || en) + ' · ' + en;
async function showMap() {
  if (districts) return;
  try { districts = await fetch('districts.json').then(r => r.json()); } catch { return; }
  const count = {};
  data.items.forEach(n => n.ds?.forEach(d => (count[d] = (count[d] || 0) + 1)));
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${districts.w} ${districts.h}`);
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', 'Karnataka districts');
  for (const d of districts.districts) {
    const path = document.createElementNS(NS, 'path');
    const label = `${d.kn} · ${d.en} · ${count[d.en] || 0} ಸುದ್ದಿ`;
    path.setAttribute('d', d.d);
    path.setAttribute('class', count[d.en] ? 'has' : '');
    path.setAttribute('tabindex', '0');
    path.setAttribute('role', 'button');
    path.setAttribute('aria-label', label);
    path.dataset.en = d.en;
    const title = document.createElementNS(NS, 'title');
    title.textContent = label;
    path.append(title);
    const choose = () => {
      district = district === d.en ? '' : d.en;
      svg.querySelectorAll('path').forEach(p => p.classList.toggle('sel', p.dataset.en === district));
      render();
    };
    path.onclick = choose;
    path.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } };
    svg.append(path);
  }
  $('map').replaceChildren(svg);
  if (tab === 'district') render();
}

// Listen: reads the headlines on screen, then turns the page and carries on. Needs a voice for the language.
let speaking = false;
const voiceFor = lang => speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang));
function stopSpeech() {
  speaking = false;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  $('listen').textContent = '🔊 ಕೇಳಿ';
  $('listen').setAttribute('aria-pressed', 'false');
  document.querySelectorAll('.news li.reading').forEach(li => li.classList.remove('reading'));
}
function speakFrom(i) {
  if (!speaking) return;
  if (i >= end) return next() ? speakFrom(start) : stopSpeech();
  const n = shown[i], kn = /[ಀ-೿]/.test(n.t);
  const voice = voiceFor(kn ? 'kn' : 'en');
  if (!voice) return i + 1 < shown.length ? speakFrom(i + 1) : stopSpeech(); // no voice for this language: skip it
  const u = new SpeechSynthesisUtterance(n.t);
  u.voice = voice; u.lang = voice.lang; u.rate = 0.95;
  const lis = $('list').children;
  [...lis].forEach((li, j) => li.classList.toggle('reading', j === i - start));
  u.onend = () => speakFrom(i + 1);
  u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') speakFrom(i + 1); };
  speechSynthesis.speak(u);
}
$('listen').onclick = () => {
  if (speaking) return stopSpeech();
  if (!('speechSynthesis' in window)) return ($('status').textContent = 'This browser cannot read aloud.');
  const page = shown.slice(start, end);
  const needKn = page.some(n => /[ಀ-೿]/.test(n.t));
  if (needKn && !voiceFor('kn') && !(page.some(n => !/[ಀ-೿]/.test(n.t)) && voiceFor('en'))) {
    $('status').textContent = 'ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ · No Kannada voice on this device';
    return;
  }
  speaking = true;
  $('listen').textContent = '⏹ ನಿಲ್ಲಿಸಿ';
  $('listen').setAttribute('aria-pressed', 'true');
  speakFrom(start);
};
if ('speechSynthesis' in window) speechSynthesis.getVoices(); // starts loading the voice list

document.querySelectorAll('nav.tabs button').forEach(btn => btn.onclick = () => {
  document.querySelectorAll('nav.tabs button').forEach(b => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', b === btn); });
  tab = btn.dataset.tab;
  pick();
});
$('filter').oninput = render;
$('source').onchange = render;
$('next').onclick = () => { stopSpeech(); next(); };
$('prev').onclick = () => { stopSpeech(); prev(); };
document.addEventListener('keydown', e => {
  if (e.target.matches('input, select, textarea, path') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); stopSpeech(); next(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); stopSpeech(); prev(); }
});
let raf;
addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fill); });

load();
document.fonts?.ready.then(() => shown.length && fill()); // web fonts change line heights

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
