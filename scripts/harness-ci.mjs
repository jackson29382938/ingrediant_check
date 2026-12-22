#!/usr/bin/env node
// Drive tests/harness.html + lifecycle + OCR smoke + popup compare in Chromium.
// No Amazon network, no login. Used by CI (`npm run harness:ci`).
import { createServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { personalCareEndToEnd } from './personal-care-harness.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sameDayGroceryEndToEnd } from './same-day-grocery-harness.mjs';
import { sameDayLayoutsEndToEnd } from './same-day-layouts-harness.mjs';
import { nonfoodSortEndToEnd } from './nonfood-sort-harness.mjs';
import { recallEndToEnd } from './recall-harness.mjs';
import { historyScanEndToEnd } from './history-scan-harness.mjs';
import { ordersEndToEnd } from './orders-harness.mjs';
import { shoppingEndToEnd } from './shopping-harness.mjs';
import { bottomFiveEndToEnd } from './bottom-five-harness.mjs';
import { cartEndToEnd, amazonCartEndToEnd } from './cart-harness.mjs';
import { cartLabelRecoveryEndToEnd } from './cart-label-recovery-harness.mjs';
import { numbersOpenTheProduct, ratingBesideTheLink } from './badge-harness.mjs';

const require = createRequire(import.meta.url);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.HARNESS_PORT || 8731);
const TYPES = {
  '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json',
  '.png': 'image/png', '.gz': 'application/gzip', '.wasm': 'application/wasm',
};

function startServer() {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      let p;
      try {
        p = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
      } catch {
        res.writeHead(400); return res.end('bad request');
      }
      if (p === '/') p = '/tests/harness.html';
      if (p === '/fixtures.js') p = '/tests/harness-fixtures.js';
      const file = path.resolve(root, p.replace(/^[/\\]+/, ''));
      const insideRoot = file === root || file.startsWith(root + path.sep);
      if (!insideRoot || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); return res.end('not found');
      }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'text/plain', 'cache-control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
    server.on('error', error => reject(error.code === 'EADDRINUSE'
      ? new Error(`harness-ci: port ${PORT} is already in use; stop the other harness or set HARNESS_PORT`)
      : error));
  });
}

function loadPlaywright() {
  const candidates = [
    'playwright',
    'playwright-core',
    path.join(root, 'node_modules', 'playwright'),
    path.join(root, 'node_modules', 'playwright-core'),
  ];
  for (const spec of candidates) {
    try { return require(spec); } catch { /* try next */ }
  }
  return null;
}

async function withPage(browser, url, fn) {
  const page = await browser.newPage();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    return await fn(page);
  } finally {
    await page.close();
  }
}

