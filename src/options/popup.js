const CACHE = AIR.db.scoreCache;
const CATS = AIR.db.categories;
const PREFS = AIR.db.prefs;
const KEYS = ['enabled', 'badges', 'foodOnly', 'autoScoreSearch', 'hoverBreakdown', 'hoverScore', 'unitPrice', 'ocrLabels', 'useOpenFoodFacts'];
const SCORE_KEYS = ['weights', 'foodOnly', 'ratingStyle', 'personalCareEnabled', 'avoidList', 'ocrLabels', 'useOpenFoodFacts', 'useUsda',
  'aiLabels', 'aiRatings', 'sheetIndexRev', 'producerIndexRev', 'speedMode'];
// Every plain checkbox. useOpenFoodFacts is handled separately because it also drives an
// optional-permission request. hoverScore was missing from this list, which left the
// checkbox inert: it never loaded its stored value and never wrote one.
const TOGGLE_KEYS = ['enabled', 'badges', 'foodOnly', 'autoScoreSearch', 'hoverBreakdown', 'hoverScore', 'unitPrice', 'ocrLabels'];
const OFF_PERMISSION = { origins: ['https://world.openfoodfacts.org/*'] };
const pendingKeys = new Map();
let currentWindowId = null;
try { chrome.windows?.getCurrent?.(w => { void chrome.runtime.lastError; if (w && Number.isInteger(w.id)) currentWindowId = w.id; }); } catch { /* no windows API */ }

const cleanToggles = raw => PREFS.sanitizeToggles(raw);
// How old a saved score may be under the speed setting (1 to 90 days), as the pages themselves use.
// A fixed 30 days here showed "Not scored yet" for a score the page still showed under "Fastest".
const maxAgeFor = speedMode => (AIR.db.speed ? AIR.db.speed.profile(speedMode).maxAgeMs : CACHE.TTL_MS);

function say(msg) {
  const el = document.getElementById('status');
  if (el) el.textContent = msg || '';
}

function persist(values, done) {
  const keys = Object.keys(values || {});
  for (const k of keys) pendingKeys.set(k, (pendingKeys.get(k) || 0) + 1);
  chrome.storage.local.set(values, () => {
    for (const k of keys) {
      const left = (pendingKeys.get(k) || 1) - 1;
      if (left <= 0) pendingKeys.delete(k); else pendingKeys.set(k, left);
    }
    if (chrome.runtime.lastError) {
      say(msg('popupCouldNotSave', 'Could not save.'));
      if (done) done(false);
      return;
    }
    if (done) done(true);
  });
}

// Swap in the active locale. The English copy stays in the HTML so the popup is readable and
// reviewable as source, and so it still renders if a message key is ever missing.
(function localise() {
  if (!chrome.i18n || typeof chrome.i18n.getMessage !== 'function') return;
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const msg = chrome.i18n.getMessage(el.dataset.i18n);
    if (msg) el.textContent = msg;
  }
  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    const msg = chrome.i18n.getMessage(el.dataset.i18nAria);
    if (msg) el.setAttribute('aria-label', msg);
  }
})();

// Off is a pause. The sub-toggles are disabled so they cannot be changed into a state that is not
// running, but they keep their values and stay readable, because the whole point of the master
// switch is that it does not cost you your configuration.
function paintMaster(on) {
  document.body.classList.toggle('paused', !on);
  for (const el of document.querySelectorAll('.sub-toggles input')) el.disabled = !on;
}

function save(key, value) {
  persist({ [key]: value });
}

// { ids, custom } — the selected goals, and whether a slider has since moved off them.
// How much each goal counts where goals overlap (set on the settings page; 1 each by default).
let popupImportance = {};
function currentGoals(weights, goals) {
  return CATS.describeGoals(weights, goals, popupImportance);
}

let popupPresetCategory = 'everyday';

function paintPopupActive(goals) {
  const name = document.getElementById('presetActiveName');
  if (!name) return;
  const label = CATS.goalsLabel(goals.ids);
  name.textContent = goals.custom
    ? `${msg('optPresetCustomLabel', 'Custom')}${goals.ids.length ? ` (${label})` : ''}`
    : label;
  name.classList.toggle('is-custom', goals.custom);
}

// "Goals · 2": how many selected goals a tab holds, so goals picked on other tabs stay visible.
function paintCategoryCount(tab, cat, goalIds) {
  const n = (goalIds || []).filter(id => CATS.PRESETS[id] && (CATS.PRESETS[id].category || 'everyday') === cat.id).length;
  tab.textContent = n ? `${cat.label} · ${n}` : cat.label;
  tab.classList.toggle('has-picks', n > 0);
}

