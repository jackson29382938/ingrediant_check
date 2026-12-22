import { createHash, randomBytes } from 'node:crypto';
import { del } from '@vercel/blob';
import {
  generateRegistrationOptions, generateAuthenticationOptions,
  verifyRegistrationResponse, verifyAuthenticationResponse
} from '@simplewebauthn/server';
import { accept, hash, origin, read, write } from '../backend.js';

const rpID = new URL(origin).hostname;
const challengeName = '__Host-ic-challenge';
const sessionName = '__Host-ic-session';
const random = () => randomBytes(32).toString('base64url');
const cookie = (name, value, age) => name + '=' + value +
  '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + age;
const file = id => 'accounts/' + id + '.json';
const accountId = id => createHash('sha256').update(id).digest('base64url');
const publicData = account => ({ signedIn: true, items: account.items });

async function begin(res, kind) {
  const options = kind === 'register'
    ? await generateRegistrationOptions({
      rpName: 'Ingredient Check', rpID, userName: 'Shopper ' + random().slice(0, 6),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' }
    })
    : await generateAuthenticationOptions({ rpID, userVerification: 'required' });
  const challenge = [kind, Date.now(), options.challenge].join('.');
  res.setHeader('Set-Cookie', cookie(challengeName, challenge + '.' + hash(challenge), 180));
  return res.json(options);
}

async function finish(res, kind, response, challenge = '') {
  const [action, issued, nonce, mac] = challenge.split('.');
  res.setHeader('Set-Cookie', cookie(challengeName, '', 0));
  if (action !== kind || !nonce || !mac || hash([action, issued, nonce].join('.')) !== mac ||
      Date.now() - Number(issued) > 180000 || !/^[\w-]{1,1400}$/.test(response?.id || '')) {
    return res.status(401).end();
  }
  const check = { response, expectedChallenge: nonce, expectedOrigin: origin,
    expectedRPID: rpID, requireUserVerification: true };
  let account, etag;
  if (kind === 'register') {
    const result = await verifyRegistrationResponse(check);
    if (!result.verified) return res.status(401).end();
    const { credential } = result.registrationInfo;
    if (credential.id !== response.id) return res.status(401).end();
    account = { credential: { id: credential.id, counter: credential.counter,
      publicKey: Buffer.from(credential.publicKey).toString('base64url') }, items: [] };
  } else {
    ({ value: account, etag } = await read(file(accountId(response.id))));
    if (!account || Number(issued) <= account.lastChallenge) return res.status(401).end();
    const credential = { ...account.credential, publicKey: Buffer.from(account.credential.publicKey, 'base64url') };
    const result = await verifyAuthenticationResponse({ ...check, credential });
    if (!result.verified) return res.status(401).end();
    account.credential.counter = result.authenticationInfo.newCounter;
  }
  const id = accountId(account.credential.id);
  const token = random();
  account.session = hash(token);
  account.expires = Date.now() + 86400000;
  account.lastChallenge = Number(issued);
  await write(file(id), account, etag);
  res.setHeader('Set-Cookie', [cookie(challengeName, '', 0), cookie(sessionName, id + '.' + token, 86400)]);
  return res.json(publicData(account));
}

export default async function handler(req, res) {
  const denied = accept(req, res);
  if (denied) return res.status(denied).end();
  const { action, kind, response, name, score, itemId } = req.body;
  try {
    if (kind === 'register' || kind === 'login') {
      if (action === 'begin') return await begin(res, kind);
      if (action === 'finish') return await finish(res, kind, response, req.cookies[challengeName]);
    }

    const [id, token] = (req.cookies[sessionName] || '').split('.');
    const { value: account, etag } = /^[\w-]{43}$/.test(id) && token ? await read(file(id)) : {};
    if (!account || account.session !== hash(token) || account.expires <= Date.now()) {
      return action === 'status' ? res.json({ signedIn: false }) : res.status(401).end();
    }
    if (action === 'status') return res.json(publicData(account));
    if (action === 'delete' || action === 'logout') {
      if (action === 'delete') await del(file(id), { ifMatch: etag });
      else {
        delete account.session;
        await write(file(id), account, etag);
      }
      res.setHeader('Set-Cookie', cookie(sessionName, '', 0));
      return res.json({ signedIn: false });
    }
    if (action === 'save' && typeof name === 'string' && name.trim() && name.length <= 48 &&
        Number.isInteger(score) && score >= 0 && score <= 100 && account.items.length < 30) {
      account.items.unshift({ id: random(), name: name.trim(), score });
    } else if (action === 'remove' && account.items.some(item => item.id === itemId)) {
      account.items = account.items.filter(item => item.id !== itemId);
    } else return res.status(400).end();
    await write(file(id), account, etag);
    return res.json(publicData(account));
  } catch (e) {
    return res.status(/precondition/i.test(e.message) ? 409 : 400).end();
  }
}