async function run() {
  const pw = loadPlaywright();
  if (!pw || !pw.chromium) {
    console.error('harness-ci: Playwright is not installed. CI installs it for this job only.');
    process.exit(1);
  }
  const server = await startServer();
  // HARNESS_CHROME: a Chromium to use instead of the one Playwright downloaded (a machine with a
  // preinstalled browser whose build differs from this Playwright's).
  const executablePath = process.env.HARNESS_CHROME || undefined;
  const browser = await pw.chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  // Every page is watched: an uncaught error, an [AIR] line (the content scripts' catch-all logging)
  // or a console error fails the run at the end, even when the page's own checks passed. A resource
  // that fails to load is not counted: the harness serves no Amazon images.
  const pageErrors = [];
  const openPage = browser.newPage.bind(browser);
  browser.newPage = async (...args) => {
    const page = await openPage(...args);
    const where = () => page.url().replace(/^https?:\/\/[^/]+/, '') || '(blank)';
    page.on('pageerror', err => pageErrors.push(`${where()}: uncaught ${err.message}`));
    page.on('console', message => {
      const text = message.text();
      if (/^Failed to load resource/.test(text)) return;
      if (text.includes('[AIR]') || message.type() === 'error') pageErrors.push(`${where()}: ${text}`);
    });
    return page;
  };
  const base = `http://127.0.0.1:${PORT}`;
  try {
    await withPage(browser, `${base}/`, async page => {
      await page.waitForFunction(() => {
        const v = document.getElementById('verdict');
        return v && /via nic-ingredients-content/.test(v.textContent || '');
      }, { timeout: 15000 });
      const oats = await page.evaluate(() => {
        const host = document.getElementById('air-score-panel');
        const verdict = document.getElementById('verdict')?.textContent || '';
        const shadow = (window.AIR && AIR.panel && AIR.panel.shadowOf && AIR.panel.shadowOf(host))
          || host?.shadowRoot;
        const score = shadow?.querySelector('.score')?.textContent || '';
        return { verdict, score, hasPanel: !!host };
      });
      if (!oats.hasPanel) throw new Error('panel harness: oats fixture did not mount a panel');
      if (Number(oats.score) < 85) throw new Error(`panel harness: oats scored ${oats.score}`);
      console.log('  ok  panel oats →', oats.score, oats.verdict.replace(/\s+/g, ' ').slice(0, 80));

      await page.click('button[data-fx="shampoo"]');
      await page.waitForFunction(() => /NOT FOOD/i.test(document.getElementById('verdict')?.textContent || ''), { timeout: 8000 });
      console.log('  ok  panel shampoo → not food');

      await page.click('button[data-fx="none"]');
      await page.waitForFunction(() => /extract failed/i.test(document.getElementById('verdict')?.textContent || ''), { timeout: 8000 });
      console.log('  ok  panel none → paste / failure');

      const sanitized = await page.evaluate(() => {
        const host = document.createElement('div'); document.body.append(host);
        const shadow = AIR.panel.mount(host, '<style>.safe-test { color: rgb(1, 2, 3); }</style><div class="card safe-test">Safe text</div><script>window.__unsafePanel=true</script><img src="missing.png" onerror="window.__unsafePanel=true"><a href="javascript:window.__unsafePanel=true">Unsafe URL</a>');
        const failing = window.DOMPurify(new Proxy(window, { get(target, key) {
          if (key === 'DOMParser') return class { parseFromString() { throw new Error('Parser failure'); } };
          return Reflect.get(target, key, target);
        } }));
        const closed = failing.sanitize('<img src=x onerror=alert(1)>', { RETURN_DOM_FRAGMENT: true }) === null;
        const result = closed && !shadow.querySelector('script,[onerror],a[href]') && !window.__unsafePanel
          && getComputedStyle(shadow.querySelector('.safe-test')).color === 'rgb(1, 2, 3)';
        host.remove(); return result;
      });
      if (!sanitized) throw new Error('Panel sanitizer did not remove executable input or preserve scoped styles');
      console.log('  ok  panel sanitizer → executable input removed, shadow styles preserved');

      // Every panel state, rendered into the page so the contrast check can read it (on Amazon it
      // sits in a closed shadow root). Disabled controls are exempt, as WCAG allows.
      await page.evaluate(() => {
        const box = document.createElement('div');
        box.id = 'contrast-panels';
        const result = AIR.engine.score({ name: 'Cereal', ingredients_text: 'sugar, corn, red 40, natural flavors, bht, milk',
          labels: 'USDA Organic' }, { allergens: ['milk'] });
        box.innerHTML = [
          AIR.panel.render(result, { title: 'Cereal', confidence: 0.6, via: 'label-ocr' }),
          AIR.panel.renderFailure({ title: 'Kefir', ocrAttempted: true, lowCoverage: true }),
          AIR.panel.renderNotFood({ title: 'Shampoo', ingestible: { ok: false, reason: 'Beauty', negatives: ['shampoo'] } }),
          AIR.panel.renderLoading({ title: 'Oats', ocr: true, slow: true }),
          AIR.panel.renderBreakdown(result, { asin: 'B000000001', score: result.score, verdict: result.verdict, detail: 'full' }),
        ].join('');
        box.querySelectorAll('[hidden]').forEach(el => { el.hidden = false; });
        document.body.append(box);
      });
      const panelContrast = await page.evaluate(contrastProblems, '#contrast-panels');
      if (panelContrast.length) throw new Error(`panel contrast:\n  ${panelContrast.join('\n  ')}`);
      console.log('  ok  panel → every state meets text contrast');
    });

    await withPage(browser, `${base}/tests/harness-lifecycle.html`, async page => {
      await page.waitForFunction(() => window.__lifecycle && window.__lifecycle.phase === 'done', { timeout: 20000 });
      const life = await page.evaluate(() => window.__lifecycle);
      if (life.panelState !== 'scored') throw new Error(`lifecycle: expected scored, got ${life.panelState}`);
      if (life.extractCalls !== 1) throw new Error(`lifecycle: extractCalls ${life.extractCalls}, expected 1`);
      if ((life.extractsDuringChurn || 0) !== 0) {
        throw new Error(`lifecycle: extractsDuringChurn ${life.extractsDuringChurn}, expected 0`);
      }
      console.log('  ok  lifecycle food →', JSON.stringify({
        panelState: life.panelState, extractCalls: life.extractCalls, extractsDuringChurn: life.extractsDuringChurn,
      }));
    });

    await withPage(browser, `${base}/tests/harness-lifecycle.html?kind=nonfood`, async page => {
      await page.waitForFunction(() => window.__lifecycle && window.__lifecycle.phase === 'done', { timeout: 20000 });
      const life = await page.evaluate(() => window.__lifecycle);
      if (life.panelState !== 'not-food') throw new Error(`lifecycle nonfood: expected not-food, got ${life.panelState}`);
      if (life.extractCalls !== 0) throw new Error(`lifecycle nonfood: extractCalls ${life.extractCalls}, expected 0`);
      console.log('  ok  lifecycle shampoo → not-food, extractCalls 0');
    });

    await withPage(browser, `${base}/tests/harness-ocr.html`, async page => {
      await page.waitForFunction(() => window.__ocrSmoke && (window.__ocrSmoke.ok || window.__ocrSmoke.error), { timeout: 90000 });
      const smoke = await page.evaluate(() => window.__ocrSmoke);
      if (!smoke || !smoke.ok) throw new Error(`ocr harness: worker did not start (${smoke && smoke.error})`);
      if (!smoke.workerReady) throw new Error('ocr harness: workerReady is false');
      console.log('  ok  ocr smoke → vendored Tesseract worker started (no Amazon)');
    });

    const cache = require(path.join(root, 'src/engine/db/score-cache.js'));
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
    const version = manifest.version;
    const fp = cache.fingerprint({});
    const now = Date.now();
    const store = 'www.amazon.com';
    const oatsKey = cache.key(store, 'B08KQM8K62');
    const barKey = cache.key(store, 'B00LOAW7U6');
    const milkKey = cache.key(store, 'B000000003');
    const instacartKey = cache.key('instacart.com', '2695935'), krogerKey = cache.key('kroger.com', '0001111008490');
    const seed = {
      enabled: true, badges: true, foodOnly: true,
      [instacartKey]: { schema: cache.SCHEMA, cacheRevision: cache.CACHE_REVISION, t: now - 5000, v: '1.15.1', store: 'instacart.com', asin: '2695935', prefs: fp, source: 'page', score: 62, name: 'Instacart oats' },
      [krogerKey]: { schema: cache.SCHEMA, cacheRevision: cache.CACHE_REVISION, t: now - 6000, v: '1.15.1', store: 'kroger.com', asin: '0001111008490', prefs: fp, source: 'page', score: 83, name: 'Kroger oats' },
      [oatsKey]: {
        schema: cache.SCHEMA, t: now - 1000, v: version, store, asin: 'B08KQM8K62',
        prefs: fp, source: 'page', score: 96, name: 'Organic Rolled Oats', verdict: 'Excellent', nova: 1,
      },
      [barKey]: {
        schema: cache.SCHEMA, t: now, v: version, store, asin: 'B00LOAW7U6',
        prefs: fp, source: 'page', score: 28, name: 'Kefir', verdict: 'Poor', nova: 4,
      },
      [milkKey]: {
        schema: cache.SCHEMA, t: now - 2000, v: version, store, asin: 'B000000003',
        prefs: fp, source: 'page', score: 74, name: 'Whole Milk', verdict: 'Good', nova: 1,
      },
    };
    const comparePage = await browser.newPage();
    try {
      await comparePage.addInitScript(({ version: v, seed: data }) => {
        window.chrome = {
          runtime: { lastError: null, getManifest: () => ({ version: v }), openOptionsPage() {} },
          i18n: { getMessage: () => '' },
          tabs: { query: (q, cb) => cb([]) },
          permissions: {
            contains: (p, cb) => cb(false),
            request: (p, cb) => cb(false),
            remove: (p, cb) => cb(true),
          },
          storage: {
            onChanged: { addListener() {} },
            local: {
              get(keys, cb) {
                const result = keys == null ? { ...data }
                  : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map(k => [k, data[k]]));
                if (typeof cb === 'function') cb(result);
                return Promise.resolve(result);
              },
              set(values, cb) {
                Object.assign(data, values);
                if (typeof cb === 'function') cb();
                return Promise.resolve();
              },
              remove(keys, cb) {
                for (const k of (Array.isArray(keys) ? keys : [keys])) delete data[k];
                if (typeof cb === 'function') cb();
                return Promise.resolve();
              },
            },
          },
        };
      }, { version, seed });
      await comparePage.goto(`${base}/src/options/popup.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await comparePage.waitForFunction(() => {
        const pick = document.getElementById('comparePick');
        const grid = document.getElementById('compareGrid');
        return pick && !pick.hidden && grid && grid.querySelectorAll('.compare-card').length === 2;
      }, { timeout: 8000 });
      const cmp = await comparePage.evaluate(() => {
        const nums = [...document.querySelectorAll('.compare-card .ps-num')].map(el => el.textContent);
        const empty = document.getElementById('compareEmpty');
        return { nums, emptyHidden: !!(empty && empty.hidden), options: document.getElementById('compareA').options.length };
      });
      if (cmp.options < 2) throw new Error(`compare: expected 2+ options, got ${cmp.options}`);
      if (!cmp.emptyHidden) throw new Error('compare: empty copy still visible with two cache hits');
      if (!cmp.nums.includes('96') || !cmp.nums.includes('28')) {
        throw new Error(`compare: cards ${JSON.stringify(cmp.nums)}, expected 96 and 28`);
      }
      // The comparison sits under "More" (collapsed until asked for).
      await comparePage.click('#moreBox > summary');
      await comparePage.selectOption('#compareB', milkKey);
      await comparePage.waitForFunction(() => {
        const nums = [...document.querySelectorAll('.compare-card .ps-num')].map(el => el.textContent);
        return nums.includes('74');
      }, { timeout: 5000 });
      console.log('  ok  popup compare →', cmp.nums.join(' vs '), `(${cmp.options} cached, B→74)`);
      for (const [key, score, host] of [[instacartKey, '62', 'instacart.com'], [krogerKey, '83', 'kroger.com']]) {
        await comparePage.selectOption('#compareB', key);
        await comparePage.waitForFunction(score => [...document.querySelectorAll('.compare-card .ps-num')].some(n => n.textContent === score), score);
        const hrefs = await comparePage.locator('.compare-card a').evaluateAll(links => links.map(a => a.href));
        if (!hrefs.some(href => new URL(href).hostname === 'www.' + host)) throw new Error('Missing safe compare product link: ' + host);
      }
      console.log('  ok  Compare → Instacart/Kroger saved scores survive an app-version change, appear in picker, and link to public products');

      // Goals combine across tabs: picking one on another tab keeps that tab open with it selected,
      // and each tab counts its picks. (It used to jump back to the first goal's tab.)
      const pickGoal = async (category, n) => {
        const picker = comparePage.locator('#goalPicker');
        if (await picker.count() && !(await picker.evaluate(el => el.open))) await picker.locator('summary').click();
        await comparePage.click(`.preset-cat[data-category="${category}"]`);
        const id = await comparePage.evaluate(i => [...document.querySelectorAll('.preset')][i].dataset.preset, n);
        await comparePage.click(`.preset[data-preset="${id}"]`);
        await comparePage.waitForFunction(g => document.querySelector(`.preset[data-preset="${g}"]`)?.getAttribute('aria-pressed') === 'true', id, { timeout: 3000 });
        return id;
      };
      const g1 = await pickGoal('everyday', 1);
      const g2 = await pickGoal('goals', 0);
      const multi = await comparePage.evaluate(() => ({
        tab: document.querySelector('.preset-cat[aria-selected="true"]').dataset.category,
        labels: [...document.querySelectorAll('.preset-cat')].map(t => t.textContent),
        active: document.getElementById('presetActiveName').textContent,
      }));
      const stored = await comparePage.evaluate(() => new Promise(r => chrome.storage.local.get('goals', o => r(o.goals))));
      if (multi.tab !== 'goals' || JSON.stringify(stored) !== JSON.stringify([g1, g2]) || !/ \+ /.test(multi.active)
        || !multi.labels.some(l => / · 1$/.test(l)) || multi.labels.filter(l => / · 1$/.test(l)).length !== 2) {
        throw new Error(`popup goals: ${JSON.stringify({ ...multi, stored })}`);
      }
      console.log('  ok  popup goals → two goals on two tabs combine; the clicked tab stays open; tabs count their picks');

      // The Amazon-request options must say so without "Why these matter" being opened.
      const net = await comparePage.evaluate(() => {
        const shown = el => !!el && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
        const line = id => document.getElementById(id).closest('label').querySelector('.net');
        return {
          auto: shown(line('autoScoreSearch')), hover: shown(line('hoverScore')),
          link: shown(document.getElementById('openNetwork')),
          longHidden: !shown(document.getElementById('autoScoreSearch').closest('label').querySelector('.d')),
        };
      });
      if (!net.auto || !net.hover || !net.link || !net.longHidden) {
        throw new Error(`popup network disclosure: ${JSON.stringify(net)}`);
      }
      console.log('  ok  popup names Amazon requests up front (auto-rate, hover, access link)');
    } finally {
      await comparePage.close();
    }

    // Popup on a Target tab: Chrome hides the address (no host permission), so the card comes from
    // the content script's own reply, validated like a cached score.
    const targetPopup = await browser.newPage();
    try {
      await targetPopup.addInitScript(({ v }) => {
        const data = {};
        window.chrome = {
          runtime: { lastError: null, getManifest: () => ({ version: v }), openOptionsPage() {} },
          i18n: { getMessage: () => '' },
          tabs: {
            query: (q, cb) => cb([{ id: 7 }]),
            // Built in the page, where AIR.db.scoreCache exists, so the fingerprint is the real one.
            sendMessage: async () => ({
              schema: AIR.db.scoreCache.SCHEMA, v, t: Date.now() - 1000, store: 'target.com', asin: '16600402',
              prefs: AIR.db.scoreCache.fingerprint({}, 'page'), score: 96, verdict: 'Excellent', nova: 3,
              source: 'page', provenanceSource: '', name: 'Boulder Canyon Avocado Oil Chips' }),
          },
          permissions: { contains: (p, cb) => cb(false) },
          storage: { onChanged: { addListener() {} }, local: {
            get(keys, cb) { const r = {}; if (typeof cb === 'function') cb(r); return Promise.resolve(r); },
            set(values, cb) { Object.assign(data, values); if (typeof cb === 'function') cb(); return Promise.resolve(); },
          } },
        };
      }, { v: version });
      await targetPopup.goto(`${base}/src/options/popup.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await targetPopup.waitForFunction(() => !document.getElementById('pageScore').hidden, { timeout: 8000 });
      const card = await targetPopup.evaluate(() => document.getElementById('pageScore').innerText.replace(/\s+/g, ' '));
      if (!/This page · Target/i.test(card) || !/96/.test(card)) throw new Error(`target popup card: ${card}`);
      console.log('  ok  popup → Target tab card from the content script\'s reply:', card.trim());
    } finally {
      await targetPopup.close();
    }

    // Amazon's Sort by menu (src/content/sort.js): two options join it; picking one is caught before
    // Amazon's own menu code, opens the side panel and sends the list; Amazon's page is not reordered.
    let sentResults = null;
    await withPage(browser, `${base}/tests/harness-sort.html`, async sortPage => {
      const unitText = 'Price per ounce: Low to High';
      const scoreText = 'Ingredient Check score: High to Low';
      await sortPage.waitForFunction(t => window.__options().includes(t), scoreText, { timeout: 10000 });
      const options = await sortPage.evaluate(() => window.__options());
      if (options.join('|') !== ['Featured', 'Price: Low to High', unitText, 'Price: High to Low', 'Avg. Customer Review',
        'Newest Arrivals', 'Best Sellers', scoreText].join('|')) throw new Error(`menu options: ${options}`);
      const original = await sortPage.evaluate(() => window.__order());
      await sortPage.click('#a-autoid-0');
      const rows = await sortPage.evaluate(() => window.__rows());
      if (!rows || !rows.includes(unitText) || !rows.includes(scoreText)) throw new Error(`menu rows: ${rows}`);
      await sortPage.click(`.a-popover a:text-is("${unitText}")`);
      await sortPage.waitForFunction(() => window.__final(), { timeout: 10000 });
      const run = await sortPage.evaluate(() => ({
        picks: window.__amazonPicks, open: window.__messages.filter(m => m.type === 'openSortedPanel'),
        menuOpen: !!window.__rows(), order: window.__order(), final: window.__final(),
        select: document.getElementById('s-result-sort-select').value,
        updates: window.__messages.filter(m => m.type === 'updateSortedResults').length,
        types: [...new Set(window.__messages.map(m => m.type))],
      }));
      if (run.picks.length || run.open.length !== 1 || run.open[0].mode !== 'unitPrice' || run.open[0].sourceUrl.indexOf('/s?k=organic+oats') < 0
        || run.menuOpen || run.select !== 'relevanceblender' || JSON.stringify(run.order) !== JSON.stringify(original)) {
        throw new Error(`menu pick: ${JSON.stringify({ ...run, final: undefined })}`);
      }
      const items = run.final.items;
      const by = Object.fromEntries(items.map(r => [r.asin, r]));
      const near = (a, b) => a != null && Math.abs(a - b) < 0.001;
      if (items.length !== 8 || by.B0SORT0003.title !== 'Organic rolled oats, 32 oz' || by.B0SORT0003.score !== 98
        || !near(by.B0SORT0003.unitPrice, 0.18) || by.B0SORT0003.unitSource !== 'amazon' || by.B0SORT0003.ratingValue !== 4.7
        || by.B0SORT0003.reviewCount !== 12345 || !/1K\+ bought/.test(by.B0SORT0003.bought) || by.B0SORT0003.listingPrice !== 6.29
        || !near(by.B0SORT0008.unitPrice, 7.99 / 88) || !near(by.B0SORT0006.unitPrice, 5.49 / 32) || by.B0SORT0004.unitPrice !== null
        || by.B0SORT0006.title !== 'Steel cut oats, 2 lb' || items.some(r => /^\d+$/.test(r.title))
        // Current and grocery card markup (no `h2 a`, no image link class): found, titled, linked.
        || by.B0SORT0002.title !== 'Oats, never opened, 18 oz' || !/\/dp\/B0SORT0002\//.test(by.B0SORT0002.url) || by.B0SORT0002.reviewCount !== 2310
        || by.B0SORT0005.title !== 'Oat bar, never opened' || !/\/dp\/B0SORT0005/.test(by.B0SORT0005.url)
        || by.B0SORT0007.title !== 'Oat milk, never opened' || !/\/dp\/B0SORT0007$/.test(by.B0SORT0007.url)
        // Why it scored: from the saved product reading; a bare saved score has no reasons; no raw card text.
        || !(by.B0SORT0003.why && by.B0SORT0003.why.plus.some(r => /organic/i.test(r.why) && r.c > 0))
        || by.B0SORT0006.why !== null || items.some(r => 'details' in r)
        || !/3 listings have no score/.test(run.final.status)) {
        throw new Error(`list sent: ${JSON.stringify({ items, status: run.final.status })}`);
      }
      // productsLookup is the badge pass asking the worker (it answers from the shared database only when that is
      // on); logAction is a line for "Report a problem"'s recent actions.
      if (run.types.some(t => !['openSortedPanel', 'updateSortedResults', 'productsLookup', 'logAction', 'followSortedSearch'].includes(t))) throw new Error(`messages: ${run.types}`);
      sentResults = items;

      // The score option, from the keyboard (a change on the <select> itself).
      await sortPage.evaluate(v => {
        const select = document.getElementById('s-result-sort-select');
        select.value = v;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }, 'ingredient-check-score');
      await sortPage.waitForFunction(() => window.__messages.filter(m => m.type === 'openSortedPanel').length === 2, { timeout: 5000 });
      const keyboard = await sortPage.evaluate(() => ({ mode: window.__messages.filter(m => m.type === 'openSortedPanel')[1].mode,
        select: document.getElementById('s-result-sort-select').value }));
      if (keyboard.mode !== 'health' || keyboard.select !== 'relevanceblender') throw new Error(`keyboard pick: ${JSON.stringify(keyboard)}`);

      // Price per ounce off: its option leaves the menu, including a list Amazon already built.
      await sortPage.click('#a-autoid-0');
      await sortPage.evaluate(() => window.__set('unitPrice', false));
      await sortPage.waitForFunction(t => !window.__options().includes(t) && !(window.__rows() || []).includes(t), unitText, { timeout: 5000 });
      const after = await sortPage.evaluate(() => ({ options: window.__options(), rows: window.__rows() }));
      if (!after.options.includes(scoreText) || !(after.rows || []).includes(scoreText)) throw new Error(`unit off: ${JSON.stringify(after)}`);
      // Amazon's own options still work as before.
      await sortPage.click('.a-popover a:text-is("Price: High to Low")');
      const picks = await sortPage.evaluate(() => window.__amazonPicks);
      if (picks.join() !== 'price-desc-rank') throw new Error(`Amazon's own option: ${picks}`);
      // The unit follows the page. Back on, the entry is per ounce (most cards are priced in ounces); when the
      // cards come to show a price per gallon, the entry says so, and the list goes to the panel with that
      // default unit and every unit price each card can supply.
      await sortPage.evaluate(() => window.__set('unitPrice', true));
      await sortPage.waitForFunction(t => window.__options().includes(t), unitText, { timeout: 5000 });
      await sortPage.evaluate(() => {
        for (const card of document.querySelectorAll('.s-result-item[data-asin]')) {
          const note = document.createElement('span');
          note.textContent = ' ($3.99/Gallon) ';
          card.append(note);
        }
      });
      const gallonText = 'Price per gallon: Low to High';
      await sortPage.waitForFunction(t => window.__options().includes(t), gallonText, { timeout: 5000 });
      const renamed = await sortPage.evaluate(() => window.__options());
      if (renamed.includes(unitText) || renamed.filter(o => /^Price per /.test(o)).length !== 1) throw new Error(`one unit entry, renamed: ${renamed}`);
      await sortPage.evaluate(() => { window.__messages.length = 0; });
      await sortPage.evaluate(v => {
        const select = document.getElementById('s-result-sort-select');
        select.value = v;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }, 'ingredient-check-price-per-ounce');
      await sortPage.waitForFunction(() => window.__final(), { timeout: 10000 });
      const gallon = await sortPage.evaluate(() => window.__final());
      // Seven of the eight cards now show a price per gallon; the eighth already showed Amazon's own price per ounce
      // and keeps it. The majority sets the default, and every card keeps the price it can supply in each unit.
      const byAsin = Object.fromEntries(gallon.items.map(r => [r.asin, r]));
      const others = gallon.items.filter(r => r.asin !== 'B0SORT0003');
      if (gallon.unit !== 'gal' || others.length !== 7 || !others.every(r => r.unitId === 'gal' && r.unitKind === 'fluid' && r.unitPrices.fluid > 0)
        || byAsin.B0SORT0003.unitId !== 'oz' || !(byAsin.B0SORT0003.unitPrices.weight > 0) || byAsin.B0SORT0003.unitSources.weight !== 'amazon') {
        throw new Error(`gallon list: ${JSON.stringify({ unit: gallon.unit, odd: gallon.items.map(r => [r.asin, r.unitId, r.unitKind]) })}`);
      }
      // Force the sort itself to read a fresh product. A cached badge would mask lost
      // warning evidence between readProductPage and the sorted-results message.
      await sortPage.route('**/dp/*', route => route.fulfill({ contentType: 'text/html', body:
        '<h1 id="productTitle">Oat cereal</h1><div id="nic-ingredients-content">Rolled oats, milk, salt</div>' }));
      await sortPage.evaluate(() => {
        window.__set('badges', false);
        window.__set('allergens', ['milk']);
        window.__set('autoScoreSearch', true);
        window.__messages.length = 0;
      });
      await sortPage.waitForFunction(() => AIR.page.state.prefs.allergens.includes('milk'));
      await sortPage.click('#a-autoid-0');
      await sortPage.click(`.a-popover a:text-is("${scoreText}")`);
      await sortPage.waitForFunction(() => window.__final(), null, { timeout: 15000 });
      const fresh = await sortPage.evaluate(() => window.__final().items.find(p => p.asin === 'B0SORT0002'));
      if (!fresh?.evidence?.readable || !fresh.evidence.flags.some(f => /milk/i.test(f.label))
          || !fresh.evidence.warningProfile.includes('milk') || !fresh.evidence.capturedAt) {
        throw new Error('Fresh Amazon sort lost warning evidence: ' + JSON.stringify(fresh));
      }
      console.log('  ok  fresh Amazon scores keep the warning profile and label evidence');
      console.log(`  ok  sort menu → 2 options in Amazon's list; a pick opens the panel (Amazon's page untouched), sends ${items.length} listings with price per ounce; keyboard works; off removes it; the unit entry renames itself to the unit most listings show and sends that default`);
    });

    // The list page: side panel and tab, ranked by the priority bar, unsafe input dropped.
    const listStub = ({ items, view }) => {
      window.__calls = [];
      const sessionData = { sortedResults: { runId: 'r1', mode: 'health', unitEnabled: true, loading: false, status: 'Collected 9 products.',
        items, sourceUrl: 'https://www.amazon.com/s?k=organic+oats', sourceTabId: 3, sourceWindowId: 1 } };
      window.chrome = {
        runtime: { lastError: null, getURL: p => `chrome-extension://ext/${p}`, sendMessage: () => {} },
        i18n: { getMessage: () => '' },
        windows: { getCurrent: cb => cb({ id: 1 }), update: () => Promise.resolve() },
        tabs: {
          create: o => { window.__calls.push(['tabs.create', o.url]); return Promise.resolve({}); },
          get: id => Promise.resolve({ id, windowId: 1, url: 'https://www.amazon.com/dp/B0SORT0003' }),
          update: (id, o) => { window.__calls.push(['tabs.update', id, o.url || '', o.active]); return Promise.resolve({}); },
          sendMessage: (id, m) => { window.__calls.push(['tabs.sendMessage', id, m.type]); },
        },
        sidePanel: { open: o => { window.__calls.push(['sidePanel.open', o.windowId]); return Promise.resolve(); } },
        storage: { onChanged: { addListener() {} }, local: { get: () => Promise.resolve({}) }, session: {
          get: () => Promise.resolve(JSON.parse(JSON.stringify(sessionData))),
          set: v => { window.__calls.push(['session.set', Object.keys(v).join()]); return Promise.resolve(); },
        } },
      };
      void view;
    };
    const items = sentResults.map(r => ({ ...r, url: `https://www.amazon.com/dp/${r.asin}` }))
      .concat([{ asin: 'B0SORT0099', url: 'javascript:alert(1)', title: 'Unsafe link', score: 99, image: 'https://evil.example/x.png' }]);
    const listPage = await browser.newPage();
    try {
      await listPage.addInitScript(listStub, { items, view: 'tab' });
      await listPage.goto(`${base}/src/options/sorted.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await listPage.waitForFunction(() => document.querySelectorAll('.product').length > 0, { timeout: 8000 });
      const read = () => listPage.evaluate(() => ({
        asins: [...document.querySelectorAll('.product h2 a')].map(a => a.href.slice(-10)),
        chips: [...document.querySelectorAll('.score-chip')].map(c => c.textContent),
        units: [...document.querySelectorAll('.fact.unit')].map(c => c.textContent),
        title: document.querySelector('h1').textContent,
        unsafe: [...document.querySelectorAll('a')].filter(a => /^javascript:/i.test(a.getAttribute('href') || '')).length,
        evilImg: [...document.querySelectorAll('img')].filter(i => /evil/.test(i.src)).length,
        buttons: [...document.querySelectorAll('.header-actions button:not([hidden])')].map(b => b.textContent),
      }));
      // Why it scored: the dropdown under each listing and the pop-up on the score.
      const whyView = await listPage.evaluate(() => {
        const card = [...document.querySelectorAll('.product')].find(a => /B0SORT0003/.test(a.querySelector('h2 a')?.href || ''));
        const summary = card.querySelector('.why-details > summary').textContent;
        const rows = [...card.querySelectorAll('.why-details li')].map(li => li.textContent);
        const bare = [...document.querySelectorAll('.product')].find(a => /B0SORT0006/.test(a.querySelector('h2 a')?.href || ''));
        return { summary, rows, bare: bare.querySelector('.why-details .why-none')?.textContent || '', listingDetails: /Listing details/.test(document.body.textContent) };
      });
      // Tall enough that the listing and its pop-up both fit: any scroll closes the pop-up, by design.
      const shape = listPage.viewportSize();
      await listPage.setViewportSize({ width: shape ? shape.width : 1280, height: 2400 });
      await listPage.hover('.product:has(a[href$="B0SORT0003"]) .score-chip');
      const popText = await listPage.evaluate(() => document.querySelector('.why-pop')?.textContent || '');
      // Moving onto the pop-up keeps it open, so its reasons can be read (WCAG 1.4.13); leaving closes it.
      // mouse.move rather than hover(): hover() scrolls first, and a scroll closes the pop-up by design.
      const popBox = await listPage.locator('.why-pop').boundingBox();
      if (popBox) await listPage.mouse.move(popBox.x + popBox.width / 2, popBox.y + Math.min(20, popBox.height / 2), { steps: 4 });
      await listPage.waitForTimeout(300);
      const popStays = await listPage.evaluate(() => !!document.querySelector('.why-pop'));
      await listPage.mouse.move(0, 0);
      await listPage.waitForTimeout(300);
      const popGone = await listPage.evaluate(() => !document.querySelector('.why-pop'));
      if (shape) await listPage.setViewportSize(shape);
      if (whyView.summary !== 'Why it scored 98' || !whyView.rows.some(r => /^\+\d+.*organic/i.test(r)) || !/not kept/.test(whyView.bare)
        || whyView.listingDetails || !/Why it scored 98/.test(popText) || !/organic/i.test(popText) || !popStays || !popGone) {
        throw new Error(`why it scored: ${JSON.stringify({ ...whyView, popText, popStays, popGone })}`);
      }
      const health = await read();
      if (health.chips.join() !== '99,98,95,72,40,40,–,–,–' || health.unsafe || health.evilImg || health.title !== 'Healthiest first'
        || health.buttons.join('|') !== 'Back to Amazon search|Open side panel|Settings') {
        throw new Error(`list (health): ${JSON.stringify(health)}`);
      }
      await listPage.click('.chip[data-preset="unitPrice"]');
      const unit = await read();
      if (unit.asins.slice(0, 5).join() !== 'B0SORT0008,B0SORT0006,B0SORT0003,B0SORT0002,B0SORT0001'
        || unit.title !== 'Lowest price per ounce first' || unit.units[0] !== '$0.091/oz') throw new Error(`list (price per ounce): ${JSON.stringify(unit)}`);
      // "Price per" above the list: the unit most listings use is the default, and any other can be picked. Pounds
      // is the same order in other units; count lists the listings that can be priced per item first and says
      // so for the rest; Automatic puts it back.
      const pick = async value => { await listPage.selectOption('#unit-select', value); await listPage.waitForTimeout(200); return read(); };
      const picker = await listPage.evaluate(() => ({ shown: !document.querySelector('.unit-picker').hidden, auto: document.querySelector('#unit-select option[value="auto"]').textContent,
        groups: [...document.querySelectorAll('#unit-select optgroup')].map(g => g.label), named: !!document.querySelector('label[for="unit-select"]') }));
      if (!picker.shown || !picker.named || !/^Automatic: ounce/.test(picker.auto) || picker.groups.length !== 3) throw new Error(`unit picker: ${JSON.stringify(picker)}`);
      const pounds = await pick('lb');
      if (pounds.asins.slice(0, 5).join() !== unit.asins.slice(0, 5).join() || pounds.title !== 'Lowest price per pound first' || pounds.units[0] !== '$1.45/lb') {
        throw new Error(`list (per pound): ${JSON.stringify(pounds)}`);
      }
      const perCount = await pick('ct');
      const priced = perCount.units.filter(u => /\/ct$/.test(u)).length;
      if (perCount.title !== 'Lowest price per count first' || priced < 2 || perCount.units.slice(0, priced).some(u => !/\/ct$/.test(u))
        || perCount.units.slice(priced).some(u => u !== 'No price per count')) throw new Error(`list (per count): ${JSON.stringify(perCount)}`);
      const gallons = await pick('gal');
      if (gallons.units.some(u => u !== 'No price per gallon')) throw new Error(`list (per gallon, no volume listings): ${JSON.stringify(gallons)}`);
      const back = await pick('auto');
      if (back.title !== 'Lowest price per ounce first' || back.units[0] !== '$0.091/oz') throw new Error(`list (automatic): ${JSON.stringify(back)}`);
      // A slider: health back up to 10 with price per ounce still at 10 is a mix, not a preset.
      await listPage.evaluate(() => {
        const input = document.querySelector('.slider[data-factor="health"] input');
        input.value = '10';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      const mixed = await read();
      if (mixed.title !== 'Ranked by your priorities' || !(await listPage.$('.fact.match'))) throw new Error(`list (mixed): ${JSON.stringify(mixed)}`);
      await listPage.click('text=Open side panel');
      await listPage.waitForFunction(() => window.__calls.some(c => c[0] === 'session.set'), { timeout: 3000 });
      const tabCalls = await listPage.evaluate(() => window.__calls);
      if (!tabCalls.some(c => c[0] === 'sidePanel.open' && c[1] === 1)) throw new Error(`open side panel: ${JSON.stringify(tabCalls)}`);
      // The list with listings in it, in both colour schemes: every control named, text readable.
      await listPage.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
      const listProblems = await listPage.evaluate(accessibilityProblems);
      for (const colorScheme of ['light', 'dark']) {
        await listPage.emulateMedia({ colorScheme });
        listProblems.push(...(await listPage.evaluate(contrastProblems)).map(p => `${colorScheme}: ${p}`));
      }
      if (listProblems.length) throw new Error(`sorted list:\n  ${listProblems.join('\n  ')}`);
    } finally {
      await listPage.close();
    }
    const panelPage = await browser.newPage();
    try {
      await panelPage.addInitScript(listStub, { items, view: 'panel' });
      await panelPage.goto(`${base}/src/options/sidepanel.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await panelPage.waitForFunction(() => document.querySelectorAll('.product').length > 0, { timeout: 8000 });
      await panelPage.setViewportSize({ width: 350, height: 800 });
      if (await panelPage.locator('#depth-count').isVisible() || await panelPage.locator('.product').first().evaluate(el => el.getBoundingClientRect().top >= innerHeight)) throw new Error('Side panel buries results below the controls');
      await panelPage.locator('.depth-options summary').click();
      await panelPage.locator('#depth-count').waitFor();
      const buttons = await panelPage.evaluate(() => [...document.querySelectorAll('.header-actions button:not([hidden])')].map(b => b.textContent));
      if (buttons.join('|') !== 'Back to Amazon search|Open in new tab|Settings') throw new Error(`panel buttons: ${buttons}`);
      await panelPage.click('text=Open in new tab');
      await panelPage.click('text=Back to Amazon search');
      await panelPage.waitForFunction(() => window.__calls.some(c => c[0] === 'tabs.update'), { timeout: 3000 });
      const calls = await panelPage.evaluate(() => window.__calls);
      if (!calls.some(c => c[0] === 'tabs.create' && /src\/options\/sorted\.html$/.test(c[1]))
        || !calls.some(c => c[0] === 'tabs.update' && c[1] === 3 && c[2] === 'https://www.amazon.com/s?k=organic+oats' && c[3] === true)) {
        throw new Error(`panel calls: ${JSON.stringify(calls)}`);
      }
      console.log('  ok  sorted list → priority bar re-ranks (health, price per ounce, a mix); "Why it scored" dropdown and hover pop-up; Open in new tab beside Back to Amazon search; unsafe link and image dropped; named and readable in light and dark');
    } finally {
      await panelPage.close();
    }

    // Settings: the same two switches, their explanation, and the stores named from the manifest.
    const settingsPage = await browser.newPage();
    try {
      await settingsPage.addInitScript(({ hosts }) => {
        // Every control is checked below, so the page starts at the level that shows them all
        // (src/options/options.html hides settings above the reader's level).
        const data = { settingsLevel: 'expert', ...JSON.parse(sessionStorage.getItem('settings-fixture') || '{}') };
        window.__stored = data;
        window.chrome = {
          permissions: { contains: (p, cb) => cb(false), request: (p, cb) => cb(false), remove: (p, cb) => cb(true) },
          runtime: { lastError: null, getManifest: () => ({ version: '0', host_permissions: hosts }),
            sendMessage: (m, cb) => { if (typeof cb === 'function') cb(undefined); } },
          i18n: { getMessage: () => '' },
          storage: {
            onChanged: { addListener() {} },
            local: {
              get(keys, cb) {
                const result = keys == null ? { ...data }
                  : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map(k => [k, data[k]]));
                if (typeof cb === 'function') cb(result);
                return Promise.resolve(result);
              },
              set(values, cb) { Object.assign(data, values); sessionStorage.setItem('settings-fixture', JSON.stringify(data)); if (typeof cb === 'function') cb(); return Promise.resolve(); },
            },
          },
        };
      }, { hosts: manifest.host_permissions });
      await settingsPage.goto(`${base}/src/options/options.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await settingsPage.waitForFunction(() => /amazon\.co\.jp/.test(document.getElementById('amazonStores').textContent),
        { timeout: 8000 });
      const before = await settingsPage.evaluate(() => ({
        stores: document.getElementById('amazonStores').textContent.split(', ').length,
        auto: document.getElementById('autoScoreSearch').checked,
        hover: document.getElementById('hoverScore').checked,
      }));
      // Auto-rating is recommended by default; the reader can save an explicit opt-out.
      if (before.stores !== manifest.host_permissions.length || !before.auto || before.hover) {
        throw new Error(`settings search scoring: ${JSON.stringify(before)}`);
      }
      await settingsPage.click('#autoScoreSearch');
      await settingsPage.waitForFunction(() => window.__stored.autoScoreSearch === false, { timeout: 5000 });
      console.log(`  ok  settings → auto-rate and hover switches, ${before.stores} stores from the manifest, auto-rate on by default, saves off`);

      // Store wishlist: the list comes from the registry, and the draft link only exists once valid.
      const idle = await settingsPage.evaluate(() => ({
        rows: [...document.querySelectorAll('#storeList li')].map(li => li.querySelector('strong').textContent
          + ':' + li.querySelector('.store-badge').className.replace('store-badge ', '')),
        href: document.getElementById('reqSend').getAttribute('href'),
        disabled: document.getElementById('reqSend').getAttribute('aria-disabled'),
      }));
      if (idle.rows.join() !== require('../src/stores/registry.js').STORES.map(s => `${s.name}:${s.status}`).join()
        || idle.href !== '#' || idle.disabled !== 'true') throw new Error(`stores idle: ${JSON.stringify(idle)}`);
      await settingsPage.click('#sec-stores details.more > summary');   // the request form is folded until asked for
      await settingsPage.fill('#reqName', 'Marks & Spencer');
      await settingsPage.fill('#reqUrl', 'https://www.marksandspencer.com/food/p/12345?utm_source=x');
      const ready = await settingsPage.evaluate(() => ({
        href: document.getElementById('reqSend').getAttribute('href'),
        disabled: document.getElementById('reqSend').getAttribute('aria-disabled'),
        preview: document.getElementById('reqPreview').textContent,
        notes: document.getElementById('reqNotes').textContent,
      }));
      if (!ready.href.startsWith('mailto:jackson29382938@gmail.com?subject=Store%20request%3A%20Marks%20%26%20Spencer&body=')
        || ready.disabled !== 'false' || /12345|utm/.test(ready.href + ready.preview)
        || !/Website: https:\/\/www\.marksandspencer\.com\n/.test(ready.preview) || !/removed/.test(ready.notes)) {
        throw new Error(`stores ready: ${JSON.stringify(ready)}`);
      }
      await settingsPage.fill('#reqUrl', 'javascript:alert(1)');
      const bad = await settingsPage.evaluate(() => ({
        href: document.getElementById('reqSend').getAttribute('href'),
        error: document.getElementById('reqUrlError').textContent,
      }));
      if (bad.href !== '#' || !bad.error) throw new Error(`stores invalid: ${JSON.stringify(bad)}`);
      await settingsPage.fill('#reqName', 'Amazon');
      await settingsPage.fill('#reqUrl', '');
      const dup = await settingsPage.evaluate(() => document.getElementById('reqNameError').textContent);
      if (!/already works/.test(dup)) throw new Error(`stores duplicate: ${dup}`);
      console.log('  ok  settings → store list from the registry; request draft previewed, trimmed to the site, refused when invalid');

      // Sort settings: defaults, bounded count, saved on change.
      const sortDefaults = await settingsPage.evaluate(() => ({
        missing: document.querySelector('input[name="sortMissing"]:checked')?.value,
        more: document.getElementById('sortLoadMore').checked,
        countDisabled: document.getElementById('sortCount').disabled,
        count: document.getElementById('sortCount').value,
      }));
      if (sortDefaults.missing !== 'rate-first' || sortDefaults.more || !sortDefaults.countDisabled || sortDefaults.count !== '100') {
        throw new Error(`sort defaults: ${JSON.stringify(sortDefaults)}`);
      }
      await settingsPage.click('#sortLoadMore');
      await settingsPage.fill('#sortCount', '9999');
      await settingsPage.dispatchEvent('#sortCount', 'change');
      await settingsPage.click('input[name="sortMissing"][value="end"]');
      await settingsPage.waitForFunction(() => window.__stored.sortLoadMore === true && window.__stored.sortCount === 500
        && window.__stored.sortMissing === 'end', { timeout: 5000 });
      console.log('  ok  settings → sort: rate first / off / 100 by default; saves load more, count clamped to 500, missing → end');

      // Price per ounce and speed: on / "clear weight" / Balanced by default, each saved on change.
      const more = await settingsPage.evaluate(() => ({
        unit: document.getElementById('unitPrice').checked,
        missing: document.querySelector('input[name="unitMissing"]:checked')?.value,
        speed: document.querySelector('input[name="speedMode"]:checked')?.value,
        nav: !!document.querySelector('nav a[href="#sec-speed"], a[href="#sec-speed"]'),
      }));
      if (!more.unit || more.missing !== 'calculate-clear' || more.speed !== 'balanced' || !more.nav) {
        throw new Error(`unit/speed defaults: ${JSON.stringify(more)}`);
      }
      await settingsPage.click('input[name="unitMissing"][value="displayed-only"]');
      await settingsPage.click('input[name="speedMode"][value="freshest"]');
      await settingsPage.click('#unitPrice');
      await settingsPage.waitForFunction(() => window.__stored.unitMissing === 'displayed-only' && window.__stored.speedMode === 'freshest'
        && window.__stored.unitPrice === false, { timeout: 5000 });
      const disabled = await settingsPage.evaluate(() => [...document.querySelectorAll('input[name="unitMissing"]')].every(r => r.disabled));
      if (!disabled) throw new Error('unit price off should disable its choices');
      console.log('  ok  settings → price per ounce on, "clear weight", speed Balanced by default; each saves; off disables its choices');
      const recall = await settingsPage.evaluate(() => ({
        first: document.getElementById('cacheFirst').checked, memory: document.getElementById('cacheMemory').checked,
        refresh: document.getElementById('cacheBackgroundRefresh').checked, days: document.getElementById('cacheGraceDays').value,
      }));
      if (!recall.first || !recall.memory || !recall.refresh || recall.days !== '7') throw new Error('Recall defaults incorrect');
      for (const key of ['cacheFirst', 'cacheMemory', 'cacheBackgroundRefresh']) await settingsPage.click('#' + key);
      await settingsPage.selectOption('#cacheGraceDays', '30');
      await settingsPage.waitForFunction(() => window.__stored.cacheFirst === false && window.__stored.cacheMemory === false
        && window.__stored.cacheBackgroundRefresh === false && window.__stored.cacheGraceDays === 30);
      await settingsPage.reload();
      const savedRecall = await settingsPage.evaluate(() => ({ first: document.getElementById('cacheFirst').checked,
        memory: document.getElementById('cacheMemory').checked, refresh: document.getElementById('cacheBackgroundRefresh').checked,
        days: document.getElementById('cacheGraceDays').value }));
      if (savedRecall.first || savedRecall.memory || savedRecall.refresh || savedRecall.days !== '30') throw new Error('Recall controls lost on reload');
      console.log('  ok  settings → instant recall defaults, independent switches, grace and persistence after reload');
      // Certification lookups default on; product exchange remains closed independently.
      const sharing = () => settingsPage.evaluate(() => ({
        on: document.getElementById('sharedProducts').checked,
        disabled: document.getElementById('sharedProducts').disabled,
      }));
      const first = await sharing();
      if (first.on || !first.disabled) throw new Error(`shared readings should start off and disabled: ${JSON.stringify(first)}`);
      await settingsPage.click('#sharedCache');
      await settingsPage.waitForFunction(() => window.__stored.sharedCache === false, { timeout: 5000 });
      if (!(await sharing()).disabled) throw new Error('shared readings must stay closed pending trust verification');
      await settingsPage.click('#sharedCache');
      await settingsPage.waitForFunction(() => window.__stored.sharedCache === true, { timeout: 5000 });
      if (!(await sharing()).disabled) throw new Error('shared readings must remain closed');
      console.log('  ok  settings → certification database on; shared readings off by default; product exchange remains closed pending trust verification');
      // Goals weighted against each other: a slider per selected goal appears once two are picked, and
      // moving one saves its weight and re-averages the dials towards that goal.
      const pickable = await settingsPage.evaluate(() => [...document.querySelectorAll('.preset-card')]
        .map(b => b.dataset.preset).filter(id => id !== 'balanced').slice(0, 2));
      if (pickable.length < 2) throw new Error(`goal cards: ${JSON.stringify(pickable)}`);
      const mixHidden = () => settingsPage.evaluate(() => document.getElementById('goalMix').hidden);
      await settingsPage.click(`.preset-card[data-preset="${pickable[0]}"]`);
      if (!(await mixHidden())) throw new Error('goal weights should stay hidden with one goal');
      await settingsPage.click(`.preset-card[data-preset="${pickable[1]}"]`);
      await settingsPage.waitForFunction(() => !document.getElementById('goalMix').hidden
        && document.querySelectorAll('#goalMixRows input[type=range]').length === 2, { timeout: 5000 });
      const beforeMix = await settingsPage.evaluate(() => JSON.stringify(window.__stored.weights));
      await settingsPage.evaluate(id => {
        const input = document.getElementById(`goalMix-${id}`);
        input.value = '3';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, pickable[0]);
      await settingsPage.waitForFunction(id => window.__stored.goalImportance && window.__stored.goalImportance[id] === 3, pickable[0], { timeout: 5000 });
      const afterMix = await settingsPage.evaluate(() => ({ weights: JSON.stringify(window.__stored.weights),
        shown: document.querySelector(`#goalMixRows output`).textContent,
        active: document.getElementById('presetActiveName').textContent }));
      if (afterMix.weights === beforeMix || /Custom/.test(afterMix.active)) throw new Error(`goal weights: ${JSON.stringify(afterMix)}`);
      console.log('  ok  settings → a weight per goal once two are picked; moving one saves it and re-averages the dials, and the goals stay selected');
      // Import: a real export is applied; an oversized file is refused without touching the settings.
      const exported = JSON.stringify({ _format: 'ingredient-check-settings', _version: 1, weights: { sugar: 1.7 }, allergens: ['milk'] });
      await settingsPage.setInputFiles('#importFile', { name: 'settings.json', mimeType: 'application/json', buffer: Buffer.from(exported) });
      await settingsPage.waitForFunction(() => window.__stored.weights && window.__stored.weights.sugar === 1.7, { timeout: 5000 });
      await settingsPage.setInputFiles('#importFile', { name: 'huge.json', mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({ _format: 'ingredient-check-settings', weights: { sugar: 0.2 }, pad: 'x'.repeat(2 * 1024 * 1024) })) });
      await settingsPage.waitForFunction(() => document.getElementById('status').classList.contains('error'), { timeout: 5000 });
      const afterHuge = await settingsPage.evaluate(() => ({ sugar: window.__stored.weights.sugar, cleared: document.getElementById('importFile').value === '' }));
      if (afterHuge.sugar !== 1.7 || !afterHuge.cleared) throw new Error(`oversized import: ${JSON.stringify(afterHuge)}`);
      console.log('  ok  settings → import applies an export; an oversized file is refused and the picker cleared');
      await settingsPage.selectOption('#ratingStyle', 'minimal');
      await settingsPage.waitForFunction(() => window.__stored.ratingStyle === 'minimal');
      await settingsPage.uncheck('#personalCareEnabled');
      await settingsPage.waitForFunction(() => window.__stored.personalCareEnabled === false);
      await settingsPage.reload({ waitUntil: 'domcontentloaded' });
      await settingsPage.waitForFunction(() => document.getElementById('ratingStyle').value === 'minimal' && !document.getElementById('personalCareEnabled').checked);
      console.log('  ok  settings → category opt-out and rating style persist after reload');
    } finally {
      await settingsPage.close();
    }
    await personalCareEndToEnd(browser, root);
  } finally {
    await browser.close();
    await new Promise(r => server.close(r));
  }
  if (process.env.HARNESS_CONTENT_ONLY === '1') console.log('  skipped unpacked-extension installation smoke (HARNESS_CONTENT_ONLY=1); content-script browser checks ran');
  else await extensionSmoke(pw, executablePath, pageErrors);
  if (pageErrors.length) {
    throw new Error(`pages logged errors:\n  ${[...new Set(pageErrors)].join('\n  ')}`);
  }
  console.log('\nharness CI passed (no Amazon network, no page errors)');
}

