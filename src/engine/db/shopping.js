// Local shopping evidence and durable shortlists. Scores are always recomputed from saved inputs.
(function(root) {
  const PREFIX = 'savedProduct:', MAX = 200;
  // eslint-disable-next-line no-control-regex
  const text = (v, max = 200) => typeof v === 'string' ? v.replace(/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, max).trim() : '';
  function sourceRecordDate(value, now = Date.now()) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const stamp = Date.parse(value);
    return Number.isFinite(stamp) && stamp <= now && new Date(stamp).toISOString().slice(0, 10) === value ? value : '';
  }
  function warningProfile(raw = {}) {
    const ids = values => [...new Set((Array.isArray(values) ? values : []).filter(v => typeof v === 'string').map(v => text(v, 120).toLowerCase()))].sort();
    const avoid = root.AIR.db.prefs?.sanitizeAvoidList(raw.avoidList) || raw.avoidList;
    return JSON.stringify([ids(raw.allergens), ids(raw.diets), ids(avoid), Number.isFinite(raw.weights?.allergens) ? raw.weights.allergens : 1, Number.isFinite(raw.weights?.avoidList) ? raw.weights.avoidList : 1]);
  }
  function cleanInput(raw, { keepRatings = false } = {}) {
    if (!raw || typeof raw !== 'object' || !text(raw.ingredients_text, 6000)) return null;
    if (raw.ingredients_text.length > 6000 || (typeof raw.advisory_text === 'string' && raw.advisory_text.length > 6000)) return null;
    const out = {};
    // Preserve the exact scoring text, including line breaks and markup separators. It is
    // escaped by the score panel and rendered as text elsewhere, never inserted as raw HTML.
    for (const [key, max] of Object.entries({ name: 250, ingredients_text: 6000, advisory_text: 6000, labels: 3000, certifications: 500, supplement_facts: 3000, category: 30 })) if (typeof raw[key] === 'string') out[key] = raw[key].slice(0, max);
    if (raw.nutrition && typeof raw.nutrition === 'object') {
      out.nutrition = {};
      for (const key of ['sodium', 'saturatedFat', 'transFat', 'sugar', 'addedSugar', 'fibre', 'protein', 'calories', 'fat', 'carbs', 'servingGrams', 'servingMl']) if (Number.isFinite(raw.nutrition[key]) && raw.nutrition[key] >= 0 && raw.nutrition[key] <= 1e9) out.nutrition[key] = raw.nutrition[key];
      if (raw.nutrition.servingSize) out.nutrition.servingSize = text(raw.nutrition.servingSize, 80);
    }
    if (raw.provenanceRecord && typeof raw.provenanceRecord === 'object') out.provenanceRecord = { certifications: text(raw.provenanceRecord.certifications, 500), source: text(raw.provenanceRecord.source, 120), producerRegistry: { certifications: text(raw.provenanceRecord.producerRegistry?.certifications, 500) } };
    if (keepRatings && raw.aiRatings && root.AIR.db.aiRatings) {
      const ratings = root.AIR.db.aiRatings.sanitize(raw.aiRatings);
      if (Object.keys(ratings).length) out.aiRatings = ratings;
    }
    return out;
  }
  function evidence(result, meta = {}) {
    const source = text(meta.source || meta.via, 60);
    const date = source === 'usda-fdc' && sourceRecordDate(meta.sourceRecordDate);
    return {
      coverage: Number.isFinite(result?.coverage) ? Math.max(0, Math.min(1, result.coverage)) : null,
      source, capturedAt: Number.isFinite(meta.capturedAt) && meta.capturedAt > 0 && meta.capturedAt <= Date.now() ? meta.capturedAt : null,
      ...(date ? { sourceRecordDate: date } : {}),
      readable: result?.readable === true,
      warningProfile: meta.prefs ? warningProfile(meta.prefs) : typeof meta.warningProfile === 'string' && meta.warningProfile.length <= 10000 ? meta.warningProfile : null,
      missing: (result?.nutritionAssessment || []).filter(f => f.status !== 'assessed').map(f => text(f.label, 80)).slice(0, 12),
      assessed: (result?.nutritionAssessment || []).filter(f => f.status === 'assessed').map(f => text(f.category, 40)).slice(0, 12),
      flags: (result?.flags || []).slice(0, 30).map(f => ({ label: text(f.label), kind: text(f.kind, 30), evidence: text(f.evidence, 30), ingredient: text(f.ingredient) })),
    };
  }
  function cleanEvidence(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return evidence({ coverage: raw.coverage, readable: raw.readable, flags: Array.isArray(raw.flags) ? raw.flags : [], nutritionAssessment: [
      ...(Array.isArray(raw.assessed) ? raw.assessed : []).slice(0, 12).map(category => ({ category, status: 'assessed' })),
      ...(Array.isArray(raw.missing) ? raw.missing : []).slice(0, 12).map(label => ({ label, status: 'unavailable' })),
    ] }, raw);
  }
  function sourceLabel(source) {
    if (source === 'label-ai') return 'AI transcription of a product photo';
    return /ocr/.test(source) ? 'Label photo' : /^(?:open-food-facts|usda-fdc)$/.test(source) ? 'Barcode database' : /manual|paste/.test(source) ? 'Entered label' : source ? 'Product page' : 'Source not recorded';
  }
  function describe(raw, t = (_key, fallback) => fallback) {
    const ev = cleanEvidence(raw); if (!ev) return t('evidenceUnknown', 'Evidence not recorded');
    const source = ev.source === 'label-ai' ? t('srcAiPhoto', 'AI transcription of a product photo') : /ocr/.test(ev.source) ? t('srcShortOcr', 'Label photo') : ev.source === 'usda-fdc' ? t('srcShortUsda', 'USDA FoodData Central') : ev.source === 'open-food-facts' ? t('srcShortBarcode', 'Open Food Facts') : /manual|paste/.test(ev.source) ? t('evidenceEntered', 'Entered label') : ev.source ? t('srcShortPage', 'Product page') : t('evidenceUnknown', 'Evidence not recorded');
    const date = ev.sourceRecordDate;
    const dated = date && new Date(date).toLocaleDateString(undefined, { timeZone: 'UTC' });
    const captured = ev.capturedAt && new Date(ev.capturedAt).toLocaleDateString();
    // Flag labels over 730 days old even if they were just downloaded.
    const olderRecord = date && Date.now() - Date.parse(date) > 730 * 86400000;
    return [source,
      date ? t('evidenceSourceRecordDate', `USDA record dated ${dated}`, dated) : '',
      olderRecord ? t('evidenceOlderSourceRecord', 'Older database record. Compare with the package.') : '',
      ev.coverage !== null && ev.coverage < 0.7 ? t('evidencePartial', 'Partial reading') : '',
      ev.missing.length ? t('evidenceMissing', 'Missing selected nutrition data') : '',
      date && captured ? t('evidenceCapturedDate', `Captured ${captured}`, captured) : captured,
    ].filter(Boolean).join(' · ');
  }
  function warningLabel(type, t = (_key, fallback) => fallback) {
    const labels = { ingredient: ['warningEvidence_ingredient', 'Ingredient detected'], contains: ['warningEvidence_contains', 'Contains statement'], 'cross-contact': ['warningEvidence_crossContact', 'May contain / shared facility'], advisory: ['warningEvidence_advisory', 'Label advisory'] };
    return labels[type] ? t(...labels[type]) : '';
  }
  const normalizeTitle = value => String(value || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  function titleMatches(title, query, exact) {
    const text = normalizeTitle(title);
    const input = normalizeTitle(query);
    const quoted = /^["“](.*)["”]$/.exec(input);
    if (!exact && !quoted) return input.split(' ').every(word => text.includes(word));
    const phrase = quoted ? quoted[1].trim() : input;
    if (!phrase) return true;
    // Literal, whole phrase: PA6 should not match PA612. Keep punctuation such as PLA+.
    const word = /[\p{L}\p{N}\p{M}]/u;
    for (let i = text.indexOf(phrase); i >= 0; i = text.indexOf(phrase, i + 1)) {
      if ((!i || !word.test(text[i - 1])) && !word.test(text[i + phrase.length] || '')) return true;
    }
    return false;
  }
  function matches(product, filters = {}) {
    if (filters.hideSponsored && product.sponsored) return false;
    if (filters.query && !titleMatches(product.title, filters.query, filters.exact)) return false;
    if (filters.maxPrice !== '' && filters.maxPrice != null && (!Number.isFinite(product.listingPrice) || product.listingPrice > Number(filters.maxPrice))) return false;
    if (filters.minScore !== '' && filters.minScore != null && (!Number.isFinite(product.score) || product.score < Number(filters.minScore))) return false;
    const ev = cleanEvidence(product.evidence);
    if (filters.complete && (!ev?.readable || ev.coverage === null || ev.coverage < 0.7 || ev.missing.length)) return false;
    const choicesMatch = ev && (!filters.warningProfile || ev.warningProfile === filters.warningProfile);
    const warningsKnown = choicesMatch && ev.readable && ev.coverage === 1 && !['label-ocr', 'ocr', 'label-ai'].includes(ev.source);
    if (filters.noMatches && ((choicesMatch && ev.flags.length > 0) || (!warningsKnown && filters.unknown !== 'include'))) return false;
    return true;
  }
  function cleanSaved(raw) {
    const input = cleanInput(raw?.input, { keepRatings: true });
    if (!input || !/^(?:product:[a-z0-9.-]+:[A-Z0-9_-]{5,40}|label:[a-f0-9-]{10,40})$/i.test(raw?.id || '')) return null;
    let url = '';
    try { const u = new URL(raw.url); if (u.protocol === 'https:' && !u.username && !u.password && root.AIR.stores?.storeForHost(u.hostname)) { u.search = ''; u.hash = ''; u.pathname = u.pathname.replace(/\/ref=[^/]*.*$/, ''); url = u.href; } } catch { /* a standalone label has no retailer URL */ }
    const source = text(raw.source, 60);
    const date = source === 'usda-fdc' && sourceRecordDate(raw.sourceRecordDate);
    return { id: raw.id, input, name: text(raw.name || input.name, 250) || 'Saved label', list: text(raw.list, 60) || 'Shopping list', url,
      source, ...(date ? { sourceRecordDate: date } : {}), capturedAt: Number.isFinite(raw.capturedAt) && raw.capturedAt > 0 && raw.capturedAt <= Date.now() ? raw.capturedAt : null,
      savedAt: Number.isFinite(raw.savedAt) && raw.savedAt > 0 ? Math.min(Date.now(), raw.savedAt) : Date.now(),
      savedScore: Number.isFinite(raw.savedScore) && raw.savedScore >= 0 && raw.savedScore <= 100 ? raw.savedScore : null };
  }
  async function list(area) {
    const keys = typeof area.getKeys === 'function' ? await area.getKeys() : Object.keys(await area.get(null));
    const selected = new Set(keys.filter(k => k.startsWith(PREFIX)));
    if (!selected.size) return [];
    const rows = await area.get([...selected]);
    return Object.entries(rows).flatMap(([key, value]) => {
      const row = selected.has(key) && cleanSaved(value);
      return row && key === PREFIX + row.id ? [row] : [];
    }).sort((a, b) => b.savedAt - a.savedAt || a.id.localeCompare(b.id));
  }
  let shortlistWrite = Promise.resolve();
  function write(area, rows, removeId) {
    const run = shortlistWrite.then(async () => {
      if (removeId) {
        const existing = await list(area);
        if (existing.some(row => row.id === removeId)) await area.remove(PREFIX + removeId);
        return { ok: true };
      }
      if (!Array.isArray(rows) || !rows.length || rows.length > 2) return { ok: false, reason: 'invalid-saved-label' };
      const cleaned = rows.map(cleanSaved);
      if (cleaned.some(row => !row)) return { ok: false, reason: 'invalid-saved-label' };
      const updates = Object.fromEntries(cleaned.map(row => [PREFIX + row.id, row]));
      const existing = new Set((await list(area)).map(row => PREFIX + row.id));
      const newCount = Object.keys(updates).filter(key => !existing.has(key)).length;
      if (newCount && existing.size + newCount > MAX) return { ok: false, reason: 'shortlist-full' };
      await area.set(updates);
      return { ok: true };
    });
    shortlistWrite = run.catch(() => {});
    return run;
  }
  async function save(rows) {
    const response = await chrome.runtime.sendMessage({ type: 'shortlistSave', rows });
    if (!response?.ok) throw new Error(response?.reason || 'save-failed');
  }
  function saveError(error, t) {
    return error?.message === 'shortlist-full'
      ? t('shortlistFull', 'The shopping lists are full (200 products). Remove an entry before adding another.')
      : t('saveFailed', 'Could not save — try again');
  }
  function offerSave(shadow, raw) {
    if (!cleanSaved(raw)) return;
    const t = (key, fallback) => { try { return chrome.i18n.getMessage(key) || fallback; } catch { return fallback; } };
    for (const box of shadow.querySelectorAll('.actions, .foot')) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'copy save-product'; button.textContent = t('saveProduct', 'Save product'); box.append(button);
      button.addEventListener('click', async () => {
        button.disabled = true;
        try { await save([raw]); button.textContent = t('savedProduct', 'Saved'); }
        catch (error) { button.disabled = false; button.textContent = saveError(error, t); }
      });
    }
  }
  function cleanerSwaps(target, candidates, { minGain = 10, limit = 3, family } = {}) {
    if (!Number.isFinite(target?.score) || !Array.isArray(candidates) || !candidates.length) return [];
    const targetKey = target.asin || target.url || '';
    const targetCat = target.category || 'food';
    const targetStyle = target.ratingStyle || 'food';
    const U = root.AIR.db?.unitPrice;
    const unitOf = item => {
      const price = family ? U?.priceIn(item, family) : item.unitKind === target.unitKind ? item.unitPrice : null;
      return Number.isFinite(price) && price > 0 ? price : null;
    };
    const targetUnit = unitOf(target);
    const out = [];
    for (const c of candidates) {
      if (!Number.isFinite(c?.score)) continue;
      const key = c.asin || c.url || '';
      if (key && key === targetKey) continue;
      if ((c.category || 'food') !== targetCat || (c.ratingStyle || 'food') !== targetStyle) continue;
      const scoreDelta = Math.round(c.score - target.score);
      if (scoreDelta < minGain) continue;
      const candUnit = unitOf(c);
      const unitPriceDelta = (targetUnit != null && candUnit != null) ? Number((candUnit - targetUnit).toFixed(4)) : null;
      out.push({ product: c, scoreDelta, unitPriceDelta, _unit: candUnit });
    }
    out.sort((a, b) => (b.product.score - a.product.score)
      || ((a._unit ?? Infinity) - (b._unit ?? Infinity))
      || ((a.product.listingPrice ?? Infinity) - (b.product.listingPrice ?? Infinity))
      || String(a.product.title || '').localeCompare(String(b.product.title || '')));
    return out.slice(0, Math.max(0, limit)).map(({ product, scoreDelta, unitPriceDelta }) => ({ product, scoreDelta, unitPriceDelta }));
  }
  function csvCell(value) {
    const raw = String(value ?? '').replace(/[\r\n\t]+/g, ' ');
    const safe = /^[\s\p{Cc}\p{Cf}]*[=+\-@]/u.test(raw.normalize('NFKC')) ? `'${raw}` : raw;
    return /[",]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  }
  function toCsv(rows, scoreFn) {
    const header = ['List', 'Name', 'Score', 'Verdict', 'Source', 'Source date', 'Warning matches', 'URL'];
    const lines = [header.map(csvCell).join(',')];
    for (const row of rows) {
      const result = scoreFn(row.input);
      const assessed = result?.readable === true && Number.isFinite(result.score);
      const warnings = (result?.flags || []).map(f => f.label).join('; ');
      lines.push([row.list, row.name, assessed ? result.score : '', assessed ? result.verdict : '',
        sourceLabel(row.source), row.sourceRecordDate, warnings, row.url].map(csvCell).join(','));
    }
    return lines.join('\r\n') + '\r\n';
  }
  const api = { evidence, cleanEvidence, describe, warningLabel, warningProfile, sourceLabel, sourceRecordDate, matches, cleanerSwaps, cleanInput, cleanSaved, list, write, save, saveError, offerSave, toCsv, PREFIX, MAX };
  root.AIR = root.AIR || {}; root.AIR.db = root.AIR.db || {}; root.AIR.db.shopping = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