function renderPresetCategories(weights, goalIds) {
  const host = document.getElementById('presetCats');
  if (!host) return;
  const cats = CATS.PRESET_CATEGORIES || [{ id: 'everyday', label: 'Everyday' }];
  host.textContent = '';
  for (const cat of cats) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset-cat';
    b.id = `preset-cat-${cat.id}`;
    b.dataset.category = cat.id;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(cat.id === popupPresetCategory));
    paintCategoryCount(b, cat, goalIds);
    b.addEventListener('click', () => {
      popupPresetCategory = cat.id;
      const grid = document.getElementById('presets');
      if (grid) grid.dataset.userTab = '1';
      renderPresets(weights, goalIds);
    });
    host.appendChild(b);
  }
  paintTabs(host, document.getElementById('presets'));
}

let popupGoals = [];
function renderPresets(weights, goalIds = popupGoals) {
  const host = document.getElementById('presets');
  if (!host) return;
  popupGoals = goalIds || [];
  popupWeights = weights;
  const goals = currentGoals(weights, popupGoals);
  const first = goals.ids[0] || (goals.custom ? null : 'balanced');
  if (first && CATS.PRESETS[first].category && !host.dataset.userTab) {
    popupPresetCategory = CATS.PRESETS[first].category;
  }
  renderPresetCategories(weights, goals.ids);

  host.textContent = '';
  const entries = Object.entries(CATS.PRESETS)
    .filter(([, p]) => (p.category || 'everyday') === popupPresetCategory);
  for (const [id, preset] of entries) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset';
    b.dataset.preset = id;
    b.setAttribute('aria-pressed', String(goals.ids.includes(id) || (id === 'balanced' && !goals.ids.length && !goals.custom)));
    b.title = preset.note;
    b.textContent = preset.label;
    b.addEventListener('click', () => applyPreset(id));
    host.appendChild(b);
  }

  document.querySelectorAll('.preset-cat').forEach(tab => {
    tab.setAttribute('aria-selected', String(tab.dataset.category === popupPresetCategory));
  });

  paintPopupActive(goals);
  const note = document.getElementById('presetNote');
  if (note) {
    // One goal needs no sentence: its chip carries the description as a tooltip, and Settings has all of it.
    note.textContent = goals.custom
      ? msg('popupPresetCustom', 'Custom weights — fine-tune them in Settings.')
      : goals.ids.length > 1
        ? msg('popupGoalsCombined', 'Goals combined: where two set the same dial, they are averaged.')
        : '';
  }
}

// A goal card toggles that goal; the weights become the average of everything selected. Goals
// combine across tabs, so the popup stays on the tab that was clicked: it used to jump back to the
// first selected goal's tab, which hid the goal just picked and looked like only one could be chosen.
let popupWeights = null;
function applyPreset(id) {
  if (!CATS.PRESETS[id]) return;
  const goals = CATS.toggleGoal(currentGoals(popupWeights, popupGoals).ids, id);
  const weights = PREFS.sanitizeScoring({ weights: CATS.goalWeights(goals, popupImportance) }).weights;
  const host = document.getElementById('presets');
  popupPresetCategory = CATS.PRESETS[id].category || popupPresetCategory;
  if (host) host.dataset.userTab = '1';
  persist({ weights, goals }, ok => { if (ok) renderPresets(weights, goals); });
  AIR.db.activity && AIR.db.activity.log('popup', `goal ${goals.includes(id) ? 'picked' : 'removed'}: ${id} (now: ${goals.join(', ') || 'balanced'})`);
}

// How much of the popup to show: the same level as the settings page (PREFS.LEVELS). Elements carry
// data-level="N", the first level that shows them; Minimal keeps the master switch, this page's score,
// goals, the disclosure for automatic rating, Settings, Report and Clear. A hidden control keeps its
// value and keeps working. levelOf, not the sanitizer: an install from before levels saw everything.
function applyLevel(level) {
  const at = Math.max(0, PREFS.LEVELS.indexOf(level));
  for (const el of document.querySelectorAll('[data-level]')) el.classList.toggle('lvl-hidden', Number(el.dataset.level) > at);
}