// The real extension, unpacked, in Chromium's new headless mode (Playwright's headless shell cannot
// load extensions): the service worker must start with every importScripts module present, and each
// extension page must open against the real chrome.* APIs without an error. Nothing here goes to
// Amazon or the shared database: no page asks for it without a click.
async function extensionSmoke(pw, executablePath, pageErrors) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ic-smoke-'));
  const context = await pw.chromium.launchPersistentContext(profile, {
    headless: true, ignoreHTTPSErrors: true, ...(executablePath ? { executablePath } : { channel: 'chromium' }),
    args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`, '--headless=new',
      // No proxy: every host is either the local snapshot server or unreachable.
      `--host-resolver-rules=MAP www.amazon.com 127.0.0.1:${AMAZON_PORT}, MAP * ~NOTFOUND`, '--no-proxy-server'],
  });
  amazonSnapshots = createHttpsServer(snapshotCertificate(), serveSnapshot);
  await new Promise(r => amazonSnapshots.listen(AMAZON_PORT, '127.0.0.1', r));
  try {
    const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker', { timeout: 30000 });
    const id = new URL(worker.url()).host;
    const loaded = await worker.evaluate(() => ({
      modules: ['ingestible', 'prefs', 'productCache', 'sortedResults', 'storefronts', 'speed', 'activity', 'ocrText']
        .filter(name => !(self.AIR && self.AIR.db && self.AIR.db[name])),
      handlers: ['allowMessage', 'getSheetIndex', 'handleSharedDbMessage', 'sweepCache', 'lookupBarcode']
        .filter(name => typeof self[name] !== 'function'),
    }));
    if (loaded.modules.length || loaded.handlers.length) throw new Error(`service worker is missing ${[...loaded.modules, ...loaded.handlers].join(', ')}`);
    const pages = ['options.html', 'popup.html', 'welcome.html', 'report.html', 'sorted.html', 'sidepanel.html'];
    for (const name of pages) {
      const page = await context.newPage();
      page.on('pageerror', err => pageErrors.push(`extension ${name}: uncaught ${err.message}`));
      page.on('console', message => {
        const text = message.text();
        if (message.type() === 'error' && !/^Failed to load resource/.test(text)) pageErrors.push(`extension ${name}: ${text}`);
      });
      await page.goto(`chrome-extension://${id}/src/options/${name}`, { waitUntil: 'load', timeout: 20000 });
      await page.waitForTimeout(300);   // let storage callbacks run
      if (name === 'options.html') {
        // A new install shows the Standard level; the layout and accessibility checks below should
        // cover every control, so show them all.
        await page.evaluate(() => chrome.storage.local.set({ settingsLevel: 'expert' }));
        await page.reload({ waitUntil: 'load', timeout: 20000 });
        await page.waitForTimeout(300);
      }
      // Narrow desktop windows and 200% page zoom must keep every named control reachable.
      for (const shape of [{width:400,height:600,zoom:1}, {width:1280,height:800,zoom:2}]) {
        await page.setViewportSize({width:shape.width,height:shape.height});
        await page.evaluate(zoom => { document.body.style.zoom = String(zoom); }, shape.zoom);
        const sizing = await page.evaluate(() => ({width:document.documentElement.clientWidth, content:document.documentElement.scrollWidth}));
        if (sizing.content > sizing.width + 2) pageErrors.push(`extension ${name}: horizontal overflow at ${shape.width}px / ${shape.zoom * 100}% (${sizing.content}px)`);
        const names = await page.evaluate(accessibilityProblems);
        for (const problem of names) pageErrors.push(`extension ${name} zoom ${shape.zoom}: ${problem}`);
      }
      await page.setViewportSize({width:1280,height:800});
      await page.evaluate(() => { document.body.style.zoom = ''; });
      const accessibilitySession = await context.newCDPSession(page);
      const axTree = await accessibilitySession.send('Accessibility.getFullAXTree');
      for (const node of axTree.nodes) {
        if (!node.ignored && /^(button|checkbox|radio|combobox|slider|link)$/.test(node.role?.value || '') && !String(node.name?.value || '').trim()) {
          pageErrors.push(`extension ${name}: browser accessibility tree has unnamed ${node.role.value}`);
        }
      }
      await accessibilitySession.detach();
      const a11y = await page.evaluate(accessibilityProblems);
      for (const problem of a11y) pageErrors.push(`extension ${name}: ${problem}`);
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        for (const problem of await page.evaluate(contrastProblems)) pageErrors.push(`extension ${name} (${colorScheme}): ${problem}`);
      }
      await page.emulateMedia({ colorScheme: 'light' });
      if (['popup.html', 'options.html', 'welcome.html', 'sorted.html'].includes(name)) {
        // The reader's own colours: a forced theme must beat the system's (light here), and an accent at
        // the extremes (pure yellow, black, red) must still leave every text readable.
        for (const look of [{ theme: 'dark', palette: 'cvd', accent: '#ffff00' }, { theme: 'light', palette: 'cvd', accent: '#000000' },
          { theme: 'dark', palette: 'standard', accent: '#ff0000' }]) {
          await page.evaluate(v => new Promise(r => chrome.storage.local.set(v, r)), look);
          await page.waitForTimeout(200);
          const level = await page.evaluate(() => { const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number); return (m[0] + m[1] + m[2]) / 3; });
          if (look.theme === 'dark' ? level > 90 : level < 200) pageErrors.push(`extension ${name}: theme ${look.theme} did not win over the system scheme (background ${level})`);
          for (const problem of await page.evaluate(contrastProblems)) pageErrors.push(`extension ${name} (${look.theme}, accent ${look.accent}): ${problem}`);
        }
        await page.evaluate(() => new Promise(r => chrome.storage.local.remove(['theme', 'palette', 'accent'], r)));
        await page.waitForTimeout(150);
      }
      if (name === 'popup.html' || name === 'options.html') await checkTabs(page, name);
      if (name === 'welcome.html') {
        // Setup opens with how many settings to show; Next moves to the goals and focuses their heading.
        const step = () => page.evaluate(() => ({
          shown: [...document.querySelectorAll('[data-step]')].filter(s => !s.hidden).map(s => s.dataset.step).join(),
          count: document.getElementById('stepCount').textContent,
          level: document.querySelector('input[name="settingsLevel"]:checked')?.value,
        }));
        if ((await step()).shown !== 'level') throw new Error(`setup should open on the level question: ${JSON.stringify(await step())}`);
        await page.click('#next');
        const focused = await page.evaluate(() => document.activeElement && document.activeElement.closest('[data-step]')?.dataset.step
          + ':' + document.activeElement.tagName);
        if (focused !== 'goals:H1') throw new Error(`setup: Next should focus the goals heading, focus is on ${focused}`);
        // The whole setup, through the real chrome.storage: a goal, an allergen, a diet and an avoid word
        // are saved when it finishes. The settings it found are put back afterwards.
        const before = await page.evaluate(() => new Promise(r => chrome.storage.local.get(null, r)));
        // Real key presses: 2 picks Simple (fewer steps follow), 3 picks Standard, Enter moves on.
        await page.click('#back');
        await page.keyboard.press('2');
        let now = await step();
        if (now.level !== 'simple' || now.count !== 'Step 1 / 4') throw new Error(`setup: key 2 should pick Simple with 4 steps: ${JSON.stringify(now)}`);
        await page.keyboard.press('3');
        now = await step();
        if (now.level !== 'standard' || now.count !== 'Step 1 / 6') throw new Error(`setup: key 3 should pick Standard with 6 steps: ${JSON.stringify(now)}`);
        await page.keyboard.press('Enter');
        if ((await step()).shown !== 'goals') throw new Error('setup: Enter should move on to the goals');
        await page.click('#goals .chip');
        const goalPicked = await page.evaluate(() => document.querySelector('#goals .chip').getAttribute('aria-pressed'));
        if (!/Selected goals \(1\)/.test(await page.locator('#goalSummary').textContent())) throw new Error('setup goal summary did not update');
        await page.click('#next');
        await page.click('#allergens .chip:has-text("Milk")');
        await page.click('#diets .chip:has-text("Vegan")');
        await page.click('#next');
        await page.fill('#avoidList', 'palm oil, natural flavors');
        const palmHint = page.locator('#avoidHints button').filter({ hasText: /^palm oil$/ });
        if (await palmHint.getAttribute('aria-pressed') !== 'true') throw new Error('typed palm oil did not select its hint');
        await palmHint.click();
        if (await page.locator('#avoidList').inputValue() !== 'natural flavors') throw new Error('selected avoid hint did not remove the independent term');
        await page.fill('#avoidList', 'palm oil, natural flavors');
        await page.click('#next');
        const defaults = await page.evaluate(() => ['autoScoreSearch', 'sharedCache', 'ocrLabels', 'useOpenFoodFacts'].map(id => document.getElementById(id).checked));
        if (defaults.some(value => !value)) throw new Error('setup recommendations should all be checked');
        // Real permission prompts need user interaction. Confirm a saved opt-out here.
        await page.uncheck('#useOpenFoodFacts');
        await page.click('#next');
        if (!(await page.locator('#googleRedirect').textContent()).includes('.chromiumapp.org/')) throw new Error('setup missing installed OAuth redirect URL');
        await page.click('#next');
        await page.waitForFunction(() => !document.getElementById('skip') || document.getElementById('skip').hidden, { timeout: 5000 });
        const saved = await page.evaluate(() => new Promise(r => chrome.storage.local.get(['goals', 'allergens', 'diets', 'avoidList', 'onboarded'], r)));
        saved.settingsLevel = await page.evaluate(() => new Promise(r => chrome.storage.local.get('settingsLevel', o => r(o.settingsLevel))));
        if (saved.settingsLevel !== 'standard') throw new Error(`setup should save the chosen level: ${saved.settingsLevel}`);
        if (goalPicked !== 'true' || !saved.onboarded || !(saved.goals || []).length || !(saved.allergens || []).includes('milk')
          || !(saved.diets || []).includes('vegan') || JSON.stringify(saved.avoidList) !== JSON.stringify(['palm oil', 'natural flavors'])) {
          throw new Error(`setup did not save what was picked: ${JSON.stringify({ goalPicked, saved })}`);
        }
        await page.evaluate(old => new Promise(r => chrome.storage.local.clear(() => chrome.storage.local.set(old, r))), before);
      }
      if (name === 'options.html') {
        const baseline = await page.locator('#w-refinedOil').evaluate(el => el.closest('.cat').querySelector('.baseline').textContent);
        if (baseline !== 'Balanced default: 0.5') throw new Error('category baseline label must use its actual default');
        const goalState = await page.evaluate(() => chrome.storage.local.get(['weights', 'goals', 'goalImportance']));
        await page.evaluate(() => {
          const goals = ['wholeFood', 'generalWellbeing'];
          const goalImportance = { wholeFood: 1.33 };
          return chrome.storage.local.set({ goals, goalImportance, weights: AIR.db.categories.goalWeights(goals, goalImportance) });
        });
        await page.reload();
        await page.locator('#goalMix-wholeFood').waitFor({ state: 'visible' });
        const importance = await page.locator('#goalMix-wholeFood').inputValue();
        if (Number(importance) !== 1.33) throw new Error('fractional goal importance was rounded by the slider');
        await page.evaluate(async saved => {
          await chrome.storage.local.remove(['weights', 'goals', 'goalImportance']);
          await chrome.storage.local.set(saved);
        }, goalState);
        await page.reload();
        await page.waitForFunction(() => !!document.getElementById('w-artificialSweetener'));
        const originalWeights = await page.evaluate(() => chrome.storage.local.get('weights'));
        await page.evaluate(() => chrome.storage.local.set({weights:{...AIR.db.categories.DEFAULT_WEIGHTS, artificialSweetener:0.35}}));
        await page.reload();
        await page.waitForFunction(() => !!document.getElementById('w-artificialSweetener'));
        const precise = await page.evaluate(() => ({value:Number(document.getElementById('w-artificialSweetener').value), label:document.getElementById('w-artificialSweetener').closest('.cat').querySelector('.val').textContent}));
        if (precise.value !== 0.35 || !precise.label.includes('0.35')) throw new Error(`goal weights were rounded by the UI: ${JSON.stringify(precise)}`);
        await page.evaluate(old => old.weights ? chrome.storage.local.set(old) : chrome.storage.local.remove('weights'), originalWeights);
        await page.reload();
        await page.waitForFunction(() => document.getElementById('accountSave').disabled || document.getElementById('oauthClientId')?.value.trim());
        // An unconfigured account offers setup while preventing an unusable sign-in attempt.
        const account = await page.evaluate(() => ({ hidden: document.getElementById('accountBlock')?.hidden,
          id: !!AIR.db.prefs.OAUTH_CLIENT_ID, disabled: document.getElementById('accountSave')?.disabled,
          setup: document.getElementById('accountSetup')?.open, identity: !!chrome.identity }));
        if (!account.id && (account.hidden || !account.disabled || !account.setup)) {
          throw new Error(`settings: unconfigured Google sign-in is not explained: ${JSON.stringify(account)}`);
        }
        // Configured builds collapse setup; open it before testing a local client override.
        if (!account.setup) await page.locator('#accountSetup > summary').click();
        await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
          configurable: true, value: { writeText: async text => { window.__copiedRedirect = text; } },
        }));
        await page.click('#copyAccountRedirect');
        const copied = await page.evaluate(() => window.__copiedRedirect);
        if (copied !== `https://${id}.chromiumapp.org/`) throw new Error('Google redirect copy used the wrong extension ID');
        // identity is unavailable until its optional permission is granted. Setup remains usable.
        await page.fill('#oauthClientId', 'audit-client.apps.googleusercontent.com');
        await page.click('#saveAccountSetup');
        await page.waitForFunction(() => !document.getElementById('accountSave').disabled);
        const client = await worker.evaluate(() => chrome.storage.local.get('oauthClientId'));
        if (client.oauthClientId !== 'audit-client.apps.googleusercontent.com') throw new Error('Google configuration was not saved');
        await worker.evaluate(() => chrome.storage.local.remove('oauthClientId'));
        console.log(`  ok  Google sign-in setup → public client saved; local redirect https://${id}.chromiumapp.org/`);
        const beforeBackup = await worker.evaluate(() => chrome.storage.local.get(null));
        const avoid = Array.from({ length: 80 }, (_, i) => String(i).padEnd(80, '漢'));
        await worker.evaluate(async avoidList => {
          await chrome.storage.local.set({ avoidList, goals: ['weightLoss'], goalImportance: { weightLoss: 2 },
            speedMode: 'freshest', sortLoadMore: true, sortCount: 500, settingsBackup: true });
          const result = await self.backupToChrome();
          if (!result.ok) throw new Error('real Chrome backup failed');
        }, avoid);
        const backup = await page.evaluate(async () => AIR.db.prefs.readSync(chrome.storage.sync));
        if (!backup.ok || JSON.stringify(backup.values.avoidList) !== JSON.stringify(avoid)
          || backup.values.speedMode !== 'freshest' || backup.values.sortCount !== 500) throw new Error('Chrome backup lost preferences');
        await worker.evaluate(() => chrome.storage.local.set({ settingsBackup: false, avoidList: ['changed'], speedMode: 'balanced', sortCount: 100 }));
        await page.waitForFunction(() => !document.getElementById('restoreChrome').disabled);
        page.once('dialog', d => d.accept());
        await page.click('#restoreChrome');
        await page.waitForFunction(() => document.getElementById('avoidList')?.value.includes('漢'), { timeout: 10000 });
        const restored = await worker.evaluate(() => chrome.storage.local.get(['goals', 'avoidList', 'speedMode', 'sortCount']));
        if (!restored.goals.includes('weightLoss') || restored.avoidList.length !== 80
          || restored.speedMode !== 'freshest' || restored.sortCount !== 500) throw new Error('settings restore did not survive reload');
        await worker.evaluate(async old => { await chrome.storage.local.clear(); await chrome.storage.local.set(old); }, beforeBackup);
        console.log('  ok  Chrome profile backup → Unicode list fits real quota; sort, speed and goals survive restore/reload');

      }
      await page.close();
    }
    console.log(`  ok  extension → service worker started with every module; ${pages.length} pages open without errors, unnamed controls or low contrast (light and dark); goal tabs work by keyboard; setup saves what was picked`);
    await appearanceEndToEnd(context, worker, id, pageErrors);
    await retailerEndToEnd(context, worker, pageErrors);
    await cartEndToEnd(context, worker, pageErrors, root);
    await amazonCartEndToEnd(context, worker, pageErrors, root);
    await cartLabelRecoveryEndToEnd(context, worker, pageErrors);
    await recallEndToEnd(context, worker, pageErrors, root);
    await historyScanEndToEnd(context, worker, pageErrors, id);
    await ordersEndToEnd(context, worker, pageErrors);
    await shoppingEndToEnd(context, worker, pageErrors);
    await bottomFiveEndToEnd(context, worker, pageErrors, root);
    await bottomFiveEndToEnd(context, worker, pageErrors, root, ['kroger', 'frys', 'ralphs', 'kingsoopers', 'smiths', 'fredmeyer']);
    await amazonEndToEnd(context, worker, pageErrors);
    await nonfoodSortEndToEnd(context, worker, pageErrors);
    await sameDayGroceryEndToEnd(context, worker, pageErrors);
    await sameDayLayoutsEndToEnd(context, worker, pageErrors);
  } finally {
    await context.close();
    fs.rmSync(profile, { recursive: true, force: true });
    if (amazonSnapshots) await new Promise(r => amazonSnapshots.close(r));
  }
}

