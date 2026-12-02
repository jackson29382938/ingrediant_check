#!/usr/bin/env node
// Walk a store the way a shopper does and record whether ratings appear on every kind of page, not only search:
// home, deals, aisles and departments, best sellers, store fronts, and the products clicked into from them.
//
//   HARNESS_CHROME=<Chromium> node scripts/store-walk.mjs <store> [--out <dir>] [--max <pages>] [--headless]
//   stores: amazon walmart target costco instacart kroger safeway albertsons
//
// From each listing page it clicks one product (in-page navigation, as a shopper does) and queues a few of the
// listing and product links it finds, chosen at random. For each page it records the product links shown, the
// numeric rating badges, "?" and pending badges, and the product panel's state, with a screenshot. A page with
// products and no badge is reported as NO-BADGES. It only opens public pages, never signs in, and never solves or
// works around a bot check: a store that answers with one twice is left alone (reported as blocked).
// Run it headed on your own computer for the most coverage; cloud and data-centre addresses are often blocked.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const store = args.find((a, i) => !a.startsWith('--') && !['--out', '--max'].includes(args[i - 1]));
const out = flag('--out', fs.mkdtempSync(path.join(os.tmpdir(), 'ic-walk-')));
const MAX = Number(flag('--max', 30));

const KROGER = { product: /\/p\/[^/]+\/(\d{10,14})/, wander: /^\/(?:search\?|pl\/|d\/|savings)/,
  seeds: ['/', '/search?query=granola', '/search?query=yogurt', '/pl/breakfast/12', '/d/weekly-digital-deals'] };
const ACME = { product: /\/shop\/(?:product-details\.|pd\/(?:[^/]+\/)*?)(\d{6,})/, wander: /^\/shop\/(?:search-results|aisles|mf\/aisles|deals)/,
  seeds: ['/', '/shop/deals.html', '/shop/search-results.html?q=granola', '/shop/aisles/breakfast-cereal.html'] };
