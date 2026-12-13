// APEX - E - SOLUTION — Backend API (Cloudflare Worker + D1)
// ===================================================================
// Cyber Cafe & Common Service Centre, Imambada Chauk, Prasadi English,
// Near Masjid, Arwal, Bihar - 804401. Phone/WhatsApp 7016131768.
// Free tier only: Cloudflare Workers Free + D1 Free.
// No password is stored in this file. Admin password comes only from the
// Cloudflare secret ADMIN_PASSWORD (wrangler secret put ADMIN_PASSWORD),
// and after Aadil changes it in Admin -> Settings it is stored as a
// SHA-256 hash in D1 (site_content key 'admin_password_hash').
// The frontend-only demo password 'apex123' is NOT valid here.
//
// Public (no login):  GET  /api/health, /api/content, /api/products,
//                          /api/news, /api/services
// Admin (Bearer token from POST /api/admin/login, 12 hours):
//   POST /api/admin/change-password
//   GET  /api/admin/dashboard
//   POST /api/admin/products            (create)
//   PUT  /api/admin/products/:id        (edit name/category/detail/price)
//   PATCH /api/admin/products/:id/stock { available: true|false }
//   DELETE /api/admin/products/:id
//   POST /api/admin/news                (create, validated — see src/news.js)
//   PUT  /api/admin/news/:id            (edit)
//   DELETE /api/admin/news/:id
//   POST /api/admin/news/auto-add       (daily job: verified item, auto-publish)
//   POST /api/admin/services            (upsert one service by id)
//   PUT  /api/admin/services/:id        (edit one service)
//   POST /api/admin/site                (edit site text: name/tagline/address/
//                                        phone/csc_id/trust_banner)
//   GET  /api/admin/news-sources        (trusted RSS feeds for the daily job)
//   POST /api/admin/news-sources        (add one — trusted host only)
//   DELETE /api/admin/news-sources/:id
//
// Daily auto-news: the Worker's scheduled() handler (cron "0 4 * * *" =
// 09:30 IST) reads the enabled rows in news_sources, fetches each RSS feed,
// and auto-publishes only items that pass the same validation as Admin.
// news_sources is EMPTY by default — a feed is added only after its URL
// has been verified to exist. No feed URL is ever invented.

import { sha256Hex, makeToken, checkToken, verifyAdminPassword } from './auth.js';
import {
  ALLOWED_CATEGORIES, MAX_NEWS_ITEMS, isTrustedSource,
  validateNewsItem, summariseFromTitle, parseRssItems,
} from './news.js';

const PRODUCT_CATEGORIES = ['Stationery', 'Dry Fruits', 'Books', 'Ittar', 'Clothing'];
const SITE_KEYS = ['site_name', 'tagline', 'address', 'phone', 'csc_id', 'trust_banner'];

// ------------------------------------------------------------------ helpers
function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...extraHeaders },
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = env.ALLOWED_ORIGIN
    ? (origin === env.ALLOWED_ORIGIN ? origin : '')
    : '*';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function withCors(response, request, env) {
  const h = corsHeaders(request, env);
  const out = new Response(response.body, response);
  for (const [k, v] of Object.entries(h)) if (v) out.headers.set(k, v);
  return out;
}

async function readJson(request) {
  try { return await request.json(); } catch { return {}; }
}

function rowProduct(r) {
  return {
    id: r.id, name: r.name, category: r.category, detail: r.detail || '',
    price: r.price === null || r.price === undefined ? null : Number(r.price),
    priceNote: r.price_note || 'Price on WhatsApp',
    image: r.image_url || null,
    available: r.available === 1,
  };
}
function rowNews(r) {
  return {
    id: r.id, category: r.category, title: r.title, date: r.date,
    summary: r.summary, sourceName: r.source_name || '', sourceUrl: r.source_url || '',
    isDemo: r.is_demo === 1,
  };
}
function rowService(r) {
  return { id: r.id, name: r.name, desc: r.description || '', icon: r.icon || '' };
}

