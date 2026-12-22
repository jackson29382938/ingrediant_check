// Run from the linked repository with npm run insights. No account data is read.
import { list } from '@vercel/blob';
import { read } from './backend.js';
import { questions, events } from './choices.js';

const days = Number(process.argv[2] || 30);
if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error('Choose 1 to 365 days.');
const since = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
const totals = {}, daily = [];
let cursor;
do {
  const page = await list({ prefix: 'counts/', cursor });
  cursor = page.cursor;
  for (const { pathname } of page.blobs) {
    const day = pathname.slice(7, 17);
    if (day < since) continue;
    const { value } = await read(pathname);
    if (!value) continue;
    for (const [key, count] of Object.entries(value)) totals[key] = (totals[key] || 0) + count;
    daily.push({ day, checks: value['event/scored'] || 0, unreadable: value['event/unreadable'] || 0,
      signups: value['event/registered'] || 0, answers: value.responses || 0 });
  }
  if (!page.hasMore) break;
} while (cursor);
console.log('Ingredient Check since ' + since + ' UTC. Counts are optional and may include repeat visits.');
if (daily.length) console.table(daily);
console.table(Object.fromEntries(events.map(event => [event, totals['event/' + event] || 0])));
console.log('Survey submissions', totals.responses || 0);
for (const [key, [prompt, ...answers]] of Object.entries(questions)) {
  const rows = answers.map(answer => ({ answer, count: totals[key + '/' + answer] || 0 }));
  if (rows.some(row => row.count)) {
    console.log(prompt);
    console.table(rows.sort((a, b) => b.count - a.count));
  }
}
