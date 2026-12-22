const { test } = require('node:test');
const assert = require('node:assert/strict');

test('live checks separate page reachability from identity and scoring', async () => {
  const { liveCheckOutcomes } = await import('../scripts/live-check-outcomes.mjs');
  const route = /\/ip\/(?:[^/]+\/)?(\d+)\/?$/;
  const product = { url: 'https://walmart.com/ip/12345678', finalUrl: 'https://www.walmart.com/ip/oats/12345678', status: 200 };
  assert.deepEqual(liveCheckOutcomes('product', { ...product, panel: { state: 'fail' } }, route), {
    transport: 'reachable', identity: 'matched', extraction: 'unverified', scoring: 'unscored',
    warnings: 'not-checked', sorting: 'not-checked', ok: false,
  });
  assert.equal(liveCheckOutcomes('product', { ...product, panel: { state: 'scored' } }, route).ok, true);
  assert.equal(liveCheckOutcomes('product', { ...product, finalUrl: product.finalUrl.replace('12345678', '92345678'), panel: { state: 'scored' } }, route).identity, 'mismatch');
  assert.equal(liveCheckOutcomes('product', { ...product, challenge: true }, route).transport, 'blocked');
  assert.equal(liveCheckOutcomes('product', { ...product, transportFailure: true }, route).transport, 'unavailable');

  assert.equal(liveCheckOutcomes('product', { status: 200, finalUrl: 'https://www.amazon.com/checkpoint/continue' }).transport, 'blocked');
  const search = { url: 'https://www.walmart.com/search?q=oats', finalUrl: 'https://www.walmart.com/search/?q=oats', status: 200, badges: 20 };
  assert.equal(liveCheckOutcomes('search', search).ok, false, 'status badges do not count as scores');
  assert.equal(liveCheckOutcomes('search', { ...search, numericBadges: 1 }).ok, true);
  assert.equal(liveCheckOutcomes('search', { ...search, finalUrl: 'https://www.walmart.com/', numericBadges: 1 }).ok, false);
});

test('expanded live checks require visible ratings and distinguish empty carts', async () => {
  const { liveCheckOutcomes } = await import('../scripts/live-check-outcomes.mjs');
  const product = 'https://www.target.com/p/-/A-85793926';
  const entry = { url: product, finalUrl: product, status: 200 };
  const route = /\/p\/.*A-(\d+)\/?$/;
  assert.equal(liveCheckOutcomes('product', { ...entry, panel: { state: 'scored', visible: false } }, route).ok, false);
  assert.equal(liveCheckOutcomes('product', { ...entry, panel: { state: 'not-food' } }, route).scoring, 'not-food');
  const cart = { url: 'https://www.target.com/cart', finalUrl: 'https://www.target.com/cart', status: 200, badges: 0, numericBadges: 0 };
  assert.equal(liveCheckOutcomes('cart', cart, route).scoring, 'no-cart-rating-observed');
  assert.equal(liveCheckOutcomes('cart', { ...cart, badges: 1, numericBadges: 1 }, route).ok, true);
});