chrome.storage.local.get([...KEYS, 'weights', 'goals', 'goalImportance', 'settingsLevel', 'onboarded'], options => {
  applyLevel(PREFS.levelOf(options));
  popupImportance = PREFS.sanitizeScoring({ goalImportance: options.goalImportance }).goalImportance;
  const toggles = cleanToggles(options);
  const healed = {};
  for (const key of KEYS) {
    if (options[key] !== undefined && options[key] !== toggles[key]) healed[key] = toggles[key];
  }
  if (Object.keys(healed).length) persist(healed);

  for (const key of TOGGLE_KEYS) {
    const input = document.getElementById(key);
    if (!input) continue;
    input.checked = toggles[key];
    input.addEventListener('change', () => {
      save(key, input.checked);
      AIR.db.activity && AIR.db.activity.log('popup', `${key} ${input.checked ? 'on' : 'off'}`);
      if (key === 'enabled') paintMaster(input.checked);
    });
  }
  paintMaster(toggles.enabled);
  renderPresets(options.weights, options.goals);

  const fallback = document.getElementById('useOpenFoodFacts');
  chrome.permissions.contains(OFF_PERMISSION, hasPermission => {
    fallback.checked = toggles.useOpenFoodFacts && hasPermission;
    if (options.useOpenFoodFacts === true && !hasPermission) persist({ useOpenFoodFacts: false });

    fallback.addEventListener('change', () => {
      const requested = fallback.checked;
      fallback.disabled = true;
      say('');

      if (requested) {
        // Chrome only allows optional permission requests in response to a user gesture, so this
        // must run directly from the change handler.
        chrome.permissions.request(OFF_PERMISSION, granted => {
          const permissionError = chrome.runtime.lastError;
          if (permissionError || !granted) {
            fallback.checked = false;
            fallback.disabled = false;
            persist({ useOpenFoodFacts: false });
            say(msg('popupOffDenied', 'Chrome did not grant Open Food Facts access.'));
            return;
          }
          // Some automated/headless Chromium builds report a successful request without actually
          // retaining the host grant. Persist only what Chrome says is truly present.
          chrome.permissions.contains(OFF_PERMISSION, confirmed => {
            fallback.checked = !!confirmed;
            fallback.disabled = false;
            persist({ useOpenFoodFacts: fallback.checked });
            if (!confirmed) say(msg('popupOffNotKept', 'Chrome did not keep the Open Food Facts permission.'));
          });
        });
        return;
      }

      chrome.permissions.remove(OFF_PERMISSION, () => {
        const permissionError = chrome.runtime.lastError;
        fallback.disabled = false;
        fallback.checked = false;
        persist({ useOpenFoodFacts: false });
        void permissionError;
      });
    });
  });
});

function isOn(key, value) {
  return cleanToggles({ [key]: value })[key];
}

function msg(key, fallback, ...subs) {
  const args = subs.filter(v => v != null).map(String);
  let out = '';
  try { out = chrome.i18n && chrome.i18n.getMessage(key, args) || ''; }
  catch (e) { /* missing key or not in an extension page */ }
  return out || String(fallback || '').replace(/\$(\d)/g, (m, n) => (args[n - 1] != null ? args[n - 1] : m));
}

// One palette and one set of NOVA labels, owned by the panel. The copies that used to live here
// had already drifted from it once.
const { NOVA_TEXT: NOVA_SHORT, BAND_COLOR: bandColor } = AIR.panel;
// A personal-care or supplement index is drawn in neutral gray and captioned with its category and style; a food score is a color band.
const isIndex = hit => !!hit && !!hit.category && hit.category !== 'food';
const cardColor = hit => isIndex(hit) ? AIR.db.theme.neutral() : bandColor(hit.score);
const cardLead = hit => isIndex(hit) ? AIR.db.productRatings.caption(hit, msg) : NOVA_SHORT[hit.nova];

function asinFromUrl(url) {
  try { return (new URL(url).pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/) || [])[1] || ''; }
  catch (e) { return ''; }
}

function isAmazonUrl(url) {
  try { return AIR.stores.storeForHost(new URL(url).hostname)?.id === 'amazon'; }
  catch (e) { return false; }
}

// The product id on a page the extension runs on: the ASIN on Amazon, the store adapter's id
// elsewhere (Target's TCIN). null when the extension does not run on this page at all.
function productOnPage(url) {
  if (isAmazonUrl(url)) return asinFromUrl(url);
  let host = '';
  try { host = new URL(url).hostname; } catch (e) { return null; }
  const adapter = Object.values(AIR.storeAdapters || {}).find(a => a.matchesHost(host));
  return adapter ? adapter.productId(url) : null;
}

