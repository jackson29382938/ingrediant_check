import { questions } from './choices.js';

const preference = 'ic-counts-v1';
const consent = document.querySelector('#counts');
const feedback = document.querySelector('#feedback');
const controls = document.querySelector('#questions');

async function send(data) {
  const response = await fetch('/api/metrics', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error('Could not send');
}

function track(event) {
  try {
    if (localStorage.getItem(preference) === 'yes') send({ event }).catch(() => {});
  } catch { /* Private browsing can disable storage. */ }
}
window.addEventListener('ic-count', e => track(e.detail));
track(location.pathname.slice(1) || 'home');
for (const link of document.querySelectorAll('[data-download]')) {
  link.addEventListener('click', () => track(link.dataset.download));
}
if (consent) {
  try { consent.checked = localStorage.getItem(preference) === 'yes'; } catch { consent.disabled = true; }
  consent.onchange = () => {
    try {
      if (consent.checked) {
        localStorage.setItem(preference, 'yes');
        track('optIn');
      } else localStorage.removeItem(preference);
    } catch { consent.checked = false; consent.disabled = true; }
  };
}
if (feedback) {
  for (const [name, [prompt, ...answers]] of Object.entries(questions)) {
    const label = document.createElement('label');
    const select = document.createElement('select');
    label.textContent = prompt;
    select.name = name;
    select.add(new Option('Skip', ''));
    for (const answer of answers) select.add(new Option(answer, answer));
    label.append(select);
    controls.append(label);
  }
  feedback.onsubmit = async e => {
    e.preventDefault();
    const answers = Object.fromEntries([...new FormData(feedback)].filter(([, v]) => v));
    const message = document.querySelector('#thanks');
    if (!Object.keys(answers).length) {
      message.textContent = 'Choose at least one answer.';
      return;
    }
    const submit = feedback.querySelector('button');
    submit.disabled = true;
    try {
      await send({ answers });
      feedback.reset();
      message.textContent = 'Thanks! Your answers have been counted.';
    } catch {
      message.textContent = 'Could not submit your answers. Please try again.';
      submit.disabled = false;
    }
  };
}
