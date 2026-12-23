#!/usr/bin/env node
// Pictures of the nine light jobs (Pirate Cove, Castle Hill, Night Market) from the walking cat's view: facing the asker and the thing at 8 m and 3 m.
//   node tools/verify/jobs-newworlds-walk.mjs [--out tools/verify/jobs-newworlds-pics/walk] [--only id,id]   (needs dist/, a build without .env.local)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { openGame } from '../../scripts/playtest/game.mjs';
import { itemById } from '../../scripts/playtest/items.mjs';
import { bearing } from '../../scripts/playtest/players.mjs';
import { RECIPES as PC } from '../../src/jobs/places/piratecove.js';
import { RECIPES as CH } from '../../src/jobs/places/castlehill.js';
import { RECIPES as NM } from '../../src/jobs/places/nightmarket.js';

const arg = (n, f) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : f; };
const OUT = resolve(arg('--out', 'tools/verify/jobs-newworlds-pics/walk'));
const ONLY = (arg('--only', '') ?? '').split(',').filter(Boolean);
const STARTED = process.argv.includes('--started');
const ALL = [...PC, ...CH, ...NM];
const IDS = ['piratecove-kite', 'piratecove-shells', 'piratecove-pads', 'castlehill-flag', 'castlehill-apples', 'castlehill-pads', 'nightmarket-parcel', 'nightmarket-beads', 'nightmarket-pads'].filter((i) => !ONLY.length || ONLY.includes(i));

for (const id of IDS) {
  const row = ALL.find((r) => r.id === id);
  const s0 = row.steps[0];
  const asker = s0.handoff?.at ?? s0.where;
  const targets = [['asker', asker]];
  const s1 = row.steps[1];
  const thing = s1?.itemAt ?? s1?.items?.[0] ?? s1?.pads?.[1] ?? s1?.where ?? s1?.area ?? null;
  if (thing && Math.hypot(thing.x - asker.x, thing.z - asker.z) > 2) targets.push(['thing', thing]);
  const game = await openGame({ place: itemById(id).place, item: itemById(id) });
  const dir = join(OUT + (STARTED ? '-started' : ''), id);
  mkdirSync(dir, { recursive: true });
  try {
    if (STARTED) {
      // close the story card, stand 3 m from the asker, press E: the thing appears; then the pictures of the thing are of the live job
      await game.press('Escape');
      const d = Math.hypot(asker.x, asker.z) || 1;
      await game.place(asker.x - (asker.x / d) * 3, asker.z - (asker.z / d) * 3);
      await game.press('e');
      await game.skip(id, 0); // the call is answered (the cat is put beside the asker): the thing now stands under its light
      await game.idle(2500);
      console.log(`${id} started: job ${JSON.stringify((await game.state()).job)}`);
    }
    for (const [what, at] of targets) {
      if (STARTED && what === 'asker') continue;
      for (const m of [8, 3, 1]) {
        // stand m metres from it, on the side toward the middle of the world (0,0), and face it
        const d = Math.hypot(at.x, at.z) || 1;
        const px = at.x - (at.x / d) * m, pz = at.z - (at.z / d) * m;
        await game.place(px, pz);
        for (let k = 0; k < 3; k++) { const st = await game.state(); const b = bearing(st.cat, st.view ?? 0, at); if (Math.abs(b.deg) < 4) break; await game.turn(b.deg > 0 ? 'right' : 'left', Math.abs(b.deg)); }
        for (const [tag, wait] of [['a', 0], ['b', 7000]]) {
          if (wait) await game.idle(wait);
          const st = await game.state();
          const look = await game.look();
          const f = join(dir, `${what}-${m}m-${tag}.jpg`);
          writeFileSync(f, look.jpeg);
          console.log(`${id} ${what} ${m}m ${tag}: cat ${JSON.stringify(st.cat)} job ${JSON.stringify(st.job)} ${look.text.join(' | ').slice(0, 160)}`);
        }
      }
    }
  } finally { await game.close(); }
}
