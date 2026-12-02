import assert from 'node:assert/strict';
import { parseFeed } from '../scripts/feeds.mjs';
import { topic, districtMatcher, topStories } from '../scripts/enrich.mjs';

const img = x => parseFeed(`<rss><item><title>a</title><link>https://a.in/1</link>${x}</item></rss>`)[0].i;
assert.equal(img('<media:content url="https://i.in/a.jpg" medium="image"/>'), 'https://i.in/a.jpg');
assert.equal(img('<enclosure url="http://i.in/b.png" type="image/png"/>'), 'https://i.in/b.png', 'upgraded to https');
assert.equal(img('<description><![CDATA[<p><img src="https://i.in/c.webp"></p>]]></description>'), 'https://i.in/c.webp');
assert.equal(img('<description>&lt;img src=&quot;https://i.in/d.jpg&quot;&gt;</description>'), 'https://i.in/d.jpg');
assert.equal(img('<media:thumbnail url="javascript:alert(1)"/>'), undefined);

assert.equal(topic({ t: 'x', l: 'https://a.in/sports/cricket/1' }), 'sports');
assert.equal(topic({ t: 'ಸಿದ್ದರಾಮಯ್ಯ ಹೇಳಿಕೆ', l: 'https://a.in/1' }), 'politics');
assert.equal(topic({ t: 'ಮಳೆ', l: 'https://a.in/1' }, 'tech'), 'tech');
assert.equal(topic({ t: 'ಮಳೆ', l: 'https://a.in/1' }), undefined);

const dm = districtMatcher([{ en: 'Mysuru', kn: 'ಮೈಸೂರು' }, { en: 'Bengaluru Urban', kn: 'ಬೆಂಗಳೂರು ನಗರ' }, { en: 'Bengaluru Rural', kn: 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ' }]);
assert.deepEqual(dm('ಮೈಸೂರಿನಲ್ಲಿ ದಸರಾ'), ['Mysuru'], 'stem match');
assert.deepEqual(dm('Bengaluru traffic'), ['Bengaluru Urban']);
assert.deepEqual(dm('ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ ಜಿಲ್ಲೆ'), ['Bengaluru Rural']);

const d = '2026-12-02T10:00:00Z', now = Date.parse('2026-12-02T12:00:00Z');
const g = topStories([
  { t: 'ಮಹಿಳಾ ಮೀಸಲಾತಿ ಮಸೂದೆಗೆ ರಾಜ್ಯಸಭೆಯಲ್ಲಿ ಅಂಗೀಕಾರ ಸಿಕ್ಕಿದೆ', l: '1', s: 'A', tab: 'kannada', d },
  { t: 'ರಾಜ್ಯಸಭೆಯಲ್ಲಿ ಮಹಿಳಾ ಮೀಸಲಾತಿ ಮಸೂದೆ ಅಂಗೀಕಾರ', l: '2', s: 'B', tab: 'kannada', d, i: 'https://i/x.jpg' },
  { t: 'ರಾಜ್ಯಸಭೆಯಲ್ಲಿ ಮಹಿಳಾ ಮೀಸಲಾತಿ ಮಸೂದೆ ಅಂಗೀಕಾರ', l: '3', s: 'A', tab: 'kannada', d },
  { t: 'ಮೈಸೂರಿನಲ್ಲಿ ಭಾರಿ ಮಳೆ ಮುಂದುವರಿಕೆ', l: '4', s: 'C', tab: 'kannada', d },
], now);
assert.equal(g.length, 1);
assert.deepEqual(g[0].also, [{ s: 'B', l: '2' }], 'same source not counted twice');
assert.equal(g[0].i, 'https://i/x.jpg', 'takes a photo from another source');
console.log('ok enrich');
