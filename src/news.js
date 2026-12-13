// APEX - E - SOLUTION — News rules (shared by the API and the daily job)
// ---------------------------------------------------------------------------
// HARD RULES — do not weaken these:
//  1. NEVER invent a vacancy, exam date, result or yojana. If no trusted
//     source confirms it, do NOT publish it.
//  2. NEVER copy text verbatim from another site. Summaries must be written
//     in the shop's own words — short and factual.
//  3. EVERY item MUST have a real official source link (https://) on a
//     trusted domain: *.gov.in, *.nic.in, or a named trusted aggregator
//     Aadil has approved (sarkariresult.com, employmentnews.gov.in,
//     india.gov.in). Anything else is rejected.
//  4. Category must be exactly one of: Vacancy | Exam | Sarkari Yojana.
//  5. Deduplicate by (title + sourceUrl). Keep at most 20 items, newest first.
//  6. Demo items (isDemo: true) are NOT real news — the first real item
//     added deletes them, so visitors never see fake news.
//
// This file is pure logic (no Worker-only globals), so it can be unit-tested
// with plain Node:  node --test test/news.test.mjs  (see TESTING.md)

export const ALLOWED_CATEGORIES = ['Vacancy', 'Exam', 'Sarkari Yojana'];
export const MAX_NEWS_ITEMS = 20;

const TRUSTED_HOSTS = [
  'www.sarkariresult.com', 'sarkariresult.com',
  'www.employmentnews.gov.in', 'employmentnews.gov.in',
  'www.india.gov.in', 'india.gov.in',
];

export function isTrustedSource(urlString) {
  try {
    const u = new URL(urlString);
    if (u.protocol !== 'https:') return false;
    if (TRUSTED_HOSTS.includes(u.hostname)) return true;
    return u.hostname.endsWith('.gov.in') || u.hostname.endsWith('.nic.in');
  } catch {
    return false;
  }
}

// Validate one news item coming from Admin or from the daily job.
// Throws an Error with a plain message if it must not be published.
export function validateNewsItem(item) {
  if (!item || typeof item !== 'object') throw new Error('News item must be an object.');
  if (!ALLOWED_CATEGORIES.includes(item.category)) {
    throw new Error('Category must be Vacancy, Exam or Sarkari Yojana.');
  }
  if (!item.title || item.title.trim().length < 10) throw new Error('Title is too short.');
  if (!item.summary || item.summary.trim().length < 20) {
    throw new Error('Summary is too short — write it in your own words.');
  }
  if (!item.date || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
    throw new Error('Date must be YYYY-MM-DD.');
  }
  if (!isTrustedSource(item.sourceUrl)) {
    throw new Error(
      'sourceUrl must be https:// on a trusted official domain (.gov.in / .nic.in or an approved aggregator). Got: ' + item.sourceUrl,
    );
  }
  return {
    id: item.id || ('n' + Date.now().toString(36)),
    category: item.category,
    title: item.title.trim(),
    date: item.date,
    summary: item.summary.trim(),
    sourceName: (item.sourceName || 'Official source').trim(),
    sourceUrl: item.sourceUrl.trim(),
    isDemo: false,
  };
}

// Build a short factual summary from an RSS item WITHOUT copying its
// description verbatim. Uses only the title's own facts plus the source
// name — no invented post names, dates or seat counts. The daily job must
// still have a human/agent verify the item before it counts as confirmed;
// this function only turns a confirmed RSS title into a safe short summary.
export function summariseFromTitle(title, sourceName) {
  const clean = String(title || '').replace(/\s+/g, ' ').trim();
  return `${clean} — poori jaankari aur official notice ke liye ${sourceName} par source link dekhein.`;
}

// Parse a small RSS/Atom feed (XML text) into { title, link, date } items.
// Returns [] on any parse problem — never throws, never guesses.
export function parseRssItems(xmlText) {
  if (!xmlText || typeof xmlText !== 'string') return [];
  const items = [];
  const itemRe = /<(?:item|entry)>([\s\S]*?)<\/(?:item|entry)>/g;
  let m;
  const tag = (block, name) => {
    const r = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`);
    const hit = block.match(r);
    if (!hit) return '';
    return hit[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').trim();
  };
  while ((m = itemRe.exec(xmlText)) !== null && items.length < 50) {
    const block = m[1];
    const title = tag(block, 'title');
    let link = tag(block, 'link');
    // Atom links are <link href="..."/> — fall back to the href attribute.
    if (!link) {
      const href = block.match(/<link[^>]*href="([^"]+)"/);
      if (href) link = href[1];
    }
    const dateRaw = tag(block, 'pubDate') || tag(block, 'published') || tag(block, 'updated');
    const date = dateRaw ? new Date(dateRaw) : new Date();
    if (!title || !link) continue;
    items.push({
      title,
      link,
      date: Number.isNaN(date.getTime()) ? new Date().toISOString().slice(0, 10) : date.toISOString().slice(0, 10),
    });
  }
  return items;
}
