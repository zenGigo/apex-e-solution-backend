// APEX - E - SOLUTION — Admin auth helpers (Cloudflare Workers)
// ------------------------------------------------------------------
// Password is NEVER stored in a file. Two places it can live:
//  1. The Cloudflare secret ADMIN_PASSWORD (production) — set with:
//       npx wrangler secret put ADMIN_PASSWORD
//  2. A SHA-256 hash in D1 site_content key 'admin_password_hash' — written
//     only by POST /api/admin/change-password after Aadil logs in and
//     chooses a new password in Admin → Settings.
// Login checks the stored hash first; if none exists yet, it checks the
// secret. The demo password 'apex123' from the frontend-only build is NOT
// a valid password here — Aadil must set a real one (see README).
// Tokens: <base64url(expiryMs)>.<HMAC-SHA256(secret, expiryMs)>, 12 hours.

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(key, text) {
  const k = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function b64urlEncode(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  return atob(str.replace(/-/g, '+').replace(/_/g, '/'));
}

export async function makeToken(env) {
  const exp = String(Date.now() + 12 * 60 * 60 * 1000);
  const sig = await hmacHex(env.ADMIN_PASSWORD || '', exp);
  return `${b64urlEncode(exp)}.${sig}`;
}

export async function checkToken(env, request) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || !env.ADMIN_PASSWORD) return false;
  const [expB64, sig] = token.split('.');
  if (!expB64 || !sig) return false;
  let exp;
  try { exp = b64urlDecode(expB64); } catch { return false; }
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expect = await hmacHex(env.ADMIN_PASSWORD, exp);
  if (sig.length !== expect.length) return false;
  // Constant-time-ish compare (timing is not critical here, but avoid early exit).
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expect.charCodeAt(i);
  return diff === 0;
}

export async function getStoredHash(env) {
  const row = await env.DB.prepare(
    "SELECT value FROM site_content WHERE key = 'admin_password_hash'",
  ).first();
  return row ? row.value : '';
}

export async function verifyAdminPassword(env, password) {
  if (!password) return false;
  const stored = await getStoredHash(env);
  if (stored) return (await sha256Hex(password)) === stored;
  if (!env.ADMIN_PASSWORD) return false; // no secret configured -> login disabled
  return password === env.ADMIN_PASSWORD;
}
