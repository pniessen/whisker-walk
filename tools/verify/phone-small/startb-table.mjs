// node startb-table.mjs : the walk-start numbers of the "option B" run (results/*-startB.json)
import { readdirSync, readFileSync } from 'node:fs';
const dir = new URL('./results/', import.meta.url);
for (const f of readdirSync(dir).filter((x) => x.includes('startB')).sort()) {
  const r = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  console.log(f.replace('-startB.json', ''), Object.entries(r.start).map(([k, v]) => `${k} ${v.total}%`).join(' | '));
}