// The goal-category tabs, by keyboard: one tab stop, and ArrowRight / End move focus and selection.
async function checkTabs(page, name) {
  const picker = page.locator('#goalPicker');
  if (await picker.count() && !(await picker.evaluate(el => el.open))) await picker.locator('summary').click();
  const state = () => page.evaluate(() => {
    const tabs = [...document.querySelectorAll('#presetCats [role="tab"]')];
    return { n: tabs.length, stops: tabs.filter(t => t.tabIndex === 0).length,
      selected: tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'),
      focused: tabs.indexOf(document.activeElement),
      controls: tabs.every(t => t.getAttribute('aria-controls') === 'presets'),
      labelled: document.getElementById('presets').getAttribute('aria-labelledby') };
  });
  await page.waitForFunction(() => document.querySelectorAll('#presetCats [role="tab"]').length > 1, { timeout: 5000 });
  const before = await state();
  if (before.stops !== 1 || !before.controls || !before.labelled) throw new Error(`${name} tabs: ${JSON.stringify(before)}`);
  await page.focus('#presetCats [role="tab"][tabindex="0"]');
  await page.keyboard.press('ArrowRight');
  const moved = await state();
  const expect = (before.selected + 1) % before.n;
  if (moved.selected !== expect || moved.focused !== expect || moved.stops !== 1) throw new Error(`${name} ArrowRight: ${JSON.stringify(moved)}`);
  await page.keyboard.press('End');
  const end = await state();
  if (end.selected !== end.n - 1 || end.focused !== end.n - 1) throw new Error(`${name} End: ${JSON.stringify(end)}`);
}

