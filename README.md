# DealRadar 📡

**DealRadar** is a lightweight deal discovery and price alert dashboard that collects signals from public Telegram channels, forum/RSS feeds, and tracked product keywords.

It started from a real personal discount assistant prototype, but this repo is rebuilt cleanly for a portfolio-quality product structure: modular sources, scoring rules, sample data, dashboard, tests, and CI.

## Why this exists

Good deals are usually scattered across:

- Telegram discount channels
- Forum hot-deal threads
- RSS feeds
- Coupon posts
- Product price drops

DealRadar normalizes those signals into one format, scores them, and shows the strongest opportunities in a simple web dashboard.

## Features

- Public Telegram channel reader via `t.me/s/...`
- RSS feed reader for forum categories
- HTML fallback reader for forums without working RSS
- Turkish lira price extraction
- Watchlist keyword matching
- Opportunity scoring
- Static web dashboard
- CLI report
- GitHub Actions CI

## Source list

The initial source list was imported from an older local Antigravity discount bot. Broken RSS links were either fixed to working HTML pages or disabled with notes.

See: [`docs/source-audit.md`](docs/source-audit.md)

## Quick start

```bash
npm test
npm run check
npm run build:data
npm run dashboard
```

Then open:

```text
http://127.0.0.1:4173
```

If live source fetching is blocked by a site, the dashboard can still use the included sample data.

## Scoring model

Each deal gets a score from 0 to 100 using:

- Watchlist keyword match
- Target price hit or near-target price
- Coupon/code signal
- Price detection confidence
- Source trust score

Ratings:

| Score | Rating |
|---:|---|
| 80-100 | Çok güçlü fırsat |
| 60-79 | İyi fırsat |
| 40-59 | İzlenebilir |
| 0-39 | Zayıf sinyal |

## Project structure

```text
dealradar/
├─ data/
│  ├─ sources.json
│  ├─ watchlist.json
│  └─ sample-deals.json
├─ src/
│  ├─ cli.js
│  ├─ report.js
│  ├─ score.js
│  ├─ sources.js
│  └─ utils.js
├─ dashboard/
│  ├─ index.html
│  ├─ style.css
│  ├─ app.js
│  └─ server.js
├─ tests/
│  └─ price.test.js
└─ docs/
   ├─ source-audit.md
   └─ roadmap.md
```

## Roadmap

See: [`docs/roadmap.md`](docs/roadmap.md)

## Disclaimer

DealRadar only reads public web pages and public RSS-style sources. It does not include private Telegram sessions, user tokens, or scraped credentials.
