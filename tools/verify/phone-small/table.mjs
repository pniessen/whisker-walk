// node table.mjs : prints the markdown tables for the doc from results/*.json
import { existsSync, readFileSync } from 'node:fs';
const dir = new URL('./results/', import.meta.url);
const NAMES = { start: 'Walk start, story card up', aftercard: 'After the card (goals, chip, a toast)', finds: 'A burst of finds', skilltoast: 'A skill toast', skillcard: 'A new-skill pill', job: 'A job step (job box)' };
for (const size of ['360x640', '640x360']) {
  console.log(`\n### ${size}\n\n| Moment | Place | Now | Proposal CSS | Recommended |\n|---|---|---|---|---|`);
  for (const area of ['reef', 'moon', 'farm', 'neighborhood']) {
    const f = new URL(`${area}-${size}.json`, dir);
    if (!existsSync(f)) continue;
    const r = JSON.parse(readFileSync(f, 'utf8'));
    for (const [m, label] of Object.entries(NAMES)) {
      if (!r[m]) continue;
      if (m === 'start' && !r[m].now.card) { console.log(`| Walk start, no story card | ${area} | ${r[m].now.total}% | ${r[m].proposal?.total}% | ${r[m].rec?.total}% |`); continue; }
      const c = (v) => (r[m][v] ? `${r[m][v].total}%` : '');
      console.log(`| ${label} | ${area} | ${c('now')} | ${c('proposal')} | ${c('rec')} |`);
    }
  }
}