// The "This page" card from a content script's own answer (see paintPageScore). The entry is the
// score the page just computed, validated like any cached score before it is shown.
function paintStoreCard(card, live, adapter, turn) {
  let version = '';
  try { version = chrome.runtime.getManifest().version; } catch (e) { /* ignore */ }
  chrome.storage.local.get(SCORE_KEYS, obj => {
    if (turn !== pageScoreTurn) return;
    if (!CACHE.valid(live, { store: live.store, asin: live.asin, version, prefs: obj, allowManual: true, maxAgeMs: maxAgeFor(obj.speedMode) })) {
      card.hidden = true;
      return;
    }
    const c = cardColor(live);
    card.hidden = false;
    card.textContent = '';
    card.className = 'page-score';
    card.style.setProperty('--fg', c.fg);
    card.style.setProperty('--bg', c.bg);
    card.style.setProperty('--ring', c.ring);
    card.style.setProperty('--dfg', c.dfg);
    card.style.setProperty('--dring', c.dring);
    const kicker = document.createElement('div');
    kicker.className = 'ps-kicker';
    kicker.textContent = `${msg('popupThisPage', 'This page')} · ${adapter.name}`;
    const row = document.createElement('div');
    row.className = 'ps-row';
    const num = document.createElement('div');
    num.className = 'ps-num';
    num.textContent = String(live.score);
    const meta = document.createElement('div');
    const verdict = document.createElement('div');
    verdict.className = 'ps-verdict';
    verdict.textContent = live.verdict || '';
    const sub = document.createElement('div');
    sub.className = 'ps-sub';
    sub.textContent = [cardLead(live), live.name].filter(Boolean).join(' · ');
    meta.append(verdict, sub);
    row.append(num, meta);
    card.append(kicker, row);
  });
}

// A candidate must appear beside this product in the same completed search and still have a valid local score.
async function findPageSwap(sorted, tab, hit, context) {
  const R = AIR.db.sortedResults;
  const url = R.sanitizeSourceUrl(sorted?.sourceUrl);
  if (!url || sorted.loading || sorted.priceOnly || !Number.isInteger(tab.windowId) || sorted.sourceWindowId !== tab.windowId
    || CACHE.normalizeStore(new URL(url).hostname) !== CACHE.normalizeStore(hit.store)) return null;
  const scope = R.scopeFor(url);
  if (scope?.kind !== 'amazon') return null;
  const items = R.sanitizeResults(sorted.items, scope);
  const target = items.find(item => item.asin === hit.asin && item.score === hit.score && item.category === 'food');
  if (!target) return null;
  const candidates = items.filter(item => item.asin !== hit.asin && item.score >= hit.score + 15 && item.category === 'food'
    && item.url && productOnPage(item.url) === item.asin && CACHE.normalizeStore(new URL(item.url).hostname) === CACHE.normalizeStore(hit.store));
  if (!candidates.length) return null;
  const cached = await chrome.storage.local.get(candidates.map(item => CACHE.key(hit.store, item.asin)));
  const fresh = candidates.filter(item => {
    const row = cached[CACHE.key(hit.store, item.asin)];
    return CACHE.valid(row, { ...context, asin: item.asin }) && row.score === item.score && !isIndex(row);
  });
  return AIR.db.shopping.cleanerSwaps(target, fresh, { minGain: 15, limit: 1, family: AIR.db.unitPrice.familyOf(sorted.unit) })[0] || null;
}