// Runs in the page. Visible text below WCAG AA contrast against the nearest opaque background behind
// it: 4.5:1, or 3:1 for large text. Disabled and paused controls are exempt, as WCAG allows.
function contrastProblems(scope = 'body') {
  const parse = c => {
    const m = String(c).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] };
  };
  const lum = ({ r, g, b }) => [r, g, b].map(v => v / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = el => {
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) return c; }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const out = new Set();
  for (const el of document.querySelectorAll(`${scope} *`)) {
    if (!(el.offsetWidth || el.offsetHeight)) continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.6) continue;
    if (el.closest(':disabled, .disabled, [aria-disabled="true"], .paused')) continue;
    const [hi, lo] = [lum(parse(cs.color)), lum(behind(el))].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    const size = parseFloat(cs.fontSize);
    const need = size >= 24 || (Number(cs.fontWeight) >= 700 && size >= 18.66) ? 3 : 4.5;
    if (ratio < need) out.add(`contrast ${ratio.toFixed(2)}:1 for "${el.textContent.trim().slice(0, 40)}" (${cs.color})`);
  }
  return [...out];
}

// Runs in the page. What a screen reader cannot name, or a document cannot be navigated by: a visible
// form control with no label (a placeholder is not one), a visible button or link with no name, an
// image with no alt, a document with no lang, and ids used twice.
function accessibilityProblems() {
  const out = [];
  const visible = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
  const labelOf = el => {
    if ((el.getAttribute('aria-label') || '').trim()) return true;
    const by = el.getAttribute('aria-labelledby');
    if (by && by.split(/\s+/).some(i => (document.getElementById(i)?.textContent || '').trim())) return true;
    if (el.id && (document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent || '').trim()) return true;
    return !!((el.closest('label')?.textContent || '').trim() || el.title);
  };
  for (const el of document.querySelectorAll('input:not([type=hidden]), select, textarea')) {
    if (visible(el) && !labelOf(el)) out.push(`unlabelled ${el.tagName.toLowerCase()}#${el.id || '?'}`);
  }
  for (const el of document.querySelectorAll('button, [role=button], a[href]')) {
    if (visible(el) && !(el.getAttribute('aria-label') || el.textContent || el.title || '').trim()) out.push(`nameless ${el.tagName.toLowerCase()}#${el.id || '?'}`);
  }
  for (const img of document.querySelectorAll('img')) if (!img.hasAttribute('alt')) out.push(`img without alt ${img.getAttribute('src')}`);
  if (!document.documentElement.lang) out.push('no lang on <html>');
  const seen = new Map();
  for (const el of document.querySelectorAll('[id]')) seen.set(el.id, (seen.get(el.id) || 0) + 1);
  for (const [dup, n] of seen) if (n > 1) out.push(`id "${dup}" used ${n} times`);
  return out;
}

