# APEX - E - SOLUTION — Backend

Cyber Cafe & Common Service Centre, Imambada, Prasadi English, Near Masjid,
Arwal, Bihar - 804401. Phone / WhatsApp: **7016131768** • CSC ID: **455234340011**

Cloudflare Worker + D1 database (**free tier only**: Workers Free + D1 Free).
This Worker is the **API + database**. The Admin Panel UI lives in the
frontend (`../website/admin.html`); this backend serves the data it edits.
Pattern follows the Dadra athletics backend (`dadraathleticsbackend` +
`dadraathleticsdb`) — same auth, same D1 approach, smaller tables.

> **Not deployed yet.** No GitHub repo has been created for this backend and
> nothing has been deployed to Cloudflare. The frontend repo is already live
> on GitHub under Aadil's account (zenGigo): `apex-e-solution-frontend`.
> The suggested backend repo name is `apex-e-solution-backend` (to be created
> by the deploy step below — not done here).

## What it does

| Route | What it does |
|---|---|
| `GET /api/health` | Backend is up |
| `GET /api/content` | Everything the public site renders: site text, 9 services, 19 products, news |
| `GET /api/products?category=&available=` | Store products (public) |
| `GET /api/news?category=&limit=` | News, newest first (public) |
| `GET /api/services` | The 9 CSC / Cyber Cafe services (public) |
| `POST /api/admin/login` | Admin login → 12-hour Bearer token |
| `POST /api/admin/change-password` | Change admin password (stored as SHA-256 hash only) |
| `GET /api/admin/dashboard` | Counts: products, available / out of stock, news, services, sources |
| `POST /api/admin/products` | Add a product |
| `PUT /api/admin/products/:id` | Edit name / category / detail / price / stock |
| `PATCH /api/admin/products/:id/stock` | Available / Out of Stock toggle only |
| `DELETE /api/admin/products/:id` | Delete a product |
| `POST /api/admin/news` | Add a news item (validated — see News rules) |
| `PUT /api/admin/news/:id` | Edit a news item |
| `DELETE /api/admin/news/:id` | Delete a news item |
| `POST /api/admin/news/auto-add` | Daily job: submit ONE verified item, auto-publish |
| `POST /api/admin/services` | Add / upsert one service by id |
| `PUT /api/admin/services/:id` | Edit one service |
| `POST /api/admin/site` | Edit site text (name, tagline, address, phone, csc_id, trust_banner) |
| `GET /api/admin/news-sources` | Trusted RSS feeds the daily job may read |
| `POST /api/admin/news-sources` | Add one (trusted host only) |
| `DELETE /api/admin/news-sources/:id` | Remove one |
| `GET /` and `GET /admin` | Status pages (the real Admin Panel is `admin.html` in the frontend) |

All admin routes except login need `Authorization: Bearer <token>`.

## Database (D1) — schema & seed

Database name: **`apexesolutiondb`** (free D1, 5 GB storage, 5M rows/day read —
far above what this shop needs).

Tables (`schema.sql`, also `migrations/0001_init.sql`):

| Table | Rows seeded | Notes |
|---|---|---|
| `site_content` | 7 | Site name, tagline, address, phone, CSC ID, trust banner, `admin_password_hash` (empty until changed) |
| `services` | 9 | Aadhaar, PAN Card, Passport, Railway Ticket, Typing, Printing, Online Forms, Lamination, Passport Photo |
| `products` | 19 | 15 Available, 4 Out of Stock (Stapler, Khajur 500g, Ittar Rose, Hijab). **Price is NULL on all 19 = "Price on WhatsApp". No price was invented.** |
| `news` | 3 | All DEMO examples (Vacancy / Exam / Sarkari Yojana). Deleted automatically when the first real item is added |
| `news_sources` | 0 | **Empty on purpose** — add a verified RSS feed only after checking its URL exists |

Seed data was generated from the frontend's `data/*.json` files
(`products.json`, `news.json`, `site.json`) — same values, no re-typing.

## Deploy — backend

```bash
cd backend
npm install

# 1. Create the D1 database (free) and paste the database_id it prints
#    into wrangler.toml (replace PASTE_DATABASE_ID_HERE)
npx wrangler d1 create apexesolutiondb

# 2. Create tables + seed data (19 products, 3 demo news, 9 services)
npx wrangler d1 execute apexesolutiondb --remote --file=./schema.sql
npx wrangler d1 execute apexesolutiondb --remote --file=./seed.sql
# (or: npx wrangler d1 migrations apply apexesolutiondb --remote)

# 3. Set the admin password (NEVER in a file — Cloudflare stores the secret)
npx wrangler secret put ADMIN_PASSWORD
#    type your chosen password when asked

# 4. Deploy — note the Workers URL it prints, e.g.
#    https://apexesolutionbackend.<your-subdomain>.workers.dev
npm run deploy
```

Worker name is **`apexesolutionbackend`** (short, no hyphen — Aadil's rule for
live links). GitHub repo name can stay long: `apex-e-solution-backend`.

## Admin login & password

- First login: use the password set with `wrangler secret put ADMIN_PASSWORD`.
- Then change it in Admin → Settings (or `POST /api/admin/change-password`).
  The new password is stored **only as a SHA-256 hash** in D1
  (`site_content` key `admin_password_hash`). The old password stops working.
- Login returns a token valid for **12 hours** (HMAC-signed, same pattern as
  the Dadra backend).
- The frontend-only demo password **`apex123` is NOT valid here** — login
  with it is rejected (tested). Aadil must set a real password; none is
  written in any file in this repo.
- Local dev: `cp .dev.vars.example .dev.vars` and set a local password there
  (`.dev.vars` is git-ignored). The example file's placeholder is not a real
  password — change it before `npm run dev`.

