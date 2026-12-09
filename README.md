# ಸುದ್ದಿ ಸಂಚಯ · News Sanchaya

[![News Sanchaya](img/og.png)](https://news.sanchaya.net)

Kannada news headlines from many papers and channels in one place, then India and the world. Live at https://news.sanchaya.net (GitHub Pages; no backend). Sister site of [ರೇಡಿಯೋ ಸಂಚಯ](https://radio.sanchaya.net) and [ಟಿವಿ ಸಂಚಯ](https://tv.sanchaya.net).

- **ಕನ್ನಡ** – Prajavani, Vijay Karnataka, Kannada Prabha, Vishwavani, TV9, Public TV, News18, Asianet Suvarna and more, plus cinema, sports, tech and business
- **ಭಾರತ** and **ಜಗತ್ತು** – India and world headlines · **ಉಳಿಸಿದವು** – headlines you saved, kept in your browser
- Search, filter by source, installable as an app.

Only the headline, source and time are shown; every headline links to the publisher's own page. Full articles are never copied.

## How it works

Browsers cannot read news feeds from other sites (no CORS), so a GitHub Action (`.github/workflows/news.yml`) runs `scripts/fetch-news.mjs` every 2 hours. It reads every feed in `feeds.json` and writes the last 3 days of headlines to `news.json`, which the page loads. Each run is also the link check: a feed that fails is marked "not responding" in the Sources list and keeps its last headlines until it recovers.

Feed text is treated as untrusted: tags are stripped, links must be `http(s)`, and the page renders everything as text.

## Add a news source

Open an [Add a news feed](https://github.com/sanchaya/newssanchaya/issues/new?template=add-feed.yml) issue. The `add-feed.yml` workflow validates it (HTTPS only, public host, name cleaned), reads the feed, and if it has headlines adds it to `feeds.json`, refreshes `news.json`, replies and closes the issue.

Run locally: `node scripts/fetch-news.mjs && python3 -m http.server`, then open http://localhost:8000. Test: `node test/news.test.mjs`.

© [ಸಂಚಯ](https://sanchaya.org) ಮತ್ತು [ಸಂಚಿ ಫೌಂಡೇಶನ್](https://sanchifoundation.org)
