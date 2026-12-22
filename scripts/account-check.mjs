// Exercise the real API and browser against an isolated, conditional-write store.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier !== '@vercel/blob') return next(specifier, context);
    return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`
      export const records = new Map();
      let version = 0;
      export const get = async path => records.get(path);
      export function put(path, stream, options) {
        if (options.ifMatch !== records.get(path)?.blob.etag) throw Error('precondition');
        records.set(path, { stream, blob: { etag: String(++version) } });
      }
      export function del(path, options) {
        if (options.ifMatch !== records.get(path)?.blob.etag) throw Error('precondition');
        records.delete(path);
      }
    `) };
  }
});
const { records } = await import('@vercel/blob');
const { default: account } = await import('../website/api/account.js');
const { default: metrics } = await import('../website/api/metrics.js');
hooks.deregister();
process.env.IC_AUTH_SECRET = randomBytes(32).toString('hex');
process.env.BLOB_READ_WRITE_TOKEN = 'mock';
const base = 'http://localhost:4173';
const browser = await chromium.launch({ executablePath: process.env.HARNESS_CHROME || undefined });
try {
  const page = await browser.newPage();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', { options: {
    protocol: 'ctap2', transport: 'internal', hasResidentKey: true,
    hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true
  } });
  await page.route('**/*', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.startsWith('/api/')) {
      const headers = await req.allHeaders();
      const cookies = Object.fromEntries((headers.cookie || '').split('; ').map(pair => pair.split('=')));
      const response = { status: 200, headers: { 'content-type': 'application/json' } };
      const res = {
        status(code) { response.status = code; return this; },
        setHeader(k, v) { response.headers[k] = Array.isArray(v) ? v.join('\n') : v; },
        json(value) { response.body = JSON.stringify(value); }, end() {}
      };
      await (path === '/api/account' ? account : metrics)({
        method: req.method(), headers, cookies, body: req.postDataJSON(), socket: {}
      }, res);
      return route.fulfill(response);
    }
    const file = path === '/' ? 'index.html' : path.slice(1);
    return route.fulfill({ body: await readFile(new URL('../website/dist/' + file, import.meta.url)),
      contentType: file.endsWith('js') ? 'text/javascript' : file.endsWith('css') ? 'text/css' :
        file.endsWith('html') ? 'text/html' : 'image/webp' });
  });
  page.setDefaultTimeout(8000);
  await page.goto(base);
  if (process.env.IC_SCREENSHOT) await page.screenshot({ path: process.env.IC_SCREENSHOT });
  await page.click('#register');
  await page.waitForSelector('#member');
  await page.fill('#nickname', 'My oats');
  await page.click('#keep');
  await page.waitForSelector('#items button');
  assert(!JSON.stringify([...records]).includes('Whole grain rolled oats'));
  await page.click('#logout');
  await page.waitForSelector('#guest');
  await page.click('#login');
  await page.waitForSelector('#items button');
  assert.match(await page.textContent('#items'), /My oats/);
  await page.click('#items button');
  await page.waitForSelector('#items button', { state: 'detached' });
  page.on('dialog', dialog => dialog.accept());
  await page.click('#delete');
  await page.waitForSelector('#guest');
  assert.equal(records.size, 0);
  const send = body => page.evaluate(async body => (await fetch('/api/metrics', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
  })).status, body);
  assert.equal(await send({ event: 'scored', text: 'private' }), 400);
  assert.equal(await send({ answers: { goal: 'unknown' } }), 400);
  assert.equal(await send({ event: 'scored' }), 204);
  assert.equal(await send({ answers: { goal: 'Compare prices' } }), 204);
  assert.deepEqual(JSON.parse([...records.values()][0].stream),
    { 'event/scored': 1, 'goal/Compare prices': 1, responses: 1 });
  console.log('Passkey registration, save, sign out, sign in, remove, deletion and aggregate counts passed.');
} finally { await browser.close(); }