## Frontend connection

1. Deploy the backend and copy its Workers URL.
2. In `frontend-integration/`:
   - Copy `config.js` to `../website/config.js` and paste the real Worker URL
     (replace the placeholder). Then add `<script src="config.js"></script>`
     **before** the other scripts in `index.html`, `store.html`, `admin.html`.
   - Copy `api.js` to `../website/js/api.js` and add
     `<script src="js/api.js"></script>` after `config.js`.
3. `api.js` is a drop-in client (`window.APEX_API`): when `APEX_API_BASE` is
   set, the site loads products / news / services from `GET /api/content`
   and the Admin Panel logs in via `POST /api/admin/login`. If the API
   cannot be reached, the site falls back to the local `data/*.json` files +
   localStorage, exactly as it works today — the site never goes blank.
4. Deploy the frontend to Cloudflare Pages as usual. No frontend file has
   been changed by this backend build — the two files above are the only
   ones to copy in.

## Daily auto-news — how it works (Aadil chose auto-publish, no approval)

- **Cron:** `0 4 * * *` in `wrangler.toml` = **09:30 IST every day**. The
  Worker's `scheduled()` handler runs `runDailyNews()` (`src/index.js`).
- **Sources:** the `news_sources` table. It starts **empty**. Add a row only
  after verifying that RSS feed URL actually exists — in Admin (News Sources)
  or with the API. No feed URL is ever invented by the code.
- **Rules enforced** (`src/news.js`, unit-tested in `test/news.test.mjs`):
  1. Never invent a vacancy, exam date, result or yojana.
  2. Never copy text verbatim — summaries are written in the shop's own
     words (the RSS path builds a short factual summary from the title only).
  3. Every item needs a real `https://` source link on a trusted domain:
     `*.gov.in`, `*.nic.in`, or an approved aggregator (sarkariresult.com,
     employmentnews.gov.in, india.gov.in). Anything else is rejected.
  4. Category must be exactly `Vacancy`, `Exam` or `Sarkari Yojana`.
  5. Duplicates (same title + same source link) are skipped; max 20 items.
  6. The first real item deletes all 3 demo items automatically.
- **Two ways news gets in:**
  - *Scheduled RSS (automatic):* the cron reads each enabled feed, parses
    `<item>` title/link/date, validates, and publishes what passes. If no
    sources are configured, or a feed cannot be read, **nothing is published
    that day** — the job never guesses.
  - *Daily cron agent (primary, reliable):* the same daily job that writes
    Aadil's blogs reads the trusted sources, verifies the announcement, and
    submits ONE item at a time to `POST /api/admin/news/auto-add` with the
    admin token. Same validation, same auto-publish. This is the path the
    frontend's `js/daily-news-update.js` already documents.
- Admin can still add / edit / delete any news item from the Admin Panel.

## Local development

```bash
cd backend
npm install
cp .dev.vars.example .dev.vars   # set a local password in .dev.vars first
npm run db:migrate:local         # schema + seed into the local D1
npm run dev                      # http://localhost:8787
npm test                         # news-rule unit tests (7 tests)
```

## Files

```
backend/
├── wrangler.toml            Worker name, D1 binding, daily cron (04:00 UTC)
├── package.json             wrangler ^3, scripts: dev / deploy / db:migrate:* / test
├── schema.sql               D1 tables (also migrations/0001_init.sql)
├── seed.sql                 19 products, 3 demo news, 9 services, site text
├── migrations/0001_init.sql Same as schema.sql (wrangler d1 migrations apply)
├── src/index.js             Worker: routing, CORS, CRUD, scheduled daily job
├── src/auth.js              SHA-256 password hash, HMAC login tokens (12h)
├── src/news.js              News validation, trusted hosts, RSS parsing
├── test/news.test.mjs       7 unit tests for the news rules (npm test)
├── .dev.vars.example        Local-dev secret template (never commit .dev.vars)
├── .gitignore               node_modules, .dev.vars, .wrangler
├── frontend-integration/
│   ├── config.js            window.APEX_API_BASE (placeholder URL — replace after deploy)
│   └── api.js               Drop-in API client for the frontend (window.APEX_API)
├── README.md                This file
└── TESTING.md               What was tested locally, and what is still untested
```

## Credentials — what is (and is not) in this repo

- **No password is written in any file.** The admin password lives only in
  the Cloudflare secret `ADMIN_PASSWORD` (production) or in the git-ignored
  `.dev.vars` file (local dev). After Aadil changes it, only its SHA-256
  hash is stored in D1.
- **No email or domain is invented.** The Worker URL in `config.js` is a
  placeholder (`<your-subdomain>`) until the backend is actually deployed.
- Shop details are the real ones from Aadil's banner: Imambada, Prasadi
  English, Near Masjid, Arwal - 804401, phone 7016131768, CSC ID 455234340011.
- Prices are NULL ("Price on WhatsApp") until Aadil gives real prices.

## Still needed from Aadil (do NOT invent)

1. **Admin password** — set with `wrangler secret put ADMIN_PASSWORD` at
   deploy time, then change it in Admin → Settings after the first login.
2. **Deploy decision** — create the GitHub repo `apex-e-solution-backend`
   (under zenGigo, alongside the live `apex-e-solution-frontend` repo) and
   deploy this Worker + the Cloudflare Pages frontend name.
3. **Real prices** for the 19 products (or confirm "Price on WhatsApp" stays).
4. **Real news / trusted RSS feeds** — the 3 demo news items must be replaced
   by real Vacancy / Exam / Sarkari Yojana items, and each RSS feed URL must
   be verified to exist before it is added to `news_sources`.
5. Shop timings — none are stored, as none were confirmed.
