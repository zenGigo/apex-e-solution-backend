# APEX - E - SOLUTION — Backend testing record

Tested locally on 2026-12-13. **Not deployed** — nothing here has run on
Cloudflare yet. The deploy-time steps (D1 create, secret, `wrangler deploy`)
are still untested against the real Cloudflare account.

## 1. Syntax — PASS

```
node --check src/index.js src/news.js src/auth.js frontend-integration/api.js
# SYNTAX-OK (all four files)
```

## 2. News-rule unit tests — PASS (7/7)

```
npm test   # node --test test/news.test.mjs
✔ trusted sources: .gov.in / .nic.in pass, others fail
✔ valid item passes and isDemo is false
✔ wrong category is rejected
✔ untrusted source is rejected
✔ short title / summary / bad date are rejected
✔ RSS parser reads items and skips items without a link
✔ summary builder never invents facts — it only repeats the title
# pass 7, fail 0
```

## 3. D1 schema + seed (sqlite3) — PASS

```
sqlite3 apex-test.db < schema.sql && sqlite3 apex-test.db < seed.sql
products: 19 rows, 15 available, 4 out of stock, 19 price NULL
news:     3 rows, all is_demo = 1
services: 9 rows
site_content: 7 rows
Out of stock: Stapler (p12), Khajur 500g (p15), Ittar Rose (p17), Hijab (p19)
```

## 4. Live Worker, local D1 (`wrangler dev --local`, port 8788) — PASS

`npm install` (wrangler ^3, 59 packages), then
`wrangler d1 execute apexesolutiondb --local --file=./schema.sql` and
`--file=./seed.sql`, then `wrangler dev --local`:

| Check | Result |
|---|---|
| `GET /api/health` | `{"ok":true,"service":"apex-e-solution-backend"}` |
| `GET /api/content` | site + 9 services + 19 products + 3 news, correct shop details |
| `GET /api/products?available=0` | exactly the 4 out-of-stock products |
| `POST /api/admin/login` (local dev password) | token returned (83 chars) |
| `POST /api/admin/login` with `apex123` | rejected — "Wrong password" |
| `GET /api/admin/dashboard` without token | 401 "Admin login required" |
| `GET /api/admin/dashboard` with token | counts: 19 products, 15 available, 4 out of stock, 3 news (3 demo), 9 services, 0 sources |
| `PATCH /api/admin/products/p12/stock` `{available:true}` | Stapler → available: true |
| `PUT /api/admin/products/p01` `{price:10}` | Ball Pen price → 10 |
| `POST /api/admin/news/auto-add` fake source (`random-blog.com`) | rejected — trusted-domain error, nothing published |
| `POST /api/admin/news/auto-add` trusted `.gov.in` item | published; news list then had **1 item, 0 demo** (demos auto-deleted) |
| `POST /api/admin/change-password` | ok; login with the new password works, login with the old password fails |

After the tests the local D1 was reset (`rm -rf .wrangler`, re-ran
schema.sql + seed.sql), so local dev starts clean again. The test password
change and test news item existed only in the throwaway local D1 — they are
not in `seed.sql` or any shipped file.

## 5. NOT tested (needs the real deploy)

- `npx wrangler d1 create apexesolutiondb` (remote) and `--remote` migration/seed.
- `wrangler secret put ADMIN_PASSWORD` and `npm run deploy` on Cloudflare.
- The scheduled cron (`0 4 * * *`) firing on Cloudflare — the handler code
  (`runDailyNews`) is the same code path as the tested `auto-add` validation,
  but the RSS fetch against a real feed has not run yet, because no feed URL
  has been verified to exist. Add a feed only after checking its URL.
- Frontend wired to the backend (`config.js` + `api.js` copied into
  `../website/`) — the files are provided and syntax-checked, but the
  end-to-end browser flow (login from `admin.html` against the live Worker)
  has not run yet.
- Phone/laptop visual check of the frontend against live backend data.