let pageScoreTurn = 0;
function paintPageScore() {
  const card = document.getElementById('pageScore');
  if (!card || !chrome.tabs || typeof chrome.tabs.query !== 'function') return;
  const turn = ++pageScoreTurn;
  chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
    if (turn !== pageScoreTurn) return;
    const tab = tabs && tabs[0];
    let url = tab && tab.url;
    // A store the extension reaches only through a content script (Target) grants no host
    // permission, so Chrome hides the tab's address from the popup. Its content script answers for
    // the page instead; with no answer, the page is one the extension does not run on.
    if (!url && tab && typeof tab.id === 'number') {
      let live = null;
      try { live = await chrome.tabs.sendMessage(tab.id, { type: 'currentPageScore' }); } catch { /* no content script */ }
      if (turn !== pageScoreTurn) return;
      if (live && live.store && live.asin) url = `https://www.${live.store}/`;
      if (url) {
        const adapter = Object.values(AIR.storeAdapters || {}).find(a => a.matchesHost(new URL(url).hostname));
        if (adapter) return paintStoreCard(card, live, adapter, turn);
      }
    }
    const asin = url ? productOnPage(url) : null;
    if (asin == null) { card.hidden = true; return; }
    let version = '';
    try { version = chrome.runtime.getManifest().version; } catch (e) { /* ignore */ }
    card.hidden = false;
    card.textContent = '';
    card.removeAttribute('style');
    if (!asin) {
      card.className = 'page-score empty';
      const p = document.createElement('div');
      p.className = 'ps-empty';
      // Amazon's cart is a page of its own: say so, rather than calling it a search page.
      const cartPage = isAmazonUrl(url) && /^\/(?:gp\/cart\/|cart(?:\/|$))/.test(new URL(url).pathname);
      p.textContent = cartPage ? msg('popupCartPage', 'Cart page — each item gets a score badge, and the average is shown above the list.')
        : msg('popupSearchPage', 'Search page — items with readable labels get a score badge.');
      card.appendChild(p);
      return;
    }
    const store = new URL(url).hostname;
    const key = CACHE.key(store, asin);
    chrome.storage.local.get([key, ...SCORE_KEYS], async obj => {
      let live = null;
      try { live = await chrome.tabs.sendMessage(tab.id, { type: 'currentPageScore' }); } catch { /* tab has no active content script */ }
      if (turn !== pageScoreTurn) return;
      const context = { store, asin, version, prefs: obj, maxAgeMs: maxAgeFor(obj.speedMode) };
      const hit = CACHE.valid(live, { ...context, allowManual: true }) ? live : obj[key];
      card.textContent = '';
      if (!CACHE.valid(hit, { ...context, allowManual: hit === live })) {
        card.className = 'page-score empty';
        const p = document.createElement('div');
        p.className = 'ps-empty';
        p.textContent = msg('popupNoScore', 'Not scored yet. Reopen once the page panel appears.');
        card.appendChild(p);
        return;
      }
      const c = cardColor(hit);
      card.className = 'page-score';
      card.style.setProperty('--fg', c.fg);
      card.style.setProperty('--bg', c.bg);
      card.style.setProperty('--ring', c.ring);
      card.style.setProperty('--dfg', c.dfg);
      card.style.setProperty('--dring', c.dring);
      const kicker = document.createElement('div');
      kicker.className = 'ps-kicker';
      kicker.textContent = msg('popupThisPage', 'This page');
      const row = document.createElement('div');
      row.className = 'ps-row';
      const num = document.createElement('div');
      num.className = 'ps-num';
      num.textContent = String(hit.score);
      const meta = document.createElement('div');
      const verdict = document.createElement('div');
      verdict.className = 'ps-verdict';
      verdict.textContent = hit.verdict || '';
      const sub = document.createElement('div');
      sub.className = 'ps-sub';
      const source = hit.source === 'manual-paste' ? msg('srcShortPasted', 'Pasted label (this tab)')
        : hit.source === 'food-override' ? msg('srcShortOverride', 'Food filter overridden (this tab)')
        : hit.source === 'label-ocr' ? msg('srcShortOcr', 'Label photo')
        : hit.source === 'label-ai' ? msg('srcAiPhoto', 'AI transcription of a product photo')
        : hit.source === 'usda-fdc' ? msg('srcShortUsda', 'USDA FoodData Central')
        : hit.source === 'open-food-facts' ? msg('srcShortBarcode', 'Open Food Facts') : msg('srcShortPage', 'Product page');
      sub.textContent = [cardLead(hit), hit.name, source, hit.provenanceSource].filter(Boolean).join(' · ');
      meta.append(verdict, sub);
      row.append(num, meta);
      card.append(kicker, row);
      if (!isIndex(hit) && typeof hit.score === 'number' && hit.score < 60 && AIR.db.shopping?.cleanerSwaps && chrome.storage.session?.get) {
        try {
          const { sortedResults } = await chrome.storage.session.get('sortedResults');
          const swap = await findPageSwap(sortedResults, tab, hit, context);
          if (!swap || turn !== pageScoreTurn || !row.isConnected) return;
          const p = document.createElement('p');
          p.className = 'ps-swap';
          const a = document.createElement('a');
          a.href = swap.product.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
          a.textContent = msg('popupCleanerSwap', 'Higher-scoring search result (+$1 pts): $2', swap.scoreDelta, swap.product.title.slice(0, 56));
          p.append(a);
          card.append(p);
        } catch { /* the product score still shows without a comparison */ }
      }
    });
  });
}

