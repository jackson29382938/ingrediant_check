// The sorted list, in Chrome's side panel (sidepanel.html) or a tab (sorted.html). Ported from the
// Amazon Cost per Ounce Sorter's results view, with a priority bar: the reader weighs health score,
// unit price (in the unit most listings use, changeable above the list), total price, customer rating and number of reviews, and the list re-ranks at once
// (AIR.db.sortedResults.rank). Choosing an option in Amazon's sort menu opens this with that option's
// preset; the listings arrive while it is open (src/content/sort.js -> worker -> session storage).
//
// Everything is rendered with textContent. Links and images were already limited to Amazon by the
// worker (sanitizeResults), and are re-checked here. The buttons use chrome.tabs and chrome.sidePanel
// directly: an extension page needs no message to the worker for them.

(function () {
  const R = AIR.db.sortedResults;
  const { BAND_COLOR } = AIR.panel;
  const root = document.querySelector('#results-root');
  const isPanel = document.body.dataset.view === 'panel';
  // Prices in the currency and style of the store the list came from (storefronts.js); a unit price in the
  // unit the reader picked, else the one most of the list is priced in.
  const SF = AIR.db.storefronts;
  const store = () => SF.storefront(saved && saved.sourceUrl);
  // Which store the list came from (the worker bound it to the sending tab's address): what links and pictures it may
  // hold, and the name to say. Amazon's wording is kept as it was; another store gets the same sentence with its name.
  const scope = () => R.scopeFor(saved && saved.sourceUrl) || R.AMAZON_SCOPE;
  const isAmazon = () => scope().kind === 'amazon';
  const said = (amazonKey, amazonText, storeKey, storeText, ...subs) => (isAmazon()
    ? t(amazonKey, amazonText, ...subs) : t(storeKey, storeText, scope().name, ...subs));
  const formatters = new Map();
  const money = value => {
    const { currency, locale } = store();
    const key = `${locale}|${currency}`;
    if (!formatters.has(key)) {
      try { formatters.set(key, new Intl.NumberFormat(locale, { style: 'currency', currency })); }
      catch (e) { formatters.set(key, new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })); }
    }
    return formatters.get(key).format(value);
  };
  // A unit price is often a few cents (a fluid ounce of milk is $0.031), and two decimals would round two
  // different milks to the same "$0.03". Below ten cents it shows a third decimal; a total price never does.
  const unitFormatters = new Map();
  const unitMoney = value => {
    const { currency, locale } = store();
    const long = value > 0 && value < 0.1;
    const key = `${locale}|${currency}|${long}`;
    if (!unitFormatters.has(key)) {
      try {
        const base = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
        unitFormatters.set(key, new Intl.NumberFormat(locale, { style: 'currency', currency,
          minimumFractionDigits: base, maximumFractionDigits: long && base >= 2 ? 3 : base }));
      } catch (e) { unitFormatters.set(key, new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })); }
    }
    return unitFormatters.get(key).format(value);
  };
  const count = { format: n => new Intl.NumberFormat(store().locale).format(n) };
  const t = (key, fallback, ...subs) => {
    const args = subs.map(String);
    let text = '';
    try { text = (chrome.i18n && chrome.i18n.getMessage(key, args)) || ''; } catch (e) { /* no locale */ }
    return text || fallback.replace(/\$(\d)/g, (m, n) => (args[n - 1] != null ? args[n - 1] : m));
  };

  // ---------------------------------------------------------------- the unit prices are shown in
  // The reader's choice for this list: 'auto' (the unit most listings are priced in, worked out by the Amazon
  // tab and sent with every update) or one unit. Everything that names the unit follows `unit()`.
  const U = AIR.db.unitPrice;
  let unitChoice = 'auto';
  const autoUnit = () => (saved && U.isUnitId(saved.unit) ? saved.unit : U.defaultUnit('weight', store().units));
  const unit = () => (unitChoice !== 'auto' && U.isUnitId(unitChoice) ? unitChoice : autoUnit());
  const family = () => U.familyOf(unit());
  const unitName = id => { const c = U.UNIT_CHOICES.find(u => u.id === id); return c ? t(`unitName_${id}`, c.long) : id; };
  const unitShort = id => (U.UNIT_CHOICES.find(u => u.id === id) || { short: id }).short;

  const FACTOR_TEXT = {
    health: () => t('sortedFactorHealth', 'Health score'),
    unitPrice: () => t('sortedFactorUnitPer', 'Price per $1', unitName(unit())),
    price: () => t('sortedFactorPrice', 'Total price'),
    rating: () => t('sortedFactorRating', 'Customer rating'),
    reviews: () => t('sortedFactorReviews', 'Number of reviews'),
  };
  const PRESET_TEXT = {
    health: () => t('sortedPresetHealth', 'Healthiest'),
    unitPrice: () => t('sortedPresetUnitPer', 'Cheapest per $1', unitName(unit())),
    valueClean: () => t('sortedPresetValueClean', 'Best value clean'),
    balanced: () => t('sortedPresetBalanced', 'Balanced'),
    price: () => t('sortedPresetPrice', 'Lowest price'),
    rating: () => t('sortedPresetRating', 'Best rated'),
  };
  const HEADING_TEXT = {
    health: () => t('sortedTitleHealth', 'Healthiest first'),
    unitPrice: () => t('sortedTitleUnitPer', 'Lowest price per $1 first', unitName(unit())),
    valueClean: () => t('sortedTitleValueCleanUnit', 'Best value clean: health and price per $1', unitName(unit())),
    balanced: () => t('sortedTitleBalancedUnit', 'Balanced: health, price per $1 and rating', unitName(unit())),
    price: () => t('sortedTitlePrice', 'Lowest price first'),
    rating: () => t('sortedTitleRating', 'Best rated first'),
    custom: () => t('sortedTitleCustom', 'Ranked by your priorities'),
  };
  const SOURCE_TEXT = {
    scored: () => t('sortedSrcScored', 'Ingredient Check score, under your current settings'),
    unreadable: () => said('sortedSrcUnreadable', 'No readable ingredient list on Amazon', 'sortedSrcUnreadableStore', 'No readable ingredient list on $1'),
    'not-food': () => t('sortedSrcNotFood', 'Not scored: does not look like food'),
    unrated: () => t('sortedSrcUnrated', 'Not scored yet'),
  };
  const MISSING_TEXT = {
    health: () => t('sortedMissingHealth', 'no score'),
    unitPrice: () => t('sortedMissingUnitPer', 'no price per $1', unitName(unit())),
    price: () => t('sortedMissingPrice', 'no price'),
    rating: () => t('sortedMissingRating', 'no rating'),
    reviews: () => t('sortedMissingReviews', 'no reviews count'),
  };

  let saved = null;           // chrome.storage.session sortedResults
  let weights = R.presetFor('health');
  let windowId = null;
  let saveTimer = 0;
  let lastSaved = '';     // our own write, echoed back by storage.onChanged
  let currentWarningProfile = '';
  let warningVersion = 0;
  const ui = {};

  try { chrome.windows.getCurrent(w => { void chrome.runtime.lastError; if (w) windowId = w.id; }); } catch (e) { /* no windows API */ }

  const logUi = what => { try { AIR.db.activity && AIR.db.activity.log(isPanel ? 'side panel' : 'list tab', what); } catch (e) { /* ignore */ } };

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  }
  function button(className, text, onClick) {
    const b = node('button', className, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  const unitEnabled = () => !saved || saved.unitEnabled !== false;
  let noScores = false;
  const comparisonOnly = () => !!saved?.priceOnly || noScores;
  let mixedScores = false;
  const canRankScores = () => !comparisonOnly() && !mixedScores;
  let hasUnitPrices = false;
  const displayWeights = () => {
    // A health-only priority needs a meaningful fallback on a list with no comparable scores.
    if (!canRankScores() && weights.health && !weights.unitPrice && !weights.price && !weights.rating && !weights.reviews
        && (!unitEnabled() || !hasUnitPrices)) return R.presetFor('price');
    return R.sanitizeWeights(weights, { unitEnabled: unitEnabled(), healthEnabled: canRankScores() });
  };
  const activePreset = current => Object.keys(R.PRESETS).find(id => {
    if (!canRankScores() && ['health', 'balanced', 'valueClean'].includes(id)) return false;
    if (!unitEnabled() && ['unitPrice', 'valueClean'].includes(id)) return false;
    const p = R.sanitizeWeights(R.PRESETS[id], { unitEnabled: unitEnabled(), healthEnabled: canRankScores() });
    return R.FACTORS.every(f => p[f] === current[f]);
  }) || 'custom';

  // ---------------------------------------------------------------- buttons
  async function backToAmazon() {
    logUi(`Back to ${scope().name} search`);
    const url = R.sanitizeSourceUrl(saved && saved.sourceUrl);
    if (!url) return;
    const tabId = saved && saved.sourceTabId;
    if (Number.isInteger(tabId)) {
      try {
        const tab = await chrome.tabs.get(tabId);
        await chrome.tabs.update(tabId, tab.url === url ? { active: true } : { url, active: true });
        if (Number.isInteger(tab.windowId)) chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
        return;
      } catch (e) { /* the store's tab was closed: open the search again */ }
    }
    chrome.tabs.create({ url }).catch(() => {});
  }
  function openInTab() {
    logUi('Open in new tab');
    const target = Number.isInteger(windowId) ? { windowId } : Number.isInteger(saved && saved.sourceWindowId) ? { windowId: saved.sourceWindowId } : {};
    chrome.tabs.create({ ...target, url: chrome.runtime.getURL('src/options/sorted.html') }).catch(() => {
      ui.openTab.textContent = t('sortedOpenTabFail', 'Could not open a new tab. Try again from Chrome.');
    });
  }
  // Synchronous inside the click, so Chrome counts it as the user's action.
  function openSidePanel(b) {
    const target = windowId != null ? { windowId } : Number.isInteger(saved && saved.sourceWindowId) ? { windowId: saved.sourceWindowId } : null;
    const fail = () => { b.textContent = t('sortedPanelFallback', 'Open the side panel from Chrome’s side panel menu'); };
    if (!target || !AIR.platform?.openPanel) { fail(); return; }
    try { AIR.platform.openPanel(target).catch(fail); } catch (e) { fail(); }
  }
  function openSettings() {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/options/options.html#sec-sort') }).catch(() => {});
  }
  async function stopLoading() {
    const runId = saved?.runId;
    if (!runId || !saved.loading) return;
    ui.stop.disabled = true;
    try {
      const answer = await chrome.runtime.sendMessage({ type: 'stopSortedList', runId });
      if (answer?.ok) return;
    } catch { /* the worker may have restarted */ }
    if (saved?.runId === runId && saved.loading) {
      ui.status.textContent = t('sortedStopFailed', 'Could not stop loading. Try again.');
      ui.stop.disabled = false;
    }
  }

  // ---------------------------------------------------------------- the page, built once
  function build() {
    root.textContent = '';
    const header = node('header', 'results-header');
    const headingGroup = node('div');
    headingGroup.append(node('p', 'eyebrow', t('sortedEyebrow', 'INGREDIENT CHECK')));
    ui.title = node('h1');
    headingGroup.append(ui.title);
    ui.subtitle = node('p', 'results-subtitle');
    headingGroup.append(ui.subtitle);
    ui.status = node('p', 'results-status');
    ui.status.setAttribute('role', 'status');
    ui.status.setAttribute('aria-live', 'polite');
    headingGroup.append(ui.status);
    header.append(headingGroup);

    const actions = node('div', 'header-actions');
    ui.back = button('button secondary', t('sortedBack', 'Back to Amazon search'), backToAmazon);
    actions.append(ui.back);
    if (isPanel) {
      ui.openTab = button('button secondary', t('sortedOpenTab', 'Open in new tab'), openInTab);
      actions.append(ui.openTab);
    }
    else {
      const panelButton = button('button secondary', t('sortedOpenPanel', 'Open side panel'), () => openSidePanel(panelButton));
      actions.append(panelButton);
    }
    ui.stop = button('button secondary', t('sortedStop', 'Stop loading results'), stopLoading);
    actions.append(ui.stop);
    actions.append(button('button tertiary', t('sortedSettings', 'Settings'), openSettings));
    header.append(actions);
    root.append(header);

    ui.controls = node('div', 'result-controls');
    ui.controls.append(buildUnitPicker(), buildDepth(), buildPriorities());
    const moreFilters = buildFilters();
    const feedback = node('div', 'filter-feedback');
    feedback.append(ui.filterCount, ui.clearFilters);
    ui.controls.append(ui.search, moreFilters, feedback);
    root.append(ui.controls);
    ui.list = node('section', 'result-list');
    ui.list.setAttribute('aria-label', said('sortedListAria', 'Amazon listings ranked by your priorities', 'sortedListAriaStore', '$1 listings ranked by your priorities'));
    root.append(ui.list);
    ui.empty = node('section', 'empty-state');
    root.append(ui.empty);
  }

  function buildFilters() {
    const box = node('details', 'comparison-filters'); box.append(node('summary', '', t('filterHeading', 'Filter products')));
    const fields = node('div', 'filter-fields'); ui.filters = {};
    ui.search = node('div', 'filter-fields title-search');
    for (const [id, key, label, type] of [
      ['query', 'filterQuery', 'Search product titles', 'search'],
      ['exact', 'filterExact', 'Exact phrase', 'checkbox'],
      ['hideSponsored', 'filterAds', 'Hide sponsored listings', 'checkbox'],
      ['requireUnit', 'filterUnit', 'Require price for selected unit', 'checkbox'],
      ['maxPrice', 'filterMaxPrice', 'Maximum price', 'number'], ['minScore', 'filterMinScore', 'Minimum score', 'number'], ['complete', 'filterComplete', 'Require label and selected nutrition data', 'checkbox'], ['noMatches', 'filterNoMatches', 'Hide selected warning matches', 'checkbox'], ['includeUnknown', 'filterUnknown', 'Include unknown warning checks', 'checkbox']]) {
      const row = node('label'), input = node('input'); input.type = type; input.dataset.filter = id;
      if (type === 'number') { input.min = '0'; input.step = id === 'maxPrice' ? '0.01' : '1'; if (id === 'minScore') input.max = '100'; }
      input.addEventListener('input', scheduleRender); ui.filters[id] = { input, row };
      row.append(node('span', '', t(key, label)), input); (id === 'query' || id === 'exact' ? ui.search : fields).append(row);
    }
    ui.warningNote = node('p', 'priority-note', t('filterWarningNote', 'Unknown labels stay separate. Filtering warning matches does not confirm absence of allergens.'));
    box.append(fields, ui.warningNote);
    ui.clearFilters = button('button tertiary', t('filterReset', 'Clear filters'), () => {
      for (const { input } of Object.values(ui.filters)) {
        if (input.type === 'checkbox') input.checked = false;
        else input.value = '';
      }
      ui.filters.query.input.focus();
      renderList();
    });
    ui.filterCount = node('p', 'priority-note'); ui.filterCount.setAttribute('role', 'status'); return box;
  }

  // "Price per" sits above the priorities, always in view: the unit is the first thing a reader wants to
  // change when the list is priced in the wrong one (per count when they think in gallons).
  const FAMILY_TEXT = {
    weight: () => t('sortedUnitWeight', 'Weight'),
    fluid: () => t('sortedUnitVolume', 'Volume'),
    count: () => t('sortedUnitCount', 'Count'),
  };
  function unitLabel(c) {
    const name = unitName(c.id);
    return name.toLowerCase().includes(c.short.toLowerCase()) || /^\d/.test(name) || c.family === 'count' ? name : `${name} (${c.short})`;
  }
  function buildUnitPicker() {
    const box = node('div', 'unit-picker');
    const label = node('label', 'unit-label', t('sortedUnitPicker', 'Price per'));
    ui.unitSelect = node('select', 'unit-select');
    ui.unitSelect.id = 'unit-select';
    label.htmlFor = 'unit-select';
    ui.unitAuto = new Option('', 'auto');
    ui.unitSelect.append(ui.unitAuto);
    ui.unitGroups = {};
    for (const f of U.FAMILIES) {
      const group = document.createElement('optgroup');
      for (const c of U.UNIT_CHOICES.filter(u => u.family === f)) group.append(new Option(unitLabel(c), c.id));
      ui.unitGroups[f] = group;
      ui.unitSelect.append(group);
    }
    ui.unitSelect.addEventListener('change', () => {
      unitChoice = U.isUnitId(ui.unitSelect.value) ? ui.unitSelect.value : 'auto';
      logUi(`unit ${unitChoice}`);
      try { chrome.storage.session.set({ sortUnit: unitChoice }); } catch (e) { /* not an extension page */ }
      paintUnit();
      paintSliders();
      renderList();
    });
    ui.unitNote = node('p', 'unit-note');
    ui.unitNote.setAttribute('role', 'status');
    box.append(label, ui.unitSelect, ui.unitNote);
    return box;
  }
  // The picker's wording follows the list: the automatic unit, how many listings each family covers.
  function paintUnit(items) {
    const enabled = unitEnabled();
    ui.unitSelect.parentElement.hidden = !enabled;
    if (!enabled) return;
    ui.unitAuto.textContent = t('sortedUnitAuto', 'Automatic: $1', unitName(autoUnit()));
    const reach = { weight: 0, fluid: 0, count: 0 };
    for (const p of items || []) for (const f of U.FAMILIES) if (U.priceIn(p, f) != null) reach[f]++;
    for (const f of U.FAMILIES) ui.unitGroups[f].label = items ? t('sortedUnitGroup', '$1 ($2)', FAMILY_TEXT[f](), reach[f]) : FAMILY_TEXT[f]();
    if (ui.unitSelect.value !== unitChoice) ui.unitSelect.value = U.isUnitId(unitChoice) ? unitChoice : 'auto';
    const here = items ? reach[family()] : null;
    const note = here === 0 && items.length
      ? t('sortedUnitNone', 'None of these listings can be priced per $1. Choose another unit, or Automatic.', unitName(unit()))
      : here != null && items.length
        ? t('sortedUnitCover', 'Priced per $3: $1 of $2 listings. Weight, volume and count do not convert into each other.', here, items.length, unitName(unit()))
        : '';
    if (ui.unitNote.textContent !== note) ui.unitNote.textContent = note;
  }

  // "Compare up to N products": how long the list is and how long it may take, where the reader is looking at it. The
  // same three settings as Settings > Sort (sortLoadMore, sortCount, sortTimeLimit). "Update list" saves them and
  // starts this search again, so asking for 300 products does not need a trip to Settings and back to the store.
  const DEPTH_KEYS = ['sortLoadMore', 'sortCount', 'sortTimeLimit'];
  function buildDepth() {
    const box = node('div', 'unit-picker depth-picker');
    const countLabel = node('label', 'unit-label', t('sortedDepth', 'Compare up to'));
    ui.depthCount = node('input', 'depth-count');
    ui.depthCount.id = 'depth-count'; countLabel.htmlFor = 'depth-count';
    ui.depthCount.type = 'number'; ui.depthCount.inputMode = 'numeric'; ui.depthCount.step = '1';
    ui.depthCount.min = String(R.COUNT_MIN); ui.depthCount.max = String(R.COUNT_MAX);
    const timeLabel = node('label', 'unit-label', t('sortedDepthTime', 'products, for up to'));
    ui.depthTime = node('select', 'unit-select depth-time');
    ui.depthTime.id = 'depth-time'; timeLabel.htmlFor = 'depth-time';
    for (const sec of R.TIME_LIMITS) {
      ui.depthTime.append(new Option(!sec ? t('optSortTimeNone', 'No limit') : sec < 120 ? t('optSortSeconds', '$1 seconds', sec)
        : t('optSortMinutes', '$1 minutes', sec / 60), String(sec)));
    }
    ui.depthApply = button('button secondary', t('sortedDepthApply', 'Update list'), applyDepth);
    ui.depthNote = node('p', 'unit-note depth-note');
    ui.depthNote.setAttribute('role', 'status');
    box.append(countLabel, ui.depthCount, timeLabel, ui.depthTime, ui.depthApply, ui.depthNote);
    const paintDepth = o => {
      const v = R.sanitizeSort(o || {});
      if (document.activeElement !== ui.depthCount) ui.depthCount.value = String(v.sortCount);
      ui.depthTime.value = String(v.sortTimeLimit);
      ui.depthNote.textContent = v.sortLoadMore
        ? t('sortedDepthOn', 'Reads more results pages until it has this many, or the time is up. The same setting as Settings, Sort.')
        : t('sortedDepthOff', 'Now just this page. Update list reads more results pages until it has this many, or the time is up.');
    };
    try {
      chrome.storage.local.get(DEPTH_KEYS, paintDepth);
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && DEPTH_KEYS.some(k => changes[k])) chrome.storage.local.get(DEPTH_KEYS, paintDepth);
      });
    } catch (e) { paintDepth({}); /* not an extension page */ }
    if (!isPanel) return box;
    const details = node('details', 'depth-options priorities');
    details.append(node('summary', '', t('sortedDepthOptions', 'List size and time limit')), box);
    return details;
  }
  async function applyDepth() {
    const wanted = Number(ui.depthCount.value);
    if (!ui.depthCount.value.trim() || !Number.isFinite(wanted)) { ui.depthNote.textContent = t('sortedDepthBad', 'Enter a number of products, from $1 to $2.', R.COUNT_MIN, R.COUNT_MAX); ui.depthCount.focus(); return; }
    const v = R.sanitizeSort({ sortLoadMore: true, sortCount: wanted, sortTimeLimit: ui.depthTime.value });
    ui.depthCount.value = String(v.sortCount);
    logUi(`compare up to ${v.sortCount}, ${v.sortTimeLimit}s`);
    if (!saved || !Number.isInteger(saved.sourceTabId)) {
      ui.depthNote.textContent = t('sortedDepthNoTab', 'Search again from the store page to use this.');
      return;
    }
    ui.depthApply.disabled = true;
    try {
      await chrome.storage.local.set({ sortLoadMore: true, sortCount: v.sortCount, sortTimeLimit: v.sortTimeLimit });
      // After the write, so the page reads the new count when it starts.
      await chrome.tabs.sendMessage(saved.sourceTabId, { type: 'sortRerun' }).catch(() => {});
    } catch (e) {
      ui.depthNote.textContent = t('sortedDepthFailed', 'Could not update the list. Search again from the store page.');
    } finally { ui.depthApply.disabled = false; }
  }

  function buildPriorities() {
    const box = node('details', 'priorities');
    // Keep search and the first listing in reach in the narrow side panel.
    box.open = !isPanel;
    box.append(node('summary', '', t('sortedPriorities', 'Prioritize')));
    ui.presets = node('div', 'preset-row');
    ui.presets.setAttribute('role', 'group');
    ui.presets.setAttribute('aria-label', t('sortedPresetsAria', 'Starting points'));
    for (const id of Object.keys(R.PRESETS)) {
      const b = button('chip', PRESET_TEXT[id](), () => {
        logUi(`preset ${id}`);
        weights = R.sanitizeWeights(R.PRESETS[id], { unitEnabled: unitEnabled(), healthEnabled: canRankScores() });
        paintSliders();
        renderList();
        saveWeights();
      });
      b.dataset.preset = id;
      ui.presets.append(b);
    }
    box.append(ui.presets);
    ui.sliders = {};
    const grid = node('div', 'slider-grid');
    for (const f of R.FACTORS) {
      const row = node('label', 'slider');
      row.dataset.factor = f;
      const name = node('span', 'slider-name', FACTOR_TEXT[f]());
      const input = node('input');
      input.type = 'range';
      input.min = '0';
      input.max = String(R.WEIGHT_MAX);
      input.step = '1';
      const value = node('output', 'slider-value');
      input.addEventListener('change', () => logUi(`slider ${f}=${input.value}`));
      input.addEventListener('input', () => {
        weights = R.sanitizeWeights({ ...displayWeights(), [f]: Number(input.value) }, { unitEnabled: unitEnabled(), healthEnabled: canRankScores() });
        paintSliders();
        scheduleRender();
        saveWeights();
      });
      row.append(name, input, value);
      grid.append(row);
      ui.sliders[f] = { row, input, value, name };
    }
    box.append(grid);
    box.append(node('p', 'priority-note', t('sortedPriorityNote',
      'Drag toward 10 for what matters most, 0 to ignore it. A listing missing a value counts as the worst on it. Prices compare on a log scale; price per ounce and price come from the results page, never a coupon or subscription price.')));
    return box;
  }

  function paintSliders(current = displayWeights()) {
    for (const f of R.FACTORS) {
      const s = ui.sliders[f];
      s.row.hidden = (f === 'unitPrice' && !unitEnabled()) || (f === 'health' && !canRankScores());
      s.name.textContent = FACTOR_TEXT[f]();   // per ounce or per 100 g, once the list's store is known
      if (s.input.value !== String(current[f])) s.input.value = String(current[f]);
      s.value.textContent = String(current[f]);
    }
    const active = activePreset(current);
    for (const b of ui.presets.children) {
      b.setAttribute('aria-pressed', String(b.dataset.preset === active));
      b.hidden = (['unitPrice', 'valueClean'].includes(b.dataset.preset) && !unitEnabled()) || (!canRankScores() && ['health', 'balanced', 'valueClean'].includes(b.dataset.preset));
      b.textContent = PRESET_TEXT[b.dataset.preset]();
    }
    ui.title.textContent = HEADING_TEXT[active]();
  }

  // Kept across searches and restarts, one set per way the list was opened, unless the reader turned
  // "Remember my priorities" off. The next list opened the same way starts from them (background.js).
  async function rememberWeights(current) {
    const mode = saved && R.PRIORITY_MODES.includes(saved.mode) ? saved.mode : null;
    if (!mode) return;
    try {
      const conf = await chrome.storage.local.get(['sortRemember', 'sortPriorities']);
      if (!AIR.db.prefs.sanitizeToggles(conf).sortRemember) return;
      const all = R.sanitizePriorities(conf).sortPriorities;
      all[mode] = R.sanitizeWeights(current);
      await chrome.storage.local.set({ sortPriorities: all });
    } catch (e) { /* not an extension page, or storage unavailable: this list still keeps them */ }
  }

  // Kept for the other view (panel <-> tab) while the browser is open.
  function saveWeights() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      lastSaved = JSON.stringify(weights);
      try { chrome.storage.session.set({ sortWeights: weights }); } catch (e) { /* not an extension page */ }
      rememberWeights(weights);
    }, 250);
  }

  // ---------------------------------------------------------------- the list
  // "What's good" / "What hurt": the same rows as the product panel and the results-page hover card.
  function whyList(why) {
    const box = node('div', 'why');
    if (!why) {
      box.append(node('p', 'why-none', t('sortedWhyNone', 'The reasons were not kept for this saved score. Open the product to see why.')));
      return box;
    }
    const section = (rows, head, kind) => {
      if (!rows || !rows.length) return;
      box.append(node('h4', '', head));
      const ul = node('ul');
      for (const r of rows) {
        const li = node('li', r.c === 'CAP' ? 'capflag' : kind);
        li.append(node('span', 'pts', r.c === 'CAP' ? 'CAP' : r.c > 0 ? `+${r.c}` : String(r.c)));
        const text = node('span', 'why-text', r.why);
        if (r.ing) text.append(node('span', 'ing', ` — ${r.ing}`));
        li.append(text);
        ul.append(li);
      }
      box.append(ul);
    };
    section(why.caps, t('headDisqualifying', 'Disqualifying'), 'minus');
    section(why.plus, t('headGood', "What's good"), 'plus');
    section(why.minus, t('headHurt', 'What hurt'), 'minus');
    section(why.neutral, t('headNeutral', 'Not counted against it'), 'plus');
    if (!box.children.length) box.append(node('p', 'why-none', t('breakdownClean', 'Nothing on this label moved the score up or down.')));
    return box;
  }

  // Hovering or focusing a score shows why, in one shared pop-up.
  // The pop-up stays while the pointer moves from the score onto it, so its reasons can be read and
  // scrolled (WCAG 1.4.13, content on hover must be hoverable); Escape or leaving both closes it.
  let pop = null, popChip = null;
  let hideTimer = 0;
  function leaveSoon() { clearTimeout(hideTimer); hideTimer = setTimeout(hideWhy, 150); }
  function showWhy(chip, product) {
    hideWhy();
    pop = node('div', 'why-pop');
    pop.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    pop.addEventListener('mouseleave', leaveSoon);
    pop.setAttribute('role', 'tooltip');
    pop.id = 'why-pop';
    pop.append(node('p', 'why-pop-head', t('sortedWhyHead', 'Why it scored $1', product.score)), whyList(product.why));
    document.body.append(pop);
    popChip = chip;
    chip.setAttribute('aria-describedby', 'why-pop');
    positionWhy();
  }
  function positionWhy() {
    if (!pop) return;
    const r = popChip.getBoundingClientRect();
    if (!popChip.isConnected || r.bottom <= 0 || r.top >= innerHeight) { hideWhy(); return; }
    const width = Math.min(320, document.documentElement.clientWidth - 16);
    pop.style.width = `${width}px`;
    pop.style.left = `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - width - 8)) + scrollX}px`;
    const below = innerHeight - r.bottom;
    if (below >= pop.offsetHeight + 12 || below >= r.top) pop.style.top = `${r.bottom + 6 + scrollY}px`;
    else pop.style.top = `${r.top - 6 - pop.offsetHeight + scrollY}px`;
  }
  function hideWhy() {
    clearTimeout(hideTimer);
    if (pop) pop.remove();
    pop = null;
    popChip?.removeAttribute('aria-describedby');
    popChip = null;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideWhy(); });
  addEventListener('scroll', positionWhy, { passive: true });
  addEventListener('resize', positionWhy);

  function chipFor(product) {
    const score = node('div', 'score');
    if (!comparisonOnly() && typeof product.score === 'number') {
      const care = !!product.category && product.category !== 'food';
      const c = care ? AIR.db.theme.neutral() : BAND_COLOR(product.score);
      const chip = node('span', 'score-chip', String(product.score));
      chip.style.color = c.fg;
      chip.style.background = c.bg;
      chip.style.borderColor = c.ring;
      for (const k of ['fg', 'bg', 'ring', 'dfg', 'dring']) if (c[k]) chip.style.setProperty('--' + k, c[k]);
      chip.tabIndex = 0;
      chip.setAttribute('aria-label', t('sortedWhyHead', 'Why it scored $1', product.score));
      chip.addEventListener('mouseenter', () => showWhy(chip, product));
      chip.addEventListener('focus', () => showWhy(chip, product));
      chip.addEventListener('mouseleave', leaveSoon);
      chip.addEventListener('blur', hideWhy);
      score.append(chip, node('span', 'score-verdict', [product.verdict, care ? AIR.db.productRatings.caption(product, t) : ''].filter(Boolean).join(' · ')));
    } else {
      score.append(node('span', 'score-chip none', '–'), node('span', 'score-verdict none', t('sortedNoScore', 'No score')));
    }
    score.append(node('small', '', (SOURCE_TEXT[product.source] || SOURCE_TEXT.unrated)()));
    if (product.evidence && AIR.db.shopping) score.append(node('small', 'evidence-note', AIR.db.shopping.describe(product.evidence, t)));
    return score;
  }

  // The listing's price in each other family it can be priced in (the store's usual unit for it), then per serving.
  function otherPrices(product) {
    const out = [];
    for (const f of U.FAMILIES) {
      if (f === family()) continue;
      const id = U.defaultUnit(f, store().units);
      const value = U.perUnit(U.priceIn(product, f), id, store().key);
      if (value != null) out.push(t('sortedPerUnit', '$1/$2', unitMoney(value), unitShort(id)));
    }
    if (product.servings > 0 && product.listingPrice > 0) {
      out.push(t('sortedPerServing', '$1/serving', money(product.listingPrice / product.servings)));
    }
    return out;
  }

  // One listing's DOM, built once and kept while the listing is unchanged (views below): re-ranking
  // 500 listings used to rebuild every one of them, about half a second per slider step. Only the
  // rank, the match number and the missing-values line change with the priorities.
  function makeProduct(product) {
    const article = node('article', product.image ? 'product' : 'product no-image');
    if (product.image) {
      const image = node('img', 'product-image');
      image.src = product.image;
      image.alt = '';
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      article.append(image);
    }
    const content = node('div', 'product-content');
    const heading = node('h2');
    const rank = node('span', 'rank', '');
    heading.append(rank, ' ');
    if (product.url) {
      const link = node('a', '', product.title || `${scope().name} listing`);
      link.href = product.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      heading.append(link);
    } else heading.append(product.title || `${scope().name} listing`);
    content.append(heading);
    if (!comparisonOnly()) content.append(chipFor(product));

    const facts = node('div', 'facts');
    if (unitEnabled()) {
      const id = unit();
      const each = U.perUnit(U.priceIn(product, family()), id, store().key);
      const text = each != null ? t('sortedPerUnit', '$1/$2', unitMoney(each), unitShort(id))
        : t('sortedNoUnitPer', 'No price per $1', unitName(id));
      const unitFact = node('span', 'fact unit', text);
      if (each != null) unitFact.title = U.sourceIn(product, family()) === 'amazon'
        ? said('sortedUnitAmazon', 'Amazon’s unit price', 'sortedUnitStore', '$1’s unit price') : t('sortedUnitCalculated', 'Worked out from the listed price and package size');
      facts.append(unitFact);
    }
    if (product.listingPrice != null) facts.append(node('span', 'fact', money(product.listingPrice)));
    if (product.ratingValue != null) facts.append(node('span', 'fact', `★ ${product.ratingValue.toLocaleString(store().locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`));
    if (product.reviewCount != null) facts.append(node('span', 'fact', t('sortedReviews', '$1 reviews', count.format(product.reviewCount))));
    const bestValue = node('span', 'fact best-value', t('sortedBestValue', 'Best value'));
    bestValue.title = t('sortedBestValueTip', 'No other listing in this list beats it on both score and unit price.');
    bestValue.hidden = true;
    facts.append(bestValue);
    const match = node('span', 'fact match', '');
    facts.append(match);
    content.append(facts);
    // The same listing in the other units it can be priced in, and per serving where the label said how many.
    const extra = unitEnabled() ? otherPrices(product) : [];
    if (extra.length) {
      const also = node('div', 'facts also');
      also.append(node('span', 'also-label', t('sortedAlso', 'Also')));
      for (const e of extra) also.append(node('span', 'fact alt', e));
      content.append(also);
    }

    const meta = node('div', 'product-meta');
    if (product.bought) meta.append(node('span', '', product.bought));
    if (product.sponsored) meta.append(node('span', '', t('sortedSponsored', 'Sponsored')));
    meta.append(node('span', '', product.pageNumber > 1
      ? said('sortedResultPage', 'Amazon page $1', 'sortedResultPageStore', '$1 page $2', product.pageNumber)
      : said('sortedResultFirst', 'Amazon page 1', 'sortedResultFirstStore', '$1 page 1')));
    const missing = node('span', 'missing', '');
    meta.append(missing);
    content.append(meta);

    const swap = node('p', 'cleaner-swap', '');
    swap.hidden = true;
    content.append(swap);

    if (!comparisonOnly() && typeof product.score === 'number') {
      const details = node('details', 'why-details');
      details.append(node('summary', '', t('sortedWhyHead', 'Why it scored $1', product.score)));
      details.append(whyList(product.why));
      content.append(details);
    }
    article.append(content);
    return { article, rank, match, missing, bestValue, swap, swapKey: '' };
  }

  // key -> { sig, article, rank, match, missing }. A listing whose data, store or price-per-ounce
  // setting changed is built again; the rest are moved.
  const views = new Map();
  function viewFor(product) {
    const key = product.asin || product.url;
    const palette = (AIR.db.theme && AIR.db.theme.state && AIR.db.theme.state.palette) || 'default';
    const sig = `${comparisonOnly()}|${unitEnabled()}|${unit()}|${store().key}|${palette}|${JSON.stringify(product)}`;
    const held = views.get(key);
    if (held && held.sig === sig) return held;
    const view = { ...makeProduct(product), sig };
    views.set(key, view);
    return view;
  }

  // Slider drags fire many input events: draw at most once a frame.
  let frame = 0;
  function scheduleRender() {
    if (frame) return;
    const draw = () => { frame = 0; renderList(); };
    frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(draw) : setTimeout(draw, 16);
  }

  function renderList() {
    hideWhy();
    // Re-checked on read too: session storage is shared with every extension page.
    const items = R.sanitizeResults(saved && saved.items, scope());
    const loading = !!(saved && saved.loading);
    noScores = !loading && items.length > 0 && !items.some(item => Number.isFinite(item.score));
    mixedScores = R.hasMixedScores(items);
    hasUnitPrices = items.some(p => U.priceIn(p, family()) != null);
    const current = displayWeights();
    paintSliders(current);
    ui.filters.minScore.row.hidden = !canRankScores();
    ui.filters.requireUnit.row.hidden = !unitEnabled();
    ui.filters.complete.row.hidden = comparisonOnly();
    ui.filters.noMatches.row.hidden = comparisonOnly();
    ui.filters.includeUnknown.row.hidden = comparisonOnly() || !ui.filters.noMatches.input.checked;
    ui.warningNote.hidden = comparisonOnly();
    ui.back.hidden = !R.sanitizeSourceUrl(saved && saved.sourceUrl);
    ui.back.textContent = said('sortedBack', 'Back to Amazon search', 'sortedBackStore', 'Back to $1 search');
    ui.list.setAttribute('aria-label', said('sortedListAria', 'Amazon listings ranked by your priorities', 'sortedListAriaStore', '$1 listings ranked by your priorities'));
    ui.stop.hidden = !loading;
    if (ui.stop.dataset.runId !== saved?.runId) {
      ui.stop.dataset.runId = saved?.runId || '';
      ui.stop.disabled = false;
    }
    const progress = R.sanitizeStatus(saved && saved.status);
    const statusText = mixedScores
      ? t('sortMixed', 'These ratings use different scales. Compare prices or reviews instead.') + ' ' + progress
      : progress;
    if (ui.status.textContent !== statusText) ui.status.textContent = statusText;
    ui.list.setAttribute('aria-busy', String(loading));
    ui.empty.textContent = '';
    ui.empty.hidden = items.length > 0;
    ui.controls.hidden = !items.length && !loading;
    clearTimeout(ui.stallTimer);
    const filtering = Object.values(ui.filters).some(({ row, input }) =>
      !row.hidden && (input.type === 'checkbox' ? input.checked : input.value !== ''));
    ui.clearFilters.hidden = !filtering;
    if (!items.length) {
      ui.filterCount.textContent = '';
      ui.list.textContent = '';
      views.clear();
      ui.subtitle.textContent = '';
      const status = R.sanitizeStatus(saved && saved.status);
      ui.empty.append(node('h2', '', loading ? said('sortedReading', 'Reading Amazon listings…', 'sortedReadingStore', 'Reading $1 listings…')
        : saved ? t('sortedNothingFound', 'No listings came back') : t('sortedEmptyTitle', 'No sorted results yet')));
      if (!loading) {
        ui.empty.append(node('p', '', status || said('sortedEmptyBody', 'On an Amazon grocery search, open Amazon’s “Sort by” menu and choose “Ingredient Check score: High to Low” or “Price per …: Low to High”.',
          'sortedEmptyBodyStore', 'On a $1 grocery search, use the “Ingredient Check sort” button on the page and choose “Ingredient Check score: High to Low” or “Price per …: Low to High”.')));
        ui.status.textContent = '';
      } else {
        // The Amazon tab sends the first listings within a second or two. If nothing has come, say so
        // rather than leaving an empty panel.
        const started = Number(saved && saved.t) || Date.now();
        const waitMs = Math.max(0, 12000 - (Date.now() - started));
        ui.stallTimer = setTimeout(() => {
          if (!saved || !saved.loading || (saved.items || []).length) return;
          ui.empty.append(node('p', '', said('sortedStalled', 'Nothing has arrived from the Amazon tab yet. Refresh the Amazon results page (after reloading the extension, old tabs lose their connection to it) and choose the option again.',
            'sortedStalledStore', 'Nothing has arrived from the $1 tab yet. Refresh the $1 results page (after reloading the extension, old tabs lose their connection to it) and choose the option again.')));
        }, waitMs);
      }
      return;
    }
    paintUnit(items);
    const filters = Object.fromEntries(Object.entries(ui.filters).map(([key, { input }]) => [key, input.type === 'checkbox' ? input.checked : input.value]));
    filters.unknown = filters.includeUnknown ? 'include' : 'exclude';
    filters.warningProfile = currentWarningProfile;
    if (!canRankScores()) filters.minScore = '';
    if (comparisonOnly()) { filters.complete = false; filters.noMatches = false; }
    const eligible = items.filter(product =>
      (!filters.requireUnit || !unitEnabled() || U.priceIn(product, family()) != null) &&
      (!AIR.db.shopping || AIR.db.shopping.matches(product, filters)));
    const ranked = R.rank(eligible, current, { unitEnabled: unitEnabled(), family: family(), healthEnabled: canRankScores() });
    const paretoKeys = new Set(!comparisonOnly() && unitEnabled() && eligible.length >= 2 && typeof R.paretoFront === 'function'
      ? R.paretoFront(eligible, { family: family() }).map(p => p.asin || p.url) : []);
    const summary = filtering ? t('filterCount', '$1 of $2 products match.', eligible.length, items.length) : '';
    if (ui.filterCount.textContent !== summary) ui.filterCount.textContent = summary;
    const multi = R.FACTORS.filter(f => current[f] > 0).length > 1;
    ui.subtitle.textContent = noScores && !saved?.priceOnly ? t('sortedNoScores', 'No scores available · comparing prices and ratings') : saved?.priceOnly ? t('sortedSubtitlePriceOnly', '$1 listings · price comparison only; no ingredient lookups', items.length) : loading
      ? t('sortedSubtitleLoading', '$1 listings so far · still loading', items.length)
      : t('sortedSubtitleDone', '$1 listings · scored on your computer with your settings', items.length);
    const shown = new Set();
    // In place: a listing already in the right position is not touched, and the others are moved,
    // not rebuilt. Detaching and re-attaching all 500 cost more than everything else put together.
    let at = ui.list.firstElementChild;
    ranked.forEach(({ product, match, missing }, index) => {
      const view = viewFor(product);
      const key = product.asin || product.url;
      shown.add(key);
      const rankText = `${index + 1}.`;
      if (view.rank.textContent !== rankText) view.rank.textContent = rankText;
      view.bestValue.hidden = !paretoKeys.has(key);
      const matchText = multi ? t('sortedMatch', 'Match $1', match) : '';
      if (view.match.textContent !== matchText) view.match.textContent = matchText;
      view.match.hidden = !multi;
      const missingText = missing.map(f => MISSING_TEXT[f]()).join(', ');
      if (view.missing.textContent !== missingText) view.missing.textContent = missingText;
      view.missing.hidden = !missing.length;
      const topSwap = (!comparisonOnly() && typeof product.score === 'number' && product.score < 60 && AIR.db.shopping?.cleanerSwaps)
        ? AIR.db.shopping.cleanerSwaps(product, eligible, { minGain: 15, limit: 1, family: family() })[0] : null;
      const nextSwapKey = topSwap ? JSON.stringify([topSwap.product.url, topSwap.product.title, topSwap.scoreDelta]) : '';
      if (view.swapKey !== nextSwapKey) {
        view.swapKey = nextSwapKey;
        view.swap.textContent = '';
        if (topSwap) {
          const title = (topSwap.product.title || `${scope().name} listing`).slice(0, 72);
          const swapLabel = t('sortedCleanerSwap', 'Cleaner swap (+$1 pts): $2', topSwap.scoreDelta, title);
          if (topSwap.product.url) {
            const link = node('a', '', swapLabel);
            link.href = topSwap.product.url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            view.swap.append(link);
          } else view.swap.textContent = swapLabel;
          view.swap.hidden = false;
        } else view.swap.hidden = true;
      }
      if (at === view.article) at = at.nextElementSibling;
      else ui.list.insertBefore(view.article, at);
    });
    // Whatever is left after the last ranked listing is gone from the list.
    while (at) { const next = at.nextElementSibling; at.remove(); at = next; }
    for (const key of [...views.keys()]) if (!shown.has(key)) views.delete(key);
  }

  async function load() {
    let got;
    try { got = await chrome.storage.session.get(['sortedResults', 'sortWeights', 'sortUnit']); } catch (e) { got = {}; }
    if (AIR.db.shopping) { const version = warningVersion, raw = await chrome.storage.local.get(['allergens', 'diets', 'avoidList', 'weights']); if (version === warningVersion) currentWarningProfile = AIR.db.shopping.warningProfile(raw); }
    saved = got.sortedResults || null;
    unitChoice = R.sanitizeUnitChoice(got.sortUnit);
    paintUnit();
    weights = R.sanitizeWeights(got.sortWeights || R.presetFor(saved && saved.mode), { unitEnabled: unitEnabled(), healthEnabled: !saved?.priceOnly });
    paintSliders();
    renderList();
  }

  let viewPort, viewClosed = false;
  function connectView() {
    if (viewPort || viewClosed || (isPanel && document.visibilityState === 'hidden')) return;
    // The port tells the worker a list is open and showing. When the worker stops (after 30 idle seconds) the
    // port goes with it and is left down: reconnecting on a timer started the worker again every 31 seconds for
    // as long as the list was open. A worker that needs to know asks (onViewQuestion below), and the page
    // reconnects then.
    try { const port = chrome.runtime.connect({name:'sorted-view'}); viewPort=port; port.onDisconnect.addListener(() => { if (viewPort === port) viewPort=null; }); } catch { /* test environments without ports */ }
  }
  // From this extension's worker only (a message from a tab's content script carries sender.tab).
  function onViewQuestion(msg, sender, reply) {
    if (!msg || msg.target !== 'sorted-view' || msg.type !== 'viewOpen' || sender?.id !== chrome.runtime.id || sender.tab) return false;
    if (viewClosed || (isPanel && document.visibilityState === 'hidden')) return false;
    connectView();
    reply({ view: 'open' });
    return false;
  }
  chrome.runtime.onMessage?.addListener(onViewQuestion);
  function disconnectView() { viewClosed=true; const port=viewPort; viewPort=null; port?.disconnect(); }
  window.addEventListener('pagehide', disconnectView);
  window.addEventListener('pageshow', () => { if (viewClosed) { viewClosed=false; connectView(); } });
  document.addEventListener('visibilitychange', () => {
    if (!isPanel) return;
    if (document.visibilityState === 'hidden') disconnectView();
    else { viewClosed=false; connectView(); }
  });
  connectView();
  build();
  // New listings (or a new choice in Amazon's menu) while this page is open.
  try {
    // A new score palette while the list is open: the chips are painted again under it.
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.palette) { AIR.db.theme.use({ ...AIR.db.theme.state, palette: changes.palette.newValue }); document.documentElement.dataset.airPalette = AIR.db.theme.state.palette; scheduleRender(); }
      if (area === 'local' && ['allergens', 'diets', 'avoidList', 'weights'].some(k => changes[k]) && AIR.db.shopping) {
        currentWarningProfile = 'pending'; scheduleRender();
        const version = ++warningVersion;
        chrome.storage.local.get(['allergens', 'diets', 'avoidList', 'weights']).then(raw => { if (version === warningVersion) { currentWarningProfile = AIR.db.shopping.warningProfile(raw); scheduleRender(); } }).catch(() => {});
      }
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'session') return;
      if (changes.sortedResults) saved = changes.sortedResults.newValue || null;
      if (changes.sortUnit) unitChoice = R.sanitizeUnitChoice(changes.sortUnit.newValue);
      if (changes.sortWeights && JSON.stringify(changes.sortWeights.newValue) !== lastSaved) {
        weights = R.sanitizeWeights(changes.sortWeights.newValue, { unitEnabled: unitEnabled(), healthEnabled: !saved?.priceOnly });
      }
      if (changes.sortedResults || changes.sortWeights || changes.sortUnit) { paintUnit(); paintSliders(); scheduleRender(); }
    });
  } catch (e) { /* not an extension page */ }
  load().catch(() => renderList());
})();