// The real content scripts on saved Amazon markup (tests/pages/): Chromium sends www.amazon.com to a
// local server and every other host nowhere (--host-resolver-rules in extensionSmoke), and the
// manifest matches http:// Amazon URLs too. Every /dp/ page is the oats snapshot except the shampoo.
const AMAZON_PORT = PORT + 1;
const SHAMPOO = 'B00SHAMPOO';
// HTTPS, with a certificate made for this run: newer Chromium upgrades http://www.amazon.com to
// https, and a plain-HTTP server then fails with ERR_SSL_PROTOCOL_ERROR (seen on GitHub's runners).
// The test browser accepts the certificate (ignoreHTTPSErrors); nothing else ever sees it.
function snapshotCertificate() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ic-cert-'));
  const key = path.join(dir, 'key.pem'), cert = path.join(dir, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert,
    '-days', '1', '-subj', '/CN=www.amazon.com'], { stdio: 'ignore' });
  const out = { key: fs.readFileSync(key), cert: fs.readFileSync(cert) };
  fs.rmSync(dir, { recursive: true, force: true });
  return out;
}
let amazonSnapshots = null;
const serveSnapshot = (req, res) => {
  const url = new URL(req.url, 'https://www.amazon.com');
  const file = url.pathname === '/s' ? 'us-s-grocery.html'
    : url.pathname === `/dp/${SHAMPOO}` ? 'us-dp-shampoo.html'
      : /^\/dp\/[A-Z0-9]{10}$/.test(url.pathname) ? 'us-dp-oats.html' : '';
  if (!file) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(path.join(root, 'tests', 'pages', file)));
};

