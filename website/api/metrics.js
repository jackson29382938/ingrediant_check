import { accept, read, write } from '../backend.js';
import { events, questions } from '../choices.js';

function counters(body) {
  if (Object.keys(body).length !== 1) return;
  if (events.includes(body.event)) return ['event/' + body.event];
  if (!body.answers || typeof body.answers !== 'object') return;
  const keys = ['responses'];
  for (const [name, answer] of Object.entries(body.answers)) {
    if (!Object.hasOwn(questions, name) || !questions[name].slice(1).includes(answer)) return;
    keys.push(name + '/' + answer);
  }
  return keys.length > 1 ? keys : null;
}

export default async function metrics(req, res) {
  const denied = accept(req, res);
  if (denied) return res.status(denied).end();
  const keys = counters(req.body);
  if (!keys) return res.status(400).end();
  const path = 'counts/' + new Date().toISOString().slice(0, 10) + '.json';
  // Conditional writes keep concurrent clicks from replacing one another.
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const { value = {}, etag } = await read(path);
      for (const key of keys) value[key] = (value[key] || 0) + 1;
      await write(path, value, etag);
      return res.status(204).end();
    } catch (e) {
      if (!/precondition|already exists/i.test(e.message)) break;
    }
  }
  return res.status(503).end();
}