// Insert one validated news item into D1. Returns { added, reason }.
// - Duplicate (same title + same sourceUrl) is skipped.
// - Once a real item exists, all demo items are deleted.
// - Keeps at most MAX_NEWS_ITEMS items (oldest non-demo deleted first).
async function insertNews(env, item) {
  const dup = await env.DB.prepare(
    'SELECT id FROM news WHERE lower(title) = lower(?) AND source_url = ?',
  ).bind(item.title, item.sourceUrl).first();
  if (dup) return { added: false, reason: 'duplicate' };
  await env.DB.prepare(
    `INSERT INTO news (id, category, title, date, summary, source_name, source_url, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
  ).bind(item.id, item.category, item.title, item.date, item.summary, item.sourceName, item.sourceUrl).run();
  await env.DB.prepare('DELETE FROM news WHERE is_demo = 1').run();
  const rows = await env.DB.prepare('SELECT id FROM news ORDER BY date DESC, created_at DESC').all();
  const all = rows.results || [];
  if (all.length > MAX_NEWS_ITEMS) {
    const extra = all.slice(MAX_NEWS_ITEMS);
    for (const r of extra) {
      await env.DB.prepare('DELETE FROM news WHERE id = ?').bind(r.id).run();
    }
  }
  return { added: true };
}

// ------------------------------------------------------------ public content
async function publicContent(env) {
  const settingsRows = await env.DB.prepare('SELECT key, value FROM site_content').all();
  const settings = {};
  for (const r of settingsRows.results || []) {
    if (r.key !== 'admin_password_hash') settings[r.key] = r.value;
  }
  const site = {
    name: settings.site_name || 'APEX - E - SOLUTION',
    tagline: settings.tagline || 'Cyber Cafe & Common Service Centre',
    address: settings.address || 'Imambada Chauk, Prasadi English, Near Masjid, Arwal, Bihar - 804401',
    phone: settings.phone || '7016131768',
    cscId: settings.csc_id || '455234340011',
    trustBanner: settings.trust_banner || 'Contact Us From Anywhere for Premium Service • 100% Genuine Work',
  };
  const services = (await env.DB.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all()).results || [];
  const products = (await env.DB.prepare('SELECT * FROM products ORDER BY sort_order ASC, id ASC').all()).results || [];
  const news = (await env.DB.prepare('SELECT * FROM news ORDER BY date DESC, created_at DESC').all()).results || [];
  return {
    ok: true,
    site,
    services: services.map(rowService),
    products: products.map(rowProduct),
    news: news.map(rowNews),
  };
}

// ------------------------------------------------------------- daily job
// Scheduled run: read enabled trusted RSS feeds, auto-publish what passes
// validation. Never invents a vacancy — if there are no sources configured,
// or a feed cannot be read, nothing is published that day.
export async function runDailyNews(env) {
  const sources = (await env.DB.prepare(
    'SELECT * FROM news_sources WHERE enabled = 1 ORDER BY id ASC',
  ).all()).results || [];
  if (!sources.length) {
    return { ok: true, published: 0, skipped: 0, note: 'No news sources configured — nothing published. Add a verified RSS feed in Admin → News Sources.' };
  }
  let published = 0, skipped = 0;
  const errors = [];
  for (const src of sources) {
    try {
      if (!isTrustedSource(src.feed_url)) { skipped++; errors.push(`${src.name}: feed host is not trusted`); continue; }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      let res;
      try {
        res = await fetch(src.feed_url, { signal: controller.signal, headers: { 'user-agent': 'ApexESolution-NewsBot/1.0' } });
      } finally { clearTimeout(timer); }
      if (!res.ok) { skipped++; errors.push(`${src.name}: feed returned ${res.status}`); continue; }
      const items = parseRssItems(await res.text());
      for (const it of items) {
        try {
          const validated = validateNewsItem({
            category: ALLOWED_CATEGORIES.includes(src.category) ? src.category : 'Vacancy',
            title: it.title,
            date: it.date,
            summary: summariseFromTitle(it.title, src.name),
            sourceName: src.name,
            sourceUrl: it.link,
          });
          const r = await insertNews(env, validated);
          if (r.added) published++; else skipped++;
        } catch (e) { skipped++; }
      }
    } catch (e) {
      skipped++;
      errors.push(`${src.name}: ${e.message || 'fetch failed'}`);
    }
  }
  return { ok: true, published, skipped, errors };
}

// ------------------------------------------------------------------- routing
async function handleApi(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.replace(/^\/api\//, '').split('/').filter(Boolean);
  const method = request.method;
  if (!env.DB) return json({ ok: false, error: 'Database not connected (D1 binding DB missing).' }, 500);

  try {
    // ---------------------------------------------------------- public GET
    if (method === 'GET' && parts[0] === 'health' && parts.length === 1) {
      return json({ ok: true, service: 'apex-e-solution-backend', time: new Date().toISOString() });
    }
    if (method === 'GET' && parts[0] === 'content' && parts.length === 1) {
      return json(await publicContent(env));
    }
    if (method === 'GET' && parts[0] === 'products' && parts.length === 1) {
      let sql = 'SELECT * FROM products';
      const conds = [], binds = [];
      const cat = url.searchParams.get('category');
      const avail = url.searchParams.get('available');
      if (cat) { conds.push('category = ?'); binds.push(cat); }
      if (avail === '1' || avail === '0') { conds.push('available = ?'); binds.push(Number(avail)); }
      if (conds.length) sql += ' WHERE ' + conds.join(' AND ');
      sql += ' ORDER BY sort_order ASC, id ASC';
      const rows = (await env.DB.prepare(sql).bind(...binds).all()).results || [];
      return json({ ok: true, products: rows.map(rowProduct) });
    }
    if (method === 'GET' && parts[0] === 'news' && parts.length === 1) {
      const cat = url.searchParams.get('category');
      const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '20', 10) || 20, 1), 50);
      let sql = 'SELECT * FROM news';
      const binds = [];
      if (cat) { sql += ' WHERE category = ?'; binds.push(cat); }
      sql += ' ORDER BY date DESC, created_at DESC LIMIT ?';
      binds.push(limit);
      const rows = (await env.DB.prepare(sql).bind(...binds).all()).results || [];
      return json({ ok: true, news: rows.map(rowNews) });
    }
    if (method === 'GET' && parts[0] === 'services' && parts.length === 1) {
      const rows = (await env.DB.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all()).results || [];
      return json({ ok: true, services: rows.map(rowService) });
    }

    // ---------------------------------------------------------- admin login
    if (method === 'POST' && parts[0] === 'admin' && parts[1] === 'login') {
      const b = await readJson(request);
      const storedRow = await env.DB.prepare("SELECT value FROM site_content WHERE key='admin_password_hash'").first();
      const hasStoredHash = Boolean(storedRow && storedRow.value);
      if (!env.ADMIN_PASSWORD && !hasStoredHash) {
        return json({ ok: false, error: 'Admin password is not configured yet. Set the ADMIN_PASSWORD secret (see README) and try again.' }, 503);
      }
      if (!(await verifyAdminPassword(env, b.password || ''))) {
        return json({ ok: false, error: 'Wrong password. Please try again.' }, 401);
      }
      return json({ ok: true, token: await makeToken(env) });
    }

    // ------------------------------------------- everything below: admin only
    if (parts[0] === 'admin') {
      if (!(await checkToken(env, request))) {
        return json({ ok: false, error: 'Admin login required.' }, 401);
      }

      if (method === 'POST' && parts[1] === 'change-password') {
        const b = await readJson(request);
        if (!b.current || !b.next || String(b.next).length < 6) {
          return json({ ok: false, error: 'New password must be at least 6 characters.' }, 400);
        }
        if (String(b.next) === 'apex123') {
          return json({ ok: false, error: 'That password is the old demo password. Choose a different one.' }, 400);
        }
        if (!(await verifyAdminPassword(env, b.current))) {
          return json({ ok: false, error: 'Current password is wrong.' }, 401);
        }
        await env.DB.prepare(
          "INSERT INTO site_content (key, value) VALUES ('admin_password_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        ).bind(await sha256Hex(b.next)).run();
        return json({ ok: true });
      }

      if (method === 'GET' && parts[1] === 'dashboard') {
        const count = async (t) => ((await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first()) || {}).n || 0;
        return json({
          ok: true,
          counts: {
            products: await count('products'),
            productsAvailable: ((await env.DB.prepare('SELECT COUNT(*) AS n FROM products WHERE available = 1').first()) || {}).n || 0,
            productsOutOfStock: ((await env.DB.prepare('SELECT COUNT(*) AS n FROM products WHERE available = 0').first()) || {}).n || 0,
            news: await count('news'),
            newsDemo: ((await env.DB.prepare('SELECT COUNT(*) AS n FROM news WHERE is_demo = 1').first()) || {}).n || 0,
            services: await count('services'),
            newsSources: await count('news_sources'),
          },
        });
      }

      // ------------------------------------------------------------ products
      if (method === 'POST' && parts[1] === 'products' && parts.length === 2) {
        const b = await readJson(request);
        if (!b.name || !String(b.name).trim()) return json({ ok: false, error: 'Product name is required.' }, 400);
        if (b.category && !PRODUCT_CATEGORIES.includes(b.category)) {
          return json({ ok: false, error: 'Category must be one of: ' + PRODUCT_CATEGORIES.join(', ') }, 400);
        }
        if (b.price !== undefined && b.price !== null && (!Number.isInteger(b.price) || b.price < 0)) {
          return json({ ok: false, error: 'Price must be a whole number of rupees, or empty (Price on WhatsApp).' }, 400);
        }
        const id = 'p' + Date.now().toString(36);
        const maxOrder = ((await env.DB.prepare('SELECT MAX(sort_order) AS m FROM products').first()) || {}).m || 0;
        await env.DB.prepare(
          `INSERT INTO products (id, name, category, detail, price, price_note, available, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        ).bind(id, String(b.name).trim(), b.category || 'Stationery', String(b.detail || ''),
          b.price ?? null, 'Price on WhatsApp', b.available === false ? 0 : 1, maxOrder + 1).run();
        const row = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
        return json({ ok: true, product: rowProduct(row) }, 201);
      }
      if ((method === 'PUT' || method === 'PATCH') && parts[1] === 'products' && parts[2]) {
        const id = parts[2];
        const row = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
        if (!row) return json({ ok: false, error: 'Product not found.' }, 404);
        const b = await readJson(request);
        // PATCH /products/:id/stock — only the Available / Out of Stock toggle.
        if (method === 'PATCH' && parts[3] === 'stock') {
          if (typeof b.available !== 'boolean') return json({ ok: false, error: 'available must be true or false.' }, 400);
          await env.DB.prepare("UPDATE products SET available = ?, updated_at = datetime('now') WHERE id = ?")
            .bind(b.available ? 1 : 0, id).run();
        } else {
          if (b.category && !PRODUCT_CATEGORIES.includes(b.category)) {
            return json({ ok: false, error: 'Category must be one of: ' + PRODUCT_CATEGORIES.join(', ') }, 400);
          }
          if (b.price !== undefined && b.price !== null && (!Number.isInteger(b.price) || b.price < 0)) {
            return json({ ok: false, error: 'Price must be a whole number of rupees, or empty (Price on WhatsApp).' }, 400);
          }
          await env.DB.prepare(
            `UPDATE products SET name = ?, category = ?, detail = ?, price = ?, available = ?, updated_at = datetime('now') WHERE id = ?`,
          ).bind(
            b.name !== undefined ? String(b.name).trim() : row.name,
            b.category || row.category,
            b.detail !== undefined ? String(b.detail) : row.detail,
            b.price !== undefined ? b.price : row.price,
            b.available !== undefined ? (b.available ? 1 : 0) : row.available,
            id,
          ).run();
        }
        const updated = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
        return json({ ok: true, product: rowProduct(updated) });
      }
      if (method === 'DELETE' && parts[1] === 'products' && parts[2]) {
        await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(parts[2]).run();
        return json({ ok: true });
      }

      // ---------------------------------------------------------------- news
      if (method === 'POST' && parts[1] === 'news' && parts.length === 2) {
        const b = await readJson(request);
        let item;
        try { item = validateNewsItem(b); } catch (e) { return json({ ok: false, error: e.message }, 400); }
        const r = await insertNews(env, item);
        if (!r.added) return json({ ok: false, error: 'This news item already exists (same title + source link).' }, 409);
        return json({ ok: true, news: item }, 201);
      }
      // Daily job entry point (authenticated): the daily cron agent submits
      // ONE verified item at a time. Same validation, same auto-publish rules.
      if (method === 'POST' && parts[1] === 'news' && parts[2] === 'auto-add') {
        const b = await readJson(request);
        let item;
        try { item = validateNewsItem(b); } catch (e) { return json({ ok: false, error: e.message }, 400); }
        const r = await insertNews(env, item);
        return json({ ok: true, added: r.added, reason: r.reason || 'published', news: item });
      }
      if (method === 'PUT' && parts[1] === 'news' && parts[2]) {
        const id = parts[2];
        const row = await env.DB.prepare('SELECT * FROM news WHERE id = ?').bind(id).first();
        if (!row) return json({ ok: false, error: 'News item not found.' }, 404);
        const b = await readJson(request);
        const merged = {
          category: b.category || row.category,
          title: b.title !== undefined ? b.title : row.title,
          date: b.date || row.date,
          summary: b.summary !== undefined ? b.summary : row.summary,
          sourceName: b.sourceName !== undefined ? b.sourceName : row.source_name,
          sourceUrl: b.sourceUrl !== undefined ? b.sourceUrl : row.source_url,
        };
        try { validateNewsItem({ ...merged, id }); } catch (e) { return json({ ok: false, error: e.message }, 400); }
        await env.DB.prepare(
          `UPDATE news SET category = ?, title = ?, date = ?, summary = ?, source_name = ?, source_url = ? WHERE id = ?`,
        ).bind(merged.category, merged.title, merged.date, merged.summary, merged.sourceName, merged.sourceUrl, id).run();
        return json({ ok: true });
      }
      if (method === 'DELETE' && parts[1] === 'news' && parts[2]) {
        await env.DB.prepare('DELETE FROM news WHERE id = ?').bind(parts[2]).run();
        return json({ ok: true });
      }

      // ------------------------------------------------------------- services
      if (method === 'POST' && parts[1] === 'services' && parts.length === 2) {
        const b = await readJson(request);
        if (!b.id || !/^[a-z0-9-]+$/.test(b.id)) return json({ ok: false, error: 'Service id is required (lowercase letters, numbers, hyphens).' }, 400);
        if (!b.name || !String(b.name).trim()) return json({ ok: false, error: 'Service name is required.' }, 400);
        const maxOrder = ((await env.DB.prepare('SELECT MAX(sort_order) AS m FROM services').first()) || {}).m || 0;
        await env.DB.prepare(
          `INSERT INTO services (id, name, description, icon, sort_order) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET name = excluded.name, description = excluded.description, icon = excluded.icon`,
        ).bind(b.id, String(b.name).trim(), String(b.description || b.desc || ''), String(b.icon || ''), maxOrder + 1).run();
        const row = await env.DB.prepare('SELECT * FROM services WHERE id = ?').bind(b.id).first();
        return json({ ok: true, service: rowService(row) }, 201);
      }
      if (method === 'PUT' && parts[1] === 'services' && parts[2]) {
        const id = parts[2];
        const row = await env.DB.prepare('SELECT * FROM services WHERE id = ?').bind(id).first();
        if (!row) return json({ ok: false, error: 'Service not found.' }, 404);
        const b = await readJson(request);
        await env.DB.prepare(
          'UPDATE services SET name = ?, description = ?, icon = ? WHERE id = ?',
        ).bind(
          b.name !== undefined ? String(b.name).trim() : row.name,
          b.description !== undefined ? String(b.description) : (b.desc !== undefined ? String(b.desc) : row.description),
          b.icon !== undefined ? String(b.icon) : row.icon,
          id,
        ).run();
        return json({ ok: true });
      }
      if (method === 'DELETE' && parts[1] === 'services' && parts[2]) {
        const id = parts[2];
        await env.DB.prepare('DELETE FROM services WHERE id = ?').bind(id).run();
        return json({ ok: true });
      }

      // ------------------------------------------------------------- site text
      if (method === 'POST' && parts[1] === 'site' && parts.length === 2) {
        const b = await readJson(request);
        const keys = Object.keys(b).filter((k) => SITE_KEYS.includes(k));
        if (!keys.length) return json({ ok: false, error: 'Nothing to save. Allowed keys: ' + SITE_KEYS.join(', ') }, 400);
        for (const k of keys) {
          await env.DB.prepare(
            'INSERT INTO site_content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
          ).bind(k, String(b[k] ?? '')).run();
        }
        return json({ ok: true });
      }

      // ---------------------------------------------------------- news sources
      if (method === 'GET' && parts[1] === 'news-sources' && parts.length === 2) {
        const rows = (await env.DB.prepare('SELECT * FROM news_sources ORDER BY id ASC').all()).results || [];
        return json({ ok: true, sources: rows.map((r) => ({ id: r.id, name: r.name, feedUrl: r.feed_url, category: r.category, enabled: r.enabled === 1 })) });
      }
      if (method === 'POST' && parts[1] === 'news-sources' && parts.length === 2) {
        const b = await readJson(request);
        if (!b.name || !b.feedUrl) return json({ ok: false, error: 'name and feedUrl are required.' }, 400);
        if (!isTrustedSource(b.feedUrl)) {
          return json({ ok: false, error: 'feedUrl must be https:// on a trusted official domain (.gov.in / .nic.in or an approved aggregator).' }, 400);
        }
        if (b.category && !ALLOWED_CATEGORIES.includes(b.category)) {
          return json({ ok: false, error: 'Category must be Vacancy, Exam or Sarkari Yojana.' }, 400);
        }
        const r = await env.DB.prepare(
          'INSERT INTO news_sources (name, feed_url, category, enabled) VALUES (?, ?, ?, ?)',
        ).bind(String(b.name).trim(), b.feedUrl.trim(), b.category || 'Vacancy', b.enabled === false ? 0 : 1).run();
        return json({ ok: true, id: r.meta.last_row_id }, 201);
      }
      if (method === 'DELETE' && parts[1] === 'news-sources' && parts[2]) {
        await env.DB.prepare('DELETE FROM news_sources WHERE id = ?').bind(parts[2]).run();
        return json({ ok: true });
      }
    }

    return json({ ok: false, error: 'Not found.' }, 404);
  } catch (e) {
    return json({ ok: false, error: 'Server error: ' + (e.message || 'unknown') }, 500);
  }
}

