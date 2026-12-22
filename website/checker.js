import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

const el = id => document.getElementById(id);
const label = el('label');
const result = el('result');
const count = detail => window.dispatchEvent(new CustomEvent('ic-count', { detail }));
let currentScore;
const samples = {
  Oats: 'Whole grain rolled oats',
  Cereal: 'Corn, sugar, salt, natural flavors',
  Chips: 'Potatoes, safflower oil, salt'
};

function reset() {
  result.replaceChildren();
  currentScore = undefined;
  el('save').hidden = true;
  el('nickname').value = '';
}
function check(mode) {
  reset();
  const text = label.value.trim().replace(/^ingredients?\s*:\s*/i, '');
  if (!text) {
    result.textContent = 'Paste a food ingredient list or try a sample.';
    return;
  }
  try {
    const data = window.AIR.engine.score({ ingredients_text: text });
    if (!data.readable) {
      result.textContent = 'No score available. Check the spelling and separate food ingredients with commas.';
      count('unreadable');
      return;
    }
    currentScore = data.score;
    const badge = document.createElement('strong');
    badge.textContent = data.score + '/100';
    const description = document.createElement('div');
    description.textContent = data.verdict + ' · ' + data.parsed + (data.parsed === 1 ? ' ingredient' : ' ingredients');
    const list = document.createElement('ul');
    const line = text => {
      const item = document.createElement('li');
      item.textContent = text;
      list.append(item);
    };
    line('Processing base ' + data.base + ' · NOVA ' + data.nova);
    for (const row of [...data.good, ...data.bad]) {
      if (row.c) line((row.c > 0 ? '+' : '') + row.c + ' ' + row.why);
    }
    if (data.cap) line('Score limit from ' + data.cap);
    if (data.unrecognised.length) line('Unrecognized ingredients may affect accuracy.');
    description.append(list);
    result.append(badge, description);
    el('save').hidden = false;
    if (mode) count(mode);
  } catch {
    result.textContent = 'The checker could not load this list. Refresh the page or try a shorter list.';
  }
}
label.oninput = reset;
el('clear').onclick = () => { label.value = ''; reset(); label.focus(); };
el('rate').onclick = () => check('scored');
for (const button of document.querySelectorAll('.samples button')) {
  button.onclick = () => {
    label.value = samples[button.textContent];
    check('sample');
  };
}
check();

async function request(action, data = {}) {
  const response = await fetch('/api/account', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data })
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
function render({ signedIn, items = [] }) {
  el('guest').hidden = el('signPrompt').hidden = signedIn;
  el('member').hidden = el('bookmark').hidden = !signedIn;
  el('items').replaceChildren();
  if (signedIn && !items.length) el('items').textContent = 'No saved scores yet.';
  for (const item of items) {
    const row = document.createElement('p');
    const remove = document.createElement('button');
    remove.className = 'btn';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + item.name);
    remove.onclick = () => update('remove', { itemId: item.id });
    row.append(item.score + '/100 · ' + item.name + ' ', remove);
    el('items').append(row);
  }
}
let busy = false;
async function update(action, data) {
  if (busy) return;
  busy = true;
  const status = el('accountStatus');
  status.textContent = 'Please wait…';
  try {
    if (action === 'register' || action === 'login') {
      if (!window.PublicKeyCredential) throw new Error('unsupported');
      const optionsJSON = await request('begin', { kind: action });
      const start = action === 'register' ? startRegistration : startAuthentication;
      const response = await start({ optionsJSON });
      render(await request('finish', { kind: action, response }));
      count(action === 'register' ? 'registered' : 'signedIn');
      status.textContent = 'Signed in. Return to the checker to save a score.';
    } else {
      render(await request(action, data));
      status.textContent = ({ save: 'Score saved.', remove: 'Score removed.', delete: 'Account deleted.',
        logout: 'Signed out.' })[action] || '';
      if (action === 'save') count('saved');
    }
  } catch (error) {
    if (error.message === '401') render({ signedIn: false });
    status.textContent = error.message === 'unsupported' ? 'This browser does not support passkeys.' :
      action === 'save' ? 'Could not save. Check you are signed in and have fewer than 30 scores.' :
      action === 'login' || action === 'register' ? 'Passkey step did not finish. Use the device with your passkey or create an account.' :
      'Account unavailable. Refresh to retry. You can still check labels.';
  } finally { busy = false; }
}
for (const action of ['register', 'login', 'logout']) el(action).onclick = () => update(action);
el('delete').onclick = () => {
  if (confirm('Permanently delete this account and all saved scores?')) update('delete');
};
el('keep').onclick = () => {
  const name = el('nickname').value.trim();
  if (!name) { el('nickname').focus(); return; }
  if (Number.isInteger(currentScore)) {
    location.hash = 'account';
    update('save', { name, score: currentScore });
  }
};
update('status');