// Scores (s:), the product data behind them (p:) and barcode records (off:). Clearing only the
// scores would rebuild them instantly from p:, which is not what "clear" means here.
// Cached scores, product readings, barcode results and AI answers, by key only.
const cacheKeys = async () => (await CACHE.storedKeys(chrome.storage.local)).filter(CACHE.isCacheKey);

function compareLabel(hit) {
  const name = (hit.name || hit.asin || '').replace(/\s+/g, ' ').trim();
  return [String(hit.score), hit.verdict, AIR.stores.storeForHost(hit.store)?.name, name].filter(Boolean).join(' · ');
}

function paintCompareCard(hit) {
  const card = document.createElement('div');
  card.className = 'compare-card';
  if (!hit) return card;
  const c = cardColor(hit);
  card.style.setProperty('--fg', c.fg);
  card.style.setProperty('--bg', c.bg);
  card.style.setProperty('--ring', c.ring);
  card.style.setProperty('--dfg', c.dfg);
  card.style.setProperty('--dring', c.dring);
  const num = document.createElement('div');
  num.className = 'ps-num';
  num.textContent = String(hit.score);
  const verdict = document.createElement('div');
  verdict.className = 'ps-verdict';
  verdict.textContent = hit.verdict || '';
  const sub = document.createElement('div');
  sub.className = 'ps-sub';
  sub.textContent = [cardLead(hit), hit.name, hit.asin].filter(Boolean).join(' · ');
  card.append(num, verdict, sub);
  if (hit.evidence && AIR.db.shopping) { const ev = document.createElement('p'); ev.className = 'ps-sub'; ev.textContent = AIR.db.shopping.describe(hit.evidence, msg); card.append(ev); }
  const store = AIR.stores.storeForHost(hit.store);
  if (store) {
    const origin = `https://www.${CACHE.normalizeStore(hit.store)}`;
    const adapter = Object.values(AIR.storeAdapters || {}).find(a => a.matchesHost(hit.store));
    const url = store.id === 'amazon' && /^[A-Z0-9]{10}$/.test(hit.asin) ? `${origin}/dp/${hit.asin}`
      : adapter?.productUrl(hit.asin, { href: origin + '/' });
    if (url && productOnPage(url) === hit.asin && new URL(url).protocol === 'https:') {
      const link = document.createElement('a'); link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.textContent = msg('popupCompareOpen', 'Open product on ' + store.name, store.name); card.append(link);
    }
  }
  return card;
}

function fillCompareSelect(select, listed, chosen) {
  const keep = listed.some(h => h.key === chosen) ? chosen : (listed[0] && listed[0].key);
  select.textContent = '';
  for (const hit of listed) {
    const opt = document.createElement('option');
    opt.value = hit.key;
    opt.textContent = compareLabel(hit);
    select.appendChild(opt);
  }
  if (keep) select.value = keep;
  return select.value;
}

