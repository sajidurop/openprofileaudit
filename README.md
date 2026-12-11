Want the full 30-day Instagram growth plan? Get it here → [Grow Your Instagram in 30 Days](https://growinsta.alltoolfree.site)

# OpenProfileAudit

Audit your Instagram profile and get a 0-100 score with fixes.

Free, open-source, self-hosted Instagram growth audit tool. Run it on your own
computer, audit your account, get a 0-100 score with specific issues and fixes.

## Quick start

```bash
npm start
# open http://localhost:3000
```

Zero dependencies — only Node.js 18+ needed. Or with Docker:

```bash
docker build -t openprofileaudit .
docker run -p 3000:3000 openprofileaudit
```

## Two ways to audit

**1. Manual mode (no token needed):** fill in the audit fields (Username, Display name, Bio, Followers, Following, Posts, Highlights count, Clear profile photo?, Link in bio (URL or empty), Account type)
and click Run Audit. Real scoring logic runs on your server; history is saved
locally in `data/`.

**2. Connect Instagram API (optional):** paste your own Instagram Graph API
access token + IG user ID in the UI, or set `IG_ACCESS_TOKEN` / `IG_USER_ID`
in `.env` (see `.env.example`). The server calls `graph.facebook.com` for your
profile and recent media and audits the real returned data.

> Honest limits: the official Meta/Instagram API only works for **your own**
> Business/Creator account connected via Meta. It cannot audit other people's
> accounts. This tool does no scraping and invents no data — if the API call
> fails (bad/expired token), you get the real error. Your token is used for
> one request only and is never stored on disk or in history.

## API

- `GET /api/health` — server status
- `POST /api/check` — `{"inputs": {...}, "igToken": "...", "igUserId": "..."}` → score, issues, metrics
- `GET /api/history` — past audits (stored in `data/history.json`)

## Grow faster

Your audit shows the problems. The fix, day by day, is in the ebook:
**[Grow Your Instagram in 30 Days](https://growinsta.alltoolfree.site)** — the full 30-day plan.

Keywords: instagram profile audit, profile checker, instagram audit tool, grow instagram

Created by [Sajidur](https://alltoolfree.site) · More free tools at [AllToolFree](https://alltoolfree.site)

MIT License — see LICENSE.
