// Adds topic, district and "same story" grouping to headlines. Plain keyword rules: cheap, and wrong
// sometimes. shortcut: keyword matching, upgrade to a classifier if the tags prove too noisy.

export const TOPICS = {
  politics: /ರಾಜಕೀಯ|ಚುನಾವಣೆ|ಕಾಂಗ್ರೆಸ್|ಬಿಜೆಪಿ|ಜೆಡಿಎಸ್|ಸಿದ್ದರಾಮಯ್ಯ|ಡಿಕೆ ?ಶಿವಕುಮಾರ್|ಡಿ\.ಕೆ\.|ಮೋದಿ|ರಾಹುಲ್|ಸಂಸದ|ಶಾಸಕ|ಸಚಿವ|ಮುಖ್ಯಮಂತ್ರಿ|ಸರ್ಕಾರ|ಅಧಿವೇಶನ|ವಿಧಾನಸಭೆ|ಲೋಕಸಭೆ|ರಾಜ್ಯಸಭೆ|ಮಸೂದೆ|politic|election|congress|bjp|minister|parliament|assembly|lok sabha|rajya sabha|government/i,
  cinema: /ಸಿನಿಮಾ|ಚಿತ್ರರಂಗ|ಸ್ಯಾಂಡಲ್‌?ವುಡ್|ನಟ|ನಟಿ|ಬಾಕ್ಸ್ ಆಫೀಸ್|ಟ್ರೇಲರ್|ಬಿಗ್ ?ಬಾಸ್|ಧಾರಾವಾಹಿ|film|movie|cinema|actor|actress|box office|trailer|bollywood|sandalwood/i,
  sports: /ಕ್ರಿಕೆಟ್|ಕ್ರೀಡೆ|ಐಪಿಎಲ್|IPL|ಟಿ20|ಫುಟ್ಬಾಲ್|ಹಾಕಿ|ಟೆನಿಸ್|ಒಲಿಂಪಿಕ್|ಪಂದ್ಯ|ಆರ್‌ಸಿಬಿ|RCB|ವಿರಾಟ್|cricket|sport|football|hockey|tennis|olympic|match|tournament/i,
  tech: /ತಂತ್ರಜ್ಞಾನ|ಸ್ಮಾರ್ಟ್‌?ಫೋನ್|ಮೊಬೈಲ್|ಆ್ಯಪ್|ಎಐ|ಕೃತಕ ಬುದ್ಧಿಮತ್ತೆ|ಗೂಗಲ್|ಆಪಲ್|ವಾಟ್ಸ್‌?ಆ್ಯಪ್|tech|smartphone|\bAI\b|google|apple|iphone|android|software|startup/i,
  business: /ವಾಣಿಜ್ಯ|ಷೇರು|ಸೆನ್ಸೆಕ್ಸ್|ನಿಫ್ಟಿ|ಚಿನ್ನ|ಬೆಳ್ಳಿ|ಆರ್‌ಬಿಐ|ಬ್ಯಾಂಕ್|ಹಣದುಬ್ಬರ|ಜಿಎಸ್‌ಟಿ|ಬಜೆಟ್|ಮಾರುಕಟ್ಟೆ|business|market|sensex|nifty|rbi|bank|gold price|inflation|gst|economy|stock/i,
};
const PATH = { politics: /\/politic/i, cinema: /\/(entertainment|cinema|movies?|film|sandalwood)/i, sports: /\/(sports?|cricket)/i, tech: /\/(tech|technology|gadgets?)/i, business: /\/(business|economy|markets?|money)/i };

export function topic(item, feedTopic) {
  if (feedTopic) return feedTopic;
  let path = '';
  try { path = new URL(item.l).pathname; } catch {}
  for (const k in PATH) if (PATH[k].test(path)) return k;
  for (const k in TOPICS) if (TOPICS[k].test(item.t)) return k;
}

// English name -> extra spellings (Kannada and English names from districts.json are always used)
const ALIAS = {
  'Bengaluru Urban': ['ಬೆಂಗಳೂರು', 'Bengaluru', 'Bangalore', 'ಬಿಬಿಎಂಪಿ', 'BBMP', 'ಜಿಬಿಎ', 'GBA'],
  'Mysuru': ['Mysore', 'ಮೈಸೂರ'], 'Belagavi': ['ಬೆಳಗಾವ', 'Belgaum', 'Belagavi Session'], 'Kalaburagi': ['ಕಲಬುರ', 'Gulbarga'],
  'Dakshina Kannada': ['ಮಂಗಳೂರು', 'Mangaluru', 'Mangalore', 'ಪುತ್ತೂರು', 'ಉಳ್ಳಾಲ'], 'Dharwad': ['ಹುಬ್ಬಳ್ಳಿ', 'Hubballi', 'Hubli'],
  'Shivamogga': ['ಶಿವಮೊಗ್ಗ', 'Shimoga'], 'Tumakuru': ['ತುಮಕೂರ', 'Tumkur'], 'Vijayapura': ['Bijapur'], 'Ballari': ['Bellary'],
  'Uttara Kannada': ['ಕಾರವಾರ', 'Karwar', 'ಶಿರಸಿ', 'ಭಟ್ಕಳ'], 'Kodagu': ['ಮಡಿಕೇರಿ', 'Madikeri', 'Coorg'], 'Chikkamagaluru': ['Chikmagalur'],
  'Davanagere': ['ದಾವಣಗೆರ'], 'Hassan': ['ಹಾಸನ'], 'Udupi': ['ಮಣಿಪಾಲ', 'Manipal'], 'Vijayanagara': ['ಹೊಸಪೇಟೆ', 'Hosapete', 'ಹಂಪಿ', 'Hampi'],
  'Ramanagara': ['ಚನ್ನಪಟ್ಟಣ'], 'Raichur': ['ರಾಯಚೂರ'], 'Yadgir': ['ಯಾದಗಿರ'], 'Chamarajanagar': ['ಚಾಮರಾಜನಗರ'],
};
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function districtMatcher(list) {
  const rules = list.map(d => [d.en, new RegExp([d.kn, d.en, ...(ALIAS[d.en] || [])].map(esc).join('|'), 'i')]);
  // 'Bengaluru' alone means the city, so Bengaluru Rural only matches its own name
  return title => rules.filter(([en, re]) => re.test(title) && !(en === 'Bengaluru Urban' && /ಗ್ರಾಮಾಂತರ|Rural/i.test(title))).map(([en]) => en).slice(0, 3);
}

// Word stems: the first 4 letters of each word, so Kannada case endings still match.
const stems = t => new Set(t.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => [...w].length > 2).map(w => [...w].slice(0, 4).join('')));
const similar = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n >= 3 && n / Math.min(a.size, b.size) >= 0.45; };

// Groups the same story told by different sources in the last day. Returns groups with 2+ sources,
// biggest first: { t, l, s, i, d, also: [{ s, l }] }.
export function topStories(items, now = Date.now()) {
  const groups = [];
  for (const it of items) {
    if (now - Date.parse(it.d) > 864e5) continue;
    const st = stems(it.t);
    const g = groups.find(g => g.tab === it.tab && !g.srcs.has(it.s) && similar(g.st, st));
    if (g) { g.also.push({ s: it.s, l: it.l }); g.srcs.add(it.s); g.i ||= it.i; }
    else groups.push({ ...it, st, srcs: new Set([it.s]), also: [] });
  }
  return groups.filter(g => g.also.length).sort((a, b) => b.also.length - a.also.length || b.d.localeCompare(a.d))
    .slice(0, 60).map(({ st, srcs, ...g }) => g);
}