let compareTurn = 0;
function paintCompare() {
  const block = document.getElementById('compareBlock');
  const empty = document.getElementById('compareEmpty');
  const pick = document.getElementById('comparePick');
  const grid = document.getElementById('compareGrid');
  const selA = document.getElementById('compareA');
  const selB = document.getElementById('compareB');
  if (!block || !empty || !pick || !grid || !selA || !selB) return;
  const turn = ++compareTurn;
  let version = '';
  try { version = chrome.runtime.getManifest().version; } catch (e) { /* ignore */ }
  // Only the saved scores and the settings they are checked against, not the product readings.
  (async () => {
    const scoreKeys = (await CACHE.storedKeys(chrome.storage.local)).filter(k => k.startsWith('s:'));
    const all = await chrome.storage.local.get([...scoreKeys, ...SCORE_KEYS, 'compareA', 'compareB']);
    if (turn !== compareTurn) return;
    const listed = CACHE.listScores(all, { version, prefs: all, maxAgeMs: maxAgeFor(all.speedMode) });
    if (listed.length < 2) {
      block.hidden = true;
      empty.hidden = false;
      pick.hidden = true;
      grid.textContent = '';
      return;
    }
    block.hidden = false;
    empty.hidden = true;
    pick.hidden = false;
    let pickA = all.compareA;
    let pickB = all.compareB;
    if (pickA === pickB) pickB = listed.find(h => h.key !== pickA)?.key;
    if (!listed.some(h => h.key === pickA)) pickA = listed[0].key;
    if (!listed.some(h => h.key === pickB) || pickB === pickA) {
      pickB = listed.find(h => h.key !== pickA)?.key;
    }
    const aKey = fillCompareSelect(selA, listed, pickA);
    const bKey = fillCompareSelect(selB, listed, pickB);
    const hitA = listed.find(h => h.key === aKey);
    const hitB = listed.find(h => h.key === bKey);
    grid.textContent = '';
    grid.append(paintCompareCard(hitA), paintCompareCard(hitB));
    const details = document.createElement('a'); details.href = `library.html?a=${encodeURIComponent(aKey)}&b=${encodeURIComponent(bKey)}`; details.target = '_blank'; details.rel = 'noopener noreferrer'; details.textContent = msg('compareDetails', 'Compare products'); grid.append(details);
    if (hitA.category !== hitB.category || hitA.ratingStyle !== hitB.ratingStyle) {
      const note = document.createElement('p'); note.textContent = msg('compareMixed', 'Different categories or rating styles: these scores are not directly comparable.'); grid.append(note);
    }
    if (aKey !== all.compareA || bKey !== all.compareB) persist({ compareA: aKey, compareB: bKey });
  })().catch(() => { if (turn === compareTurn) block.hidden = true; });
}

function wireCompare() {
  for (const id of ['compareA', 'compareB']) {
    const el = document.getElementById(id);
    if (!el || el.dataset.wired) continue;
    el.dataset.wired = '1';
    el.addEventListener('change', () => {
      persist({ [id]: el.value }, () => paintCompare());
    });
  }
}

function paintCacheCount() {
  const btn = document.getElementById('clear');
  if (!btn) return;
  cacheKeys().then(keys => {
    const n = keys.length;
    btn.disabled = keys.length === 0;
    btn.textContent = n
      ? msg('popupClearN', `Clear ${n} cached entries`, n)
      : msg('popupClear', 'Clear cached scores');
  }, () => {});
}

function paintWhy(on) {
  document.body.classList.toggle('show-why', on);
  const btn = document.getElementById('toggleWhy');
  if (btn) btn.textContent = on
    ? msg('popupHideWhy', 'Hide details')
    : msg('popupShowWhy', 'Why these matter');
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes.sortedResults) { paintPageScore(); return; }
  if (area && area !== 'local') return;
  if (Object.keys(changes).some(k => CACHE.isCacheKey(k) || SCORE_KEYS.includes(k))) {
    paintCacheCount();
    paintPageScore();
    paintCompare();
  }
  const ext = Object.fromEntries(Object.entries(changes).filter(([k]) => !pendingKeys.has(k)));
  if (!Object.keys(ext).length) return;
  if (ext.settingsLevel || ext.onboarded) chrome.storage.local.get(['settingsLevel', 'onboarded'], o => applyLevel(PREFS.levelOf(o)));
  for (const key of TOGGLE_KEYS) {
    if (!ext[key]) continue;
    const input = document.getElementById(key);
    if (!input) continue;
    input.checked = isOn(key, ext[key].newValue);
    if (key === 'enabled') paintMaster(input.checked);
  }
  if (ext.useOpenFoodFacts) {
    const fallback = document.getElementById('useOpenFoodFacts');
    if (fallback && !fallback.disabled) fallback.checked = isOn('useOpenFoodFacts', ext.useOpenFoodFacts.newValue);
  }
  if (ext.weights || ext.goals || ext.goalImportance) chrome.storage.local.get(['weights', 'goals', 'goalImportance'], o => {
    popupImportance = PREFS.sanitizeScoring({ goalImportance: o.goalImportance }).goalImportance;
    renderPresets(o.weights, o.goals);
  });
  if (ext.popupShowWhy) paintWhy(ext.popupShowWhy.newValue === true);
  if (ext.compareA || ext.compareB) paintCompare();
});

document.getElementById('openSidePanel')?.addEventListener('click', () => {
  const openTab = () => chrome.tabs.create({ url: chrome.runtime.getURL('src/options/sorted.html') });
  if (AIR.platform && (AIR.browser?.firefox || Number.isInteger(currentWindowId))) {
    try { AIR.platform.openPanel({ windowId: currentWindowId }).then(() => window.close(), openTab); return; }
    catch { /* fall through to sorted tab */ }
  }
  openTab();
});

