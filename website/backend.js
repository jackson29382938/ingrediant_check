import { get, put } from '@vercel/blob';
import { createHmac } from 'node:crypto';

export const origin = process.env.VERCEL ? 'https://ingrediantcheck-website.vercel.app' : 'http://localhost:4173';
export const hash = text => createHmac('sha256', process.env.IC_AUTH_SECRET).update(text).digest('base64url');

// Limit bursts per function instance. Never persist network identifiers.
const requests = new Map();
export function accept(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST' || req.headers.origin !== origin ||
      req.headers['content-type'] !== 'application/json' ||
      !req.body || JSON.stringify(req.body).length > 16384) return 403;
  if (!process.env.IC_AUTH_SECRET || !process.env.BLOB_READ_WRITE_TOKEN) return 503;
  const key = hash(req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress || 'local');
  const minute = Math.floor(Date.now() / 60000);
  const limit = requests.get(key);
  if (limit?.minute === minute) {
    if (++limit.count > 45) return 429;
  } else {
    if (requests.size > 4096) requests.clear();
    requests.set(key, { minute, count: 1 });
  }
}

export async function read(path) {
  const data = await get(path, { access: 'private', useCache: false });
  if (!data) return {};
  return { value: await new Response(data.stream).json(), etag: data.blob.etag };
}
export function write(path, value, etag) {
  return put(path, JSON.stringify(value), {
    access: 'private', contentType: 'application/json', addRandomSuffix: false,
    ...(etag ? { ifMatch: etag } : { allowOverwrite: false })
  });
}