async function amazonEndToEnd(context, worker, pageErrors) {
  const open = async url => {
    const page = await context.newPage();
    page.on('pageerror', err => pageErrors.push(`${url}: uncaught ${err.message}`));
    page.on('console', message => { if (message.text().includes('[AIR]')) pageErrors.push(`${url}: ${message.text()}`); });
    await page.goto(url, { waitUntil: 'load', timeout: 20000 });
    return page;
  };
  const panelState = page => page.waitForFunction(() => {
    const host = document.getElementById('air-score-panel');
    return host && host.dataset.airState && host.dataset.airState !== 'loading' && host.dataset.airState;
  }, { timeout: 30000 }).then(h => h.jsonValue());

  const oats = await open('https://www.amazon.com/dp/B0OATSTEST');
  const oatsState = await panelState(oats);
  if (oatsState !== 'scored') throw new Error(`real content script on the oats page: ${oatsState}`);
  const badge = await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ url: '*://www.amazon.com/dp/B0OATSTEST' });
    return chrome.action.getBadgeText({ tabId: tab.id });
  });
  if (!/^\d+$/.test(badge)) throw new Error(`toolbar badge on the oats page: "${badge}"`);
  await oats.close();

  const shampoo = await open(`https://www.amazon.com/dp/${SHAMPOO}`);
  const shampooState = await panelState(shampoo);
  if (shampooState !== 'scored') throw new Error(`real content script on the shampoo page: ${shampooState}`);
  // A shampoo is a supported category: rated as an index and gray on the toolbar. (Its panel is closed-shadow in the
  // content script's world, so its caption is checked in the personal-care scenario and tests/personal-care-ui.test.js.)
  const shampooBadge = await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ url: '*://www.amazon.com/dp/B00SHAMPOO' });
    return { text: await chrome.action.getBadgeText({ tabId: tab.id }), color: await chrome.action.getBadgeBackgroundColor({ tabId: tab.id }) };
  });
  if (shampooBadge.text !== '70' || shampooBadge.color.slice(0, 3).join() !== '86,89,89') throw new Error(`shampoo toolbar badge: ${JSON.stringify(shampooBadge)}`);
  await shampoo.close();

  // "Rate every search result" is off by default (storefront audit, 2026-09-27), so it is turned on
  // here: the badge queue then requests each tile's product page. The breakdown is switched off so the
  // badges are plain named images, not buttons, and a page observer records any badge that is ever a
  // live region, however briefly.
  await worker.evaluate(() => chrome.storage.local.set({ autoScoreSearch: true, hoverBreakdown: false }));
  const search = await context.newPage();
  search.on('pageerror', err => pageErrors.push(`search: uncaught ${err.message}`));
  search.on('console', message => { if (message.text().includes('[AIR]')) pageErrors.push(`search: ${message.text()}`); });
  await search.addInitScript(() => {
    window.__liveBadges = 0;
    new MutationObserver(records => {
      for (const r of records) if (r.target.classList && r.target.classList.contains('air-badge') && r.target.getAttribute('role') === 'status') window.__liveBadges++;
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['role'] });
  });
  await search.goto('https://www.amazon.com/s?k=rolled+oats', { waitUntil: 'load', timeout: 20000 });
  await search.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const badges = await search.waitForFunction(() => {
    const n = [...document.querySelectorAll('.air-badge')].filter(b => /^\d+$/.test(b.textContent.trim())).length;
    return n >= 2 && n;
  }, { timeout: 45000 }).then(h => h.jsonValue());
  // What a screen reader gets: a numbered badge is a named image (or a button, with the breakdown
  // on), never a bare number, and no badge is a live region announcing itself per tile.
  const named = await search.evaluate(() => [...document.querySelectorAll('.air-badge')].map(b => ({
    text: b.textContent.trim(), role: b.getAttribute('role'), label: b.getAttribute('aria-label') || '',
    hidden: b.getAttribute('aria-hidden'),
  })));
  if (await search.evaluate(() => window.__liveBadges)) throw new Error('a pending badge was a live region (role="status")');
  for (const b of named) {
    if (b.role === 'status') throw new Error(`a badge is a live region: ${JSON.stringify(b)}`);
    if (/^\d+$/.test(b.text) && (b.role !== 'img' || !b.label.includes(b.text))) throw new Error(`badge not named for screen readers: ${JSON.stringify(b)}`);
    if (b.text === '…' && b.hidden !== 'true') throw new Error(`pending badge is announced: ${JSON.stringify(b)}`);
  }
  await numbersOpenTheProduct(context, worker, search);
  await search.close();
  console.log(`  ok  extension on saved Amazon pages → oats scored (toolbar ${badge}), shampoo rated as a gray label index, ${badges} results rated through the badge queue, a click on a number opens the product`);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});

