// Unit tests for src/news.js — run:  npm test   (node --test test/news.test.mjs)
// These test the rules that protect visitors from fake news. If any test
// fails, do NOT deploy until it passes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isTrustedSource, validateNewsItem, parseRssItems, summariseFromTitle,
} from '../src/news.js';

const good = {
  category: 'Vacancy',
  title: 'Bihar Police Constable Recruitment 2026 — Apply Online',
  date: '2026-12-13',
  summary: 'Bihar Police ne constable ki vacancy nikali hai, official notice me post aur last date di gayi hai.',
  sourceName: 'Bihar Police',
  sourceUrl: 'https://www.biharpolice.bih.nic.in/notice.pdf',
};

test('trusted sources: .gov.in / .nic.in pass, others fail', () => {
  assert.equal(isTrustedSource('https://www.biharpolice.bih.nic.in/x'), true);
  assert.equal(isTrustedSource('https://example.gov.in/x'), true);
  assert.equal(isTrustedSource('https://www.sarkariresult.com/page'), true);
  assert.equal(isTrustedSource('https://example.com/x'), false);
  assert.equal(isTrustedSource('http://www.biharpolice.bih.nic.in/x'), false); // http, not https
  assert.equal(isTrustedSource('not a url'), false);
});

test('valid item passes and isDemo is false', () => {
  const item = validateNewsItem(good);
  assert.equal(item.isDemo, false);
  assert.equal(item.category, 'Vacancy');
});

test('wrong category is rejected', () => {
  assert.throws(() => validateNewsItem({ ...good, category: 'Sports' }), /Category must be/);
});

test('untrusted source is rejected', () => {
  assert.throws(() => validateNewsItem({ ...good, sourceUrl: 'https://random-blog.com/post' }), /trusted official domain/);
});

test('short title / summary / bad date are rejected', () => {
  assert.throws(() => validateNewsItem({ ...good, title: 'Hi' }), /too short/);
  assert.throws(() => validateNewsItem({ ...good, summary: 'short' }), /too short/);
  assert.throws(() => validateNewsItem({ ...good, date: '13-12-2026' }), /YYYY-MM-DD/);
});

test('RSS parser reads items and skips items without a link', () => {
  const xml = `<rss><channel>
    <item><title>Vacancy A</title><link>https://example.gov.in/a</link><pubDate>Sat, 13 Dec 2026 00:00:00 GMT</pubDate></item>
    <item><title>No link item</title></item>
    <item><title>Vacancy B</title><link>https://example.gov.in/b</link><pubDate>Sat, 13 Dec 2026 00:00:00 GMT</pubDate></item>
  </channel></rss>`;
  const items = parseRssItems(xml);
  assert.equal(items.length, 2);
  assert.equal(items[0].title, 'Vacancy A');
  assert.equal(items[0].date, '2026-12-13');
  assert.deepEqual(parseRssItems('not xml at all'), []);
});

test('summary builder never invents facts — it only repeats the title', () => {
  const s = summariseFromTitle('Bihar Police Constable Recruitment 2026', 'Bihar Police');
  assert.match(s, /Bihar Police Constable Recruitment 2026/);
  assert.doesNotMatch(s, /5000 posts|last date is/i);
});