const STORES = {
  amazon: { origin: 'https://www.amazon.com', product: /\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/,
    wander: /^\/(?:s\?|b\?|b\/|gp\/bestsellers|gp\/new-releases|gp\/goldbox|deals|fresh|alm\/|stores\/)/,
    seeds: ['/', '/gp/goldbox', '/gp/bestsellers/grocery', '/gp/new-releases/grocery', '/s?k=granola&i=grocery', '/s?k=peanut+butter',
      '/s?k=frozen+pizza', '/s?k=protein+bar', '/b?node=16310101', '/fresh'] },
  walmart: { origin: 'https://www.walmart.com', product: /\/ip\/(?:[^/]+\/)?(\d+)/, wander: /^\/(?:search\?|cp\/|browse\/|shop\/)/,
    seeds: ['/', '/shop/deals/food', '/shop/deals', '/cp/food/976759', '/search?q=granola', '/search?q=peanut+butter', '/search?q=yogurt'] },
  target: { origin: 'https://www.target.com', product: /\/p\/(?:[^/]+\/)?-\/A-(\d+)/, wander: /^\/(?:s\?|c\/|pl\/|b\/|deals|sale)/,
    seeds: ['/', '/c/grocery/-/N-5xt1a', '/c/grocery-deals/-/N-k4uyq', '/c/snacks-grocery/-/N-5xsy9', '/s?searchTerm=granola', '/s?searchTerm=yogurt'] },
  costco: { origin: 'https://www.costco.com', product: /(?:\.product\.|\/p\/(?:[^/]+\/)*)(\d{6,})/, wander: /^\/(?:s\?|[a-z0-9-]+\.html)/,
    seeds: ['/', '/grocery-household.html', '/snacks.html', '/s?keyword=granola'] },
  instacart: { origin: 'https://www.instacart.com', product: /\/(?:products|items)\/(\d+)/, wander: /^\/store\/[^/]+\/(?:s\?|collections|storefront)|^\/store\/s\?/,
    seeds: ['/store/s?k=granola', '/store/sprouts/storefront', '/store/sprouts/collections/snacks-and-candy', '/store/aldi/s?k=cereal'] },
  kroger: { origin: 'https://www.kroger.com', ...KROGER },
  safeway: { origin: 'https://www.safeway.com', ...ACME },
  albertsons: { origin: 'https://www.albertsons.com', ...ACME },
};
const S = STORES[store];
if (!S) { console.error(`usage: store-walk.mjs <${Object.keys(STORES).join('|')}> [--out dir] [--max n] [--headless]`); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

const CHALLENGE = /press\s*&\s*hold|robot or human|verify you are human|access denied|are you a robot|unusual traffic|captcha|temporarily blocked|just a moment|check the box to continue|quick verification|request unsuccessful|pardon our interruption|click the button below to continue shopping/i;
const pw = require('playwright');
const context = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'ic-walk-profile-')), {
  headless: args.includes('--headless'), ...(process.env.HARNESS_CHROME ? { executablePath: process.env.HARNESS_CHROME } : { channel: 'chromium' }),
  ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}),
  viewport: { width: 1360, height: 900 },
  args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`, ...(process.env.HTTPS_PROXY ? ['--disable-http2'] : [])],
});
const page = await context.newPage();
const report = { store, pages: [] };

const snapshot = () => page.evaluate(source => {
  const product = new RegExp(source);
  const shown = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const values = [...document.querySelectorAll('.air-badge, .air-cart-badge')].filter(shown).map(b => (b.textContent || '').trim());
  const ids = new Set();
  for (const a of document.querySelectorAll('a[href]')) {
    if (!shown(a)) continue;
    try { const u = new URL(a.href); const m = u.origin === location.origin && u.pathname.match(product); if (m) ids.add(m[1]); } catch { /* not a link */ }
  }
  const panel = document.getElementById('air-score-panel');
  return { url: location.href, title: document.title.slice(0, 100), text: (document.body?.innerText || '').slice(0, 2000), productLinks: ids.size,
    numeric: values.filter(v => /^\d/.test(v)).length, unknown: values.filter(v => v === '?').length, pending: values.filter(v => v === '…').length,
    values: values.slice(0, 30), panel: panel ? panel.dataset.airState || 'present' : null };
}, S.product.source).catch(e => ({ error: String(e.message).slice(0, 150) }));

async function settle(isProduct) {
  if (isProduct) {
    await page.waitForFunction(() => ['scored', 'not-food', 'fail', 'personal-care'].includes(document.getElementById('air-score-panel')?.dataset.airState), null, { timeout: 25000 }).catch(() => {});
    return;
  }
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 800).catch(() => {}); await page.waitForTimeout(1000); }
  let last = -1;
  for (let t = 0; t < 10; t++) {
    await page.waitForTimeout(3000);
    const s = await snapshot();
    if (s.numeric && !s.pending && s.numeric === last) break;
    last = s.numeric;
  }
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('.air-badge')].find(x => /^\d/.test(x.textContent.trim())) || document.querySelector('.air-badge');
    if (b) b.scrollIntoView({ block: 'center' }); else window.scrollTo(0, 0);
  }).catch(() => {});
}

async function visit(url, how) {
  const entry = { n: report.pages.length, url, how };
  try {
    if (how === 'click') {
      const u = new URL(url);
      const link = await page.$(`a[href="${u.pathname + u.search}"], a[href="${url}"]`);
      if (link) await link.evaluate(a => a.click());
      else entry.how = 'goto';
    }
    if (entry.how === 'goto') entry.status = (await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }))?.status();
    await page.waitForTimeout(4000);
    let s = await snapshot();
    const blocked = x => CHALLENGE.test(`${x.title} ${(x.text || '').slice(0, 1500)}`) || /\/blocked\?|\/checkpoint\//.test(x.url || '') || (!x.title && !(x.text || '').trim());
    entry.challenge = blocked(s);
    const isProduct = S.product.test(new URL(s.url || url).pathname);
    entry.kind = isProduct ? 'product' : 'list';
    if (!entry.challenge) await settle(isProduct);
    s = await snapshot();
    Object.assign(entry, { finalUrl: s.url, title: s.title, productLinks: s.productLinks, numeric: s.numeric, unknown: s.unknown, pending: s.pending, values: s.values, panel: s.panel });
    entry.challenge = entry.challenge || blocked(s);
    entry.verdict = entry.challenge ? 'blocked' : isProduct ? (['scored', 'not-food', 'personal-care'].includes(s.panel) ? 'ok' : `panel:${s.panel}`)
      : !s.productLinks ? 'no-products' : s.numeric ? 'ok' : 'NO-BADGES';
    entry.shot = `${String(entry.n).padStart(2, '0')}-${entry.kind}.png`;
    await page.screenshot({ path: path.join(out, entry.shot) }).catch(() => {});
  } catch (e) { entry.verdict = 'error'; entry.error = String(e.message).slice(0, 200); }
  report.pages.push(entry);
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  console.error(`${entry.n} [${entry.how}] ${entry.verdict} products=${entry.productLinks ?? '-'} rated=${entry.numeric ?? '-'} ?=${entry.unknown ?? '-'} panel=${entry.panel ?? '-'} ${(entry.finalUrl || url).slice(0, 110)}`);
  return entry;
}

const harvest = () => page.evaluate(({ productSource, wanderSource }) => {
  const product = new RegExp(productSource), wander = new RegExp(wanderSource);
  const products = new Set(), lists = new Set();
  for (const a of document.querySelectorAll('a[href]')) {
    let u; try { u = new URL(a.href); } catch { continue; }
    if (u.origin !== location.origin || !a.getBoundingClientRect().width) continue;
    if (product.test(u.pathname)) products.add(u.href); else if (wander.test(u.pathname + u.search)) lists.add(u.href);
  }
  return { products: [...products], lists: [...lists] };
}, { productSource: S.product.source, wanderSource: S.wander.source }).catch(() => ({ products: [], lists: [] }));

const seen = new Set();
const frontier = S.seeds.map(s => new URL(s, S.origin).href);
const later = [];
let blocks = 0;
while (report.pages.length < MAX && (frontier.length || later.length)) {
  const url = frontier.length ? frontier.shift() : later.splice(Math.floor(Math.random() * later.length), 1)[0];
  if (seen.has(url)) continue;
  seen.add(url);
  const entry = await visit(url, 'goto');
  if (entry.verdict === 'blocked') { if (++blocks >= 2) { console.error('stopping: the store keeps answering with a bot check'); break; } continue; }
  const links = await harvest();
  if (entry.kind === 'list' && links.products.length && report.pages.length < MAX) {
    const pick = links.products[Math.floor(Math.random() * Math.min(24, links.products.length))];
    if (!seen.has(pick)) { seen.add(pick); await visit(pick, 'click'); }
  }
  for (const l of links.lists.slice(0, 40)) if (!seen.has(l) && Math.random() < 0.15) later.push(l);
  for (const p of links.products.slice(0, 40)) if (!seen.has(p) && Math.random() < 0.05) later.push(p);
}
await context.close();
report.summary = {};
for (const p of report.pages) report.summary[p.verdict] = (report.summary[p.verdict] || 0) + 1;
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
console.error(`report and screenshots in ${out}`);