async function retailerEndToEnd(context, worker, pageErrors) {
  await worker.evaluate(() => chrome.storage.local.set({ enabled: true, autoScoreSearch: true, foodOnly: true }));
  const walmartData = fs.readFileSync(path.join(root, 'tests/pages/walmart-product.json'), 'utf8');
  const cases = [
    { url: 'https://www.target.com/p/oats/-/A-79364857', search: 'https://www.target.com/s?searchTerm=oats',
      html: fs.readFileSync(path.join(root, 'tests/pages/target-p-oats.html'), 'utf8'),
      tile: '<div data-test="ListingPageProductListing"><a href="/p/oats/-/A-79364857"><h3>Organic oats</h3></a></div>' },
    { url: 'https://www.walmart.com/ip/oats/10314926', search: 'https://www.walmart.com/search?q=oats',
      html: `<h1>Great Value Whole Grain Oats</h1><script id="__NEXT_DATA__" type="application/json">${walmartData}</script>`,
      tile: '<a href="/ip/oats/10314926"><h3>Whole grain oats</h3></a>' },
    { url: 'https://www.costco.com/p/-/oats/100423971', search: 'https://www.costco.com/s?keyword=oats',
      html: '<h1>Whole grain rolled oats</h1><section><h3>Ingredients</h3><p>whole grain rolled oats</p></section>',
      tile: '<a href="/p/-/oats/100423971"><h3>Whole grain oats</h3></a>' },
  ];
  for (const domain of ['kroger.com', 'frysfood.com', 'ralphs.com', 'kingsoopers.com', 'smithsfoodanddrug.com',
    'fredmeyer.com', 'qfc.com', 'harristeeter.com', 'dillons.com', 'instacart.com', 'safeway.com', 'albertsons.com']) {
    const special = domain === 'instacart.com' ? 'instacart' : ['safeway.com', 'albertsons.com'].includes(domain) ? 'albertsons' : 'kroger';
    const path = special === 'instacart' ? '/store/products/169289-oats' : special === 'albertsons' ? '/shop/pd/product/184710125' : '/p/oats/0003000001020';
    const search = special === 'instacart' ? '/store/s?query=oats' : special === 'albertsons' ? '/shop/search-results.html?q=oats' : '/search?query=oats';
    cases.push({ url: `https://www.${domain}${path}`, search: `https://www.${domain}${search}`,
      html: '<h1>Whole grain rolled oats</h1><section><h3>Ingredients</h3><p>whole grain rolled oats</p></section>',
      tile: `<article data-testid="product-card" style="display:grid;grid-template-columns:1fr"><a href="${path}"><h3>Whole grain oats</h3></a></article>` });
  }
  for (const item of cases) {
    const page = await context.newPage();
    page.on('pageerror', err => pageErrors.push(`retailer ${item.url}: ${err.message}`));
    await page.route('**/*', route => route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><html lang="en"><head><title>Grocery oats</title></head><body>${new URL(route.request().url()).pathname === new URL(item.search).pathname ? item.tile : item.html}</body></html>` }));
    const id = new URL(item.url).pathname.match(/(\d+)(?:-oats)?$/)[1];
    const store = new URL(item.url).hostname.replace(/^www\./, '');
    await worker.evaluate(async ({ store, id }) => chrome.storage.local.remove(`s:${store}:${id}`), { store, id });
    await page.goto(item.search);
    await page.waitForFunction(() => [...document.querySelectorAll('.air-badge')].some(b => b.dataset.airStatus === 'scored'), { timeout: 20000 });
    const placement = await page.evaluate(() => [...document.querySelectorAll('.air-badge')].every(b =>
      !b.closest('button') && b.shadowRoot && (!b.parentElement.matches('[data-testid="product-card"], [data-testid="ProductTile"]') || getComputedStyle(b).position === 'absolute')));
    if (!placement) throw new Error(`retailer badge disrupts card structure: ${store}`);
    await page.goto(item.url);
    await page.waitForFunction(() => document.getElementById('air-score-panel')?.dataset.airState === 'scored', { timeout: 20000 });
    await page.bringToFront();
    const badge = await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      return chrome.action.getBadgeText({ tabId: tab.id });
    });
    if (!/^\d+$/.test(badge)) throw new Error(`retailer toolbar missing score: ${item.url}`);
    const oldScore = Number(badge);
    if (store === 'walmart.com') {
      await page.evaluate(() => document.getElementById('air-score-panel').remove());
      await page.waitForFunction(() => document.getElementById('air-score-panel')?.dataset.airState === 'scored', null, { timeout: 10000 });
    }
    await page.evaluate(() => {
      const ingredients = 'whole grain rolled oats, sugar, red 40, salt';
      const boot = document.getElementById('__NEXT_DATA__');
      if (boot) {
        const data = JSON.parse(boot.textContent);
        data.props.pageProps.initialData.data.idml.ingredients.ingredients.value = ingredients;
        boot.firstChild.data = JSON.stringify(data);
      } else {
        const heading = [...document.querySelectorAll('h3,h4')].find(el => /^Ingredients:?$/i.test(el.textContent.trim()));
        heading.nextElementSibling.firstChild.data = ingredients;
      }
    });
    await worker.evaluate(async ({ store, id, previous }) => {
      const key = `s:${store}:${id}`;
      const until = Date.now() + 10000;
      while (Date.now() < until) {
        const hit = (await chrome.storage.local.get(key))[key];
        if (hit && hit.score !== previous) return;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      throw new Error(`retailer label hydration did not update saved score: ${store}`);
    }, { store, id, previous: oldScore });

    await page.goto(item.search);
    await page.waitForFunction(() => [...document.querySelectorAll('.air-badge')].some(b => /\d/.test(b.textContent)), { timeout: 10000 });
    await page.locator('.air-badge').first().focus();
    await page.waitForSelector('#air-retailer-details', { timeout: 5000 });
    const detailSession = await context.newCDPSession(page);
    await detailSession.send('DOM.enable');
    const { nodes: detailNodes } = await detailSession.send('DOM.getFlattenedDocument', { depth: -1, pierce: true });
    const detailAnchor = detailNodes.find(node => node.nodeName === 'A' && node.attributes?.includes('more'));
    const detailLink = detailAnchor?.attributes?.[detailAnchor.attributes.indexOf('href') + 1];
    await detailSession.detach();
    if (!detailLink || new URL(detailLink).origin !== new URL(item.url).origin) throw new Error('Preview breakdown lost its store product link');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#air-retailer-details', { state: 'detached' });
    await page.close();
  }
  await ratingBesideTheLink(context, worker, pageErrors);
  const corner = await context.newPage();
  corner.on('pageerror', err => pageErrors.push(`Costco corner: ${err.message}`));
  await corner.route('**/*', route => route.fulfill({ status: 200, contentType: 'text/html',
    body: new URL(route.request().url()).pathname === '/s'
      ? '<html><body><article data-testid="ProductTile_100493931" style="display:grid;width:260px;grid-template-columns:1fr"><a href="/p/-/coffee/100493931" aria-label="Whole grain oats"><img alt="Whole grain oats" width="120" height="100"></a><button>View item</button></article><script>window.__cardHeight = document.querySelector("article").getBoundingClientRect().height</script></body></html>'
      : '<html><body><h1>Whole grain oats</h1><p>No published ingredient declaration.</p></body></html>' }));
  await worker.evaluate(() => chrome.storage.local.remove('s:costco.com:100493931'));
  await corner.goto('https://www.costco.com/s?keyword=oats');
  await corner.waitForFunction(() => document.querySelector('.air-badge')?.dataset.airStatus === 'unavailable', { timeout: 20000 });
  const geometry = await corner.evaluate(() => {
    const card = document.querySelector('article'), badge = document.querySelector('.air-badge');
    return { before: window.__cardHeight, after: card.getBoundingClientRect().height,
      position: getComputedStyle(badge).position, imageLink: !!badge.closest('a'), status: badge.textContent };
  });
  if (Math.abs(geometry.before - geometry.after) > 0.5 || geometry.position !== 'absolute' || geometry.imageLink || geometry.status !== 'Label unavailable') {
    throw new Error(`Costco image-only card layout: ${JSON.stringify(geometry)}`);
  }
  await corner.close();
  console.log('  ok  real extension → 15 retailer previews: uncached search scans, safe badge placement, product scores, late labels and cached search (intercepted fixtures, no retailer network)');
  console.log('  ok  Costco image-only badge → unchanged card height, outside image link, missing label marked unavailable');
}

// Real extension pages/storage events, followed by the real content script's closed shadow panel.
async function appearanceEndToEnd(context, worker, extensionId, pageErrors) {
  const keys = ['settingsLevel', 'onboarded', 'badges', 'hoverScore', 'theme', 'palette', 'accent', 'enabled', 'foodOnly'];
  const before = await worker.evaluate(keys => chrome.storage.local.get(keys), keys);
  const popup = await context.newPage();
  const product = await context.newPage();
  popup.on('pageerror', e => pageErrors.push(`popup level integration: ${e.message}`));
  product.on('pageerror', e => pageErrors.push(`panel theme integration: ${e.message}`));
  let session;
  try {
    await worker.evaluate(() => chrome.storage.local.set({ onboarded: true, badges: false, hoverScore: true }));
    for (const [at, level] of ['minimal', 'simple', 'standard', 'advanced', 'expert'].entries()) {
      await worker.evaluate(level => chrome.storage.local.set({ settingsLevel: level }), level);
      await popup.goto(`chrome-extension://${extensionId}/src/options/popup.html`);
      await popup.waitForFunction(at => [...document.querySelectorAll('[data-level]')].every(el =>
        el.classList.contains('lvl-hidden') === (Number(el.dataset.level) > at))
        && document.getElementById('hoverScore').checked && !document.getElementById('badges').checked, at);
      const loaded = await popup.evaluate(() => ({ badges: document.getElementById('badges').checked,
        hover: document.getElementById('hoverScore').checked,
        essential: ['enabled', 'autoScoreSearch', 'openSettings', 'openReport'].every(id => document.getElementById(id).offsetHeight > 0) }));
      if (loaded.badges || !loaded.hover || !loaded.essential) {
        throw new Error(`popup level ${level}: ${JSON.stringify(loaded)}`);
      }
    }
    // Keep an actual checkbox write's callback pending while another page changes the level.
    await popup.evaluate(() => {
      window.__originalSet = chrome.storage.local.set.bind(chrome.storage.local);
      chrome.storage.local.set = (values, callback) => {
        if (values.badges === true) {
          const result = window.__originalSet(values);
          window.__finishPopupWrite = () => callback?.();
          return result;
        }
        return window.__originalSet(values, callback);
      };
    });
    await popup.click('#moreBox > summary');   // Result badges sits under "More"
    await popup.click('#badges');
    await worker.evaluate(() => chrome.storage.local.set({ settingsLevel: 'minimal' }));
    await popup.waitForFunction(() => document.getElementById('badges').closest('[data-level]').classList.contains('lvl-hidden'));
    // The popup's global write guard is read inside its own browser realm.
    // eslint-disable-next-line no-undef
    const pending = await popup.evaluate(() => { const state = { writing: pendingKeys.has('badges'), checked: document.getElementById('badges').checked };
      window.__finishPopupWrite(); chrome.storage.local.set = window.__originalSet; return state; });
    if (!pending.writing || !pending.checked) throw new Error(`popup writing/level event: ${JSON.stringify(pending)}`);
    await worker.evaluate(() => chrome.storage.local.set({ settingsLevel: 'expert' }));
    await popup.waitForFunction(() => !document.getElementById('hoverScore').closest('[data-level]').classList.contains('lvl-hidden'));
    await worker.evaluate(() => chrome.storage.local.remove('settingsLevel'));
    await popup.reload();
    await popup.waitForFunction(() => !document.querySelector('.lvl-hidden'));
    console.log('  ok  real popup → every level boots and updates through Chrome storage; pending checkbox writes preserve level changes; hidden values and legacy full view survive');

    const url = 'https://www.target.com/p/oats/-/A-79364857';
    const html = fs.readFileSync(path.join(root, 'tests/pages/target-p-oats.html'), 'utf8');
    await product.route('**/*', route => route.fulfill({ status: 200, contentType: 'text/html',
      body: `<html><head><title>Oats</title><style>body{background:rgb(231,229,223)}</style></head><body>${html}</body></html>` }));
    await worker.evaluate(() => chrome.storage.local.set({ enabled: true, foodOnly: true, palette: 'cvd' }));
    await product.goto(url);
    await product.waitForFunction(() => document.getElementById('air-score-panel')?.dataset.airState === 'scored');
    session = await context.newCDPSession(product);
    const panelState = async () => {
      const { root: dom } = await session.send('DOM.getDocument', { depth: -1, pierce: true });
      const find = (node, matches) => matches(node) ? node : [...(node.children || []), ...(node.shadowRoots || [])].map(child => find(child, matches)).find(Boolean);
      const attr = (node, name) => { const at = (node.attributes || []).indexOf(name); return at >= 0 ? node.attributes[at + 1] : ''; };
      const host = find(dom, node => attr(node, 'id') === 'air-score-panel');
      const card = host && find(host, node => /(?:^| )card(?: |$)/.test(attr(node, 'class')));
      if (!card) return null;
      const { object } = await session.send('DOM.resolveNode', { backendNodeId: card.backendNodeId });
      try {
        const { result } = await session.send('Runtime.callFunctionOn', { objectId: object.objectId, returnByValue: true,
          functionDeclaration: 'function(){const score=this.querySelector(".score");return {background:getComputedStyle(this).backgroundColor,color:score&&getComputedStyle(score).color,score:score&&Number(score.textContent),closed:this.getRootNode().mode==="closed",storeBackground:getComputedStyle(document.body).backgroundColor}}' });
        return result.value;
      } finally { await session.send('Runtime.releaseObject', { objectId: object.objectId }); }
    };
    for (const look of [{ theme: 'dark', os: 'light', dark: true }, { theme: 'light', os: 'dark', dark: false },
      { theme: 'system', os: 'dark', dark: true }, { theme: 'system', os: 'light', dark: false }]) {
      await product.emulateMedia({ colorScheme: look.os });
      await worker.evaluate(theme => chrome.storage.local.set({ theme }), look.theme);
      const until = Date.now() + 10000;
      let state;
      do {
        state = await panelState();
        if (state?.background === (look.dark ? 'rgb(27, 28, 28)' : 'rgb(255, 255, 255)')) break;
        await product.waitForTimeout(100);
      } while (Date.now() < until);
      const expected = await worker.evaluate(({ score, dark }) => {
        const band = self.AIR.db.theme.band(score, 'cvd');
        const hex = dark ? band.dfg : band.fg;
        return `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
      }, { score: state?.score, dark: look.dark });
      if (!state?.closed || state.background !== (look.dark ? 'rgb(27, 28, 28)' : 'rgb(255, 255, 255)') || state.color !== expected
        || state.storeBackground !== 'rgb(231, 229, 223)') throw new Error(`panel theme ${JSON.stringify(look)}: ${JSON.stringify(state)}`);
    }
    await product.bringToFront();
    for (const palette of ['standard', 'cvd']) {
      await worker.evaluate(palette => chrome.storage.local.set({ palette }), palette);
      const until = Date.now() + 10000;
      let actual;
      do {
        actual = await worker.evaluate(async palette => {
          const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
          const text = await chrome.action.getBadgeText({ tabId: tab.id });
          const bg = await chrome.action.getBadgeBackgroundColor({ tabId: tab.id });
          const fg = await chrome.action.getBadgeTextColor({ tabId: tab.id });
          const expected = self.AIR.db.theme.toolbar(Number(text), palette);
          const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
          return { ok: /^\d+$/.test(text) && JSON.stringify(bg.slice(0, 3)) === JSON.stringify(rgb(expected.bg))
            && JSON.stringify(fg.slice(0, 3)) === JSON.stringify(rgb(expected.fg)), text, bg, fg };
        }, palette);
        if (actual.ok) break;
        await product.waitForTimeout(100);
      } while (Date.now() < until);
      if (!actual.ok) throw new Error(`Chrome toolbar palette ${palette}: ${JSON.stringify(actual)}`);
    }
    console.log('  ok  real closed-shadow panel → forced light/dark beat the OS, System follows both OS schemes, CVD score colours render, store styles stay unchanged; live Chrome toolbar palettes match');
  } finally {
    if (session) await session.detach();
    await popup.close(); await product.close();
    await worker.evaluate(async ({ before, keys }) => { await chrome.storage.local.remove(keys.filter(key => !(key in before))); await chrome.storage.local.set(before); }, { before, keys });
  }
}