document.getElementById('openSettings').addEventListener('click', e => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});
document.getElementById('openSetup').addEventListener('click', e => {
  e.preventDefault();
  chrome.tabs.create({ url: chrome.runtime.getURL('src/options/welcome.html') });
});

// Straight to a settings section. openOptionsPage() cannot take a fragment; creating a tab needs no
// extra permission.
function openSettingsAt(section) {
  const url = chrome.runtime.getURL('src/options/options.html#' + section);
  if (chrome.tabs && typeof chrome.tabs.create === 'function') chrome.tabs.create({ url });
  else chrome.runtime.openOptionsPage();
}
// The settings that fetch from Amazon, and the note on which stores it can reach.
document.getElementById('openNetwork').addEventListener('click', e => {
  e.preventDefault();
  openSettingsAt('sec-rate');
});
// Where it works, what is planned, and the request form.
document.getElementById('openStores').addEventListener('click', e => {
  e.preventDefault();
  openSettingsAt('sec-stores');
});

// Report a problem or suggest an improvement. The screenshot is taken here, because Chrome allows
// capturing the tab only right after the toolbar button was clicked (activeTab); the report page
// then shows it, and the reader decides whether it goes out. Nothing is sent from here.
// Only an Amazon or Target tab is captured, and only its address noted (AIR.stores.reportMayCapture):
// the popup opens over whatever tab is in front, and that may be a bank or an email.
document.getElementById('openReport').addEventListener('click', async e => {
  e.preventDefault();
  const draft = { t: Date.now(), url: '', shot: '', pageScore: null, shotSkipped: '' };
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && AIR.stores && AIR.stores.reportMayCapture(tab.url)) {
      draft.url = tab.url || '';
      try { draft.shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 70 }); } catch (err) { draft.shot = ''; }
      try { draft.pageScore = await chrome.tabs.sendMessage(tab.id, { type: 'currentPageScore' }); } catch (err) { draft.pageScore = null; }
    } else if (tab) {
      draft.shotSkipped = 'not-a-store';
    }
  } catch (err) { /* no tab access */ }
  try { await chrome.storage.session.set({ reportDraft: draft }); } catch (err) { /* the page still opens */ }
  await AIR.db.activity.log('popup', 'opened "Report a problem or suggest an improvement"');
  chrome.tabs.create({ url: chrome.runtime.getURL('src/options/report.html') });
});

document.getElementById('toggleWhy').addEventListener('click', () => {
  const next = !document.body.classList.contains('show-why');
  paintWhy(next);
  persist({ popupShowWhy: next });
});

document.getElementById('clear').addEventListener('click', async event => {
  event.preventDefault();
  try {
    const keys = await cacheKeys();
    await chrome.storage.local.remove(keys);
    const n = keys.length;
    const cleared = chrome.i18n && chrome.i18n.getMessage('popupCleared', [String(n)]);
    // The storage listener repaints the count. Keep confirmation in the live status.
    say(cleared || `Cleared ${n} cached entries`);
    paintCacheCount();
    paintPageScore();
    paintCompare();
  } catch (e) {
    say(msg('popupCouldNotClear', 'Could not clear cached scores.'));
  }
});

chrome.storage.local.get('popupShowWhy', o => paintWhy(o.popupShowWhy === true));
paintPageScore();
paintCacheCount();
wireCompare();
paintCompare();

(function paintVersion() {
  const el = document.getElementById('version');
  if (!el) return;
  try {
    const v = chrome.runtime.getManifest().version;
    el.textContent = v ? `v${v}` : '';
  } catch (e) { el.textContent = ''; }
})();

// The browser stops a toolbar popup at 800x600 of its own pixels, so at a default zoom above about
// 220% fewer than the body's 360px are left and the right-hand edge (every switch) sat off-screen
// behind a sideways scrollbar: 266px at 300%, measured in Chromium. Only then, take the width the
// window really has (less its scrollbar, which the browser adds back when it sizes the popup, so
// this cannot shrink it step by step). Below 200px the window is still being sized.
(function fitWidth() {
  const FULL = 360;
  const fit = () => {
    const have = document.documentElement.clientWidth, style = document.body.style;
    if (have >= 200 && have < FULL) style.width = `${have}px`;
    else if (style.width) style.width = '';
  };
  fit();
  window.addEventListener('resize', fit);
})();