function statusPage(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 16px;line-height:1.6"><h1>${title}</h1>${body}</body></html>`;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return withCors(new Response(null, { status: 204 }), request, env);
    }
    let response;
    if (url.pathname === '/' || url.pathname === '/admin') {
      const isAdmin = url.pathname === '/admin';
      response = new Response(
        statusPage(
          isAdmin ? 'APEX - E - SOLUTION — Admin' : 'APEX - E - SOLUTION — Backend API',
          isAdmin
            ? `<p>This Worker is the <strong>API + database</strong> for Apex E-Solution. The Admin Panel itself lives in the frontend (<code>admin.html</code>). Open the frontend Admin Panel and set <code>window.APEX_API_BASE</code> to this Worker URL (see <code>backend/README.md</code> &rarr; Frontend connection).</p><p>API health: <a href="/api/health">/api/health</a> &middot; Public data: <a href="/api/content">/api/content</a></p><p>Admin login: <code>POST /api/admin/login</code> with your password (set with <code>wrangler secret put ADMIN_PASSWORD</code>, then change it in Admin &rarr; Settings).</p>`
            : `<p>APEX - E - SOLUTION backend is running. Public API: <a href="/api/content">/api/content</a> &middot; Health: <a href="/api/health">/api/health</a></p><p>Frontend: set <code>window.APEX_API_BASE</code> to this URL. Admin Panel: open the frontend <code>admin.html</code>.</p>`,
        ),
        { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } },
      );
    } else if (url.pathname.startsWith('/api/')) {
      response = await handleApi(request, env);
    } else {
      response = json({ ok: false, error: 'Not found.' }, 404);
    }
    return withCors(response, request, env);
  },

  // Daily auto-news: cron "0 4 * * *" in wrangler.toml (09:30 IST).
  // Reads verified trusted RSS feeds only; never invents a vacancy.
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      try {
        const result = await runDailyNews(env);
        console.log('apex daily news:', JSON.stringify(result));
      } catch (e) {
        console.log('apex daily news failed:', e.message);
      }
    })());
  },
};
