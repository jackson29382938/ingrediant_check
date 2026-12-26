// Costco preview: visible labels on the product page the reader opens. No internal API calls.
(function(root) {
  const L = root.AIR.retailerLabels;
  const matchesHost = host => /^(?:www\.)?costco\.com$/i.test(String(host || ''));
  function productId(raw) {
    try {
      const u = new URL(String(raw), 'https://www.costco.com');
      if (!/^https?:$/.test(u.protocol) || u.username || u.password || !matchesHost(u.hostname)) return '';
      return (u.pathname.match(/^\/[^/]+\.product\.(\d{5,15})\.html$/) || u.pathname.match(/^\/p\/(?:[^/]+\/)+(\d{5,15})\/?$/) || [])[1] || '';
    } catch { return ''; }
  }
  function productUrl(id, loc) {
    try {
      if (!/^\d{5,15}$/.test(String(id))) return '';
      const u = new URL(loc.href);
      if (!/^https?:$/.test(u.protocol) || u.username || u.password || !matchesHost(u.hostname)) return '';
      // Normal public GET verified this legacy route redirects to the current
      // canonical product. Preserve the exact page origin and add no tracking data.
      return `${u.origin}/product.product.${id}.html`;
    } catch { return ''; }
  }
  function productAnchor(doc) {
    return doc.querySelector('[data-testid="product-description"]') || doc.querySelector('h1');
  }
  function titleText(node) {
    if (!node?.querySelector('.air-badge')) return L.text(node);
    // Extension badges are deliberately excluded from the vendor product name.
    const collect = el => {
      if (el.nodeType === 3) return el.textContent || '';
      if (el.nodeType !== 1 || /^(?:SCRIPT|STYLE)$/i.test(el.tagName) ||
        String(el.getAttribute('class') || '').split(/\s+/).includes('air-badge')) return '';
      return Array.from(el.childNodes || []).map(collect).join(' ');
    };
    return L.clean(collect(node));
  }
  function structuredIdentityMatches(doc, id) {
    // Observed public Costco pages provide a direct Product.url declaration.
    // Its SKU is a warehouse item number, not the URL's product ID. Only the URL
    // can protect against a stale product record during client-side navigation.
    for (const node of doc.querySelectorAll('script[type="application/ld+json"]')) {
      if (node.closest('aside, footer, nav') || inRecommendations(node)) continue;
      const raw = node.textContent;
      if (!raw || raw.length > 256 * 1024) continue;
      let data;
      try { data = JSON.parse(raw); } catch { continue; }
      if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
      const types = Array.isArray(data['@type']) ? data['@type'] : [data['@type']];
      if (!types.includes('Product') || data.url == null) continue;
      if (typeof data.url !== 'string' || productId(data.url) !== id) return false;
    }
    return true;
  }
  function readProduct(doc, loc) {
    const id = productId(loc.href);
    if (!id) return { id: '', title: '', crumbs: [], ingredients: '', labelText: '', label: 'missing', nutrition: null };
    const title = L.text(doc.querySelector('[data-testid="product-description"] h1')) || L.text(doc.querySelector('h1')) ||
      L.clean(String(doc.title || '').replace(/\s*\|\s*Costco.*$/i, ''));
    const base = { id, title, crumbs: Array.from(doc.querySelectorAll('[aria-label="Breadcrumbs"] a')).map(L.text),
      ingredients: '', labelText: '', label: 'missing', nutrition: null };
    return L.sameCanonical(doc, id, productId) && structuredIdentityMatches(doc, id) ? { ...base, ...L.readLabel(doc) } : base;
  }
  function isSearchPage(loc) {
    try {
      const u = new URL(loc.href);
      return /^https?:$/.test(u.protocol) && !u.username && !u.password && matchesHost(u.hostname) && ['/s', '/CatalogSearch'].includes(u.pathname);
    } catch { return false; }
  }
  function inRecommendations(link) {
    for (let node = link; node && node.getAttribute; node = node.parentNode) {
      if (['data-testid', 'data-test', 'data-automation-id', 'aria-label', 'id'].some(attr =>
        /recommend|related[-_ ]*(?:products|items)|sponsored|recently[-_ ]?viewed|customers[-_ ]also|you[-_ ]may[-_ ]also/i.test(node.getAttribute(attr) || ''))) return true;
    }
    return false;
  }
  function searchTiles(doc) {
    const out = [], seen = new Set();
    for (const link of doc.querySelectorAll('a[href]')) {
      const id = productId(link.getAttribute('href'));
      if (!id || seen.has(id) || link.closest('header, nav, footer, aside') || inRecommendations(link)) continue;
      // Costco cards often separate their image and title links. Keep card identity
      // separate from the title anchor so a badge does not become a new grid cell.
      const tile = link.closest('[data-testid^="ProductTile"]') || link;
      // A reused/malformed card can contain links for multiple products during
      // hydration. Do not borrow one product's title or badge container for another.
      if (tile !== link && Array.from(tile.querySelectorAll('a[href]')).some(other => {
        const otherId = productId(other.getAttribute('href'));
        return otherId && otherId !== id;
      })) continue;
      const ownLinks = tile === link ? [link] : Array.from(tile.querySelectorAll('a[href]'))
        .filter(other => productId(other.getAttribute('href')) === id);
      const heading = Array.from(tile.querySelectorAll('h2, h3, [data-testid="product-title"]')).find(el => {
        const owner = el.closest('a[href]');
        return !owner || productId(owner.getAttribute('href')) === id;
      });
      // Prefer the title link over generic image/accessibility text. An unrelated
      // decorative image elsewhere in the card must never supply the product name.
      const titleLink = ownLinks.find(other => titleText(other));
      const title = titleText(heading) || titleText(titleLink) ||
        ownLinks.map(other => L.clean(other.getAttribute('aria-label'))).find(Boolean) ||
        ownLinks.map(other => L.clean(other.querySelector('img')?.getAttribute('alt'))).find(Boolean);
      if (!title || title.length > 300) continue;
      seen.add(id);
      const anchor = titleText(heading) ? heading : titleLink || tile;
      out.push({ id, title, url: (titleLink || link).getAttribute('href'), tile, el: tile, anchor, badgePlacement: anchor === tile && !titleLink ? 'corner' : 'inline' });
    }
    return out;
  }
  // A department page (/grocery-household.html, /snacks.html) lists products with the same /p/-/<name>/<id> links as a
  // search, and showed 40 of them unrated on 2026-12-02. One path segment ending in .html, never the cart.
  const isBrowsePage = loc => matchesHost(loc.hostname) && /^\/[a-z0-9][a-z0-9-]*\.html$/i.test(loc.pathname)
    && !/^\/cart\.html$/i.test(loc.pathname) && !productId(loc.href);
  const adapter = { id: 'costco', name: 'Costco', matchesHost, productId, productUrl, productAnchor,
    isProductPage: loc => !!productId(loc.href), isSearchPage, isBrowsePage,
    searchQuery: loc => { try { if (!isSearchPage(loc)) return ''; const u = new URL(loc.href); return u.searchParams.get('keyword') || u.searchParams.get('searchTerm') || ''; } catch { return ''; } },
    readProduct, labelToggle: L.labelToggle, labelName: 'Nutritional Facts', searchTiles };
  root.AIR.storeAdapters = root.AIR.storeAdapters || {}; root.AIR.storeAdapters.costco = adapter;
  if (typeof module !== 'undefined' && module.exports) module.exports = adapter;
})(typeof globalThis !== 'undefined' ? globalThis : self);
