#!/usr/bin/env node
// A scripted careful newcomer plays each of the nine light jobs once with real key presses (walk, turn, E): the call is answered at the asker
// (E, then the seam credits the "listen" step), then the cat walks to the thing(s) and back. Prints whether the job ended.
//   node tools/verify/jobs-newworlds-play.mjs [--only id,id]   (needs dist/, a build without .env.local)
import { openGame } from '../../scripts/playtest/game.mjs';
import { itemById } from '../../scripts/playtest/items.mjs';
import { aheadOn, bearing } from '../../scripts/playtest/players.mjs';
import { RECIPES as PC } from '../../src/jobs/places/piratecove.js';
import { RECIPES as CH } from '../../src/jobs/places/castlehill.js';
import { RECIPES as NM } from '../../src/jobs/places/nightmarket.js';

const arg = (n, f) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : f; };
const ONLY = (arg('--only', '') ?? '').split(',').filter(Boolean);
const ALL = [...PC, ...CH, ...NM];
const IDS = ['piratecove-kite', 'piratecove-shells', 'piratecove-pads', 'castlehill-flag', 'castlehill-apples', 'castlehill-pads', 'nightmarket-parcel', 'nightmarket-beads', 'nightmarket-pads'].filter((i) => !ONLY.length || ONLY.includes(i));
const results = [];

for (const id of IDS) {
  const row = ALL.find((r) => r.id === id);
  const asker = row.cast[0].at;
  const game = await openGame({ place: itemById(id).place, item: itemById(id) });
  const walkTo = async (/** @type {{x:number,z:number}} */ to, r = 1.0) => {
    for (let n = 0; n < 40; n++) {
      const st = await game.state();
      if (Math.hypot(to.x - st.cat.x, to.z - st.cat.z) < r) return true;
      const route = await game.route(to.x, to.z).catch(() => null);
      const next = (route?.length ? aheadOn([{ x: st.cat.x, z: st.cat.z }, ...route], st.cat, 3) : null) ?? to;
      const b = bearing(st.cat, st.view ?? 0, next);
      if (Math.abs(b.deg) > 8) await game.turn(b.deg > 0 ? 'right' : 'left', Math.abs(b.deg));
      await game.hold('w', Math.min(1500, Math.max(250, (b.metres / 2.4) * 1000)));
    }
    return false;
  };
  try {
    await game.press('Escape');
    const d = Math.hypot(asker.x, asker.z) || 1;
    // start 6 m away toward the origin, except where that lands inside a tree (Castle Hill pads): start due south instead
    const clear = id === 'castlehill-pads';
    await game.place(clear ? asker.x : asker.x - (asker.x / d) * 6, clear ? asker.z - 5 : asker.z - (asker.z / d) * 6);
    await walkTo(asker, 3.2);
    await game.press('e');
    console.log(`${id}: after E job ${JSON.stringify((await game.state()).job)} cat ${JSON.stringify((await game.state()).cat)} ${(await game.look()).text.join(' | ').slice(0, 140)}`);
    await game.skip(id, 0);
    await game.idle(1500);
    const s1 = row.steps[1];
    const log = [];
    if (s1.kind === 'carry') {
      const ok = await walkTo(s1.itemAt, 1.0);
      await game.press('e'); await game.idle(600);
      log.push(`at item ${ok}, carrying: ${JSON.stringify((await game.state()).job)}`);
      await walkTo(asker, 2.0);
      await game.idle(2500);
    } else if (s1.kind === 'search') {
      for (const p of s1.items) { await walkTo(p, 0.9); await game.idle(500); }
      await walkTo(asker, 2.0);
      await game.idle(2500);
    } else if (s1.kind === 'repeat') {
      await walkTo(s1.where, 4); await game.idle(7000); // she watches the pads show their order
      for (const i of s1.order) { await walkTo(s1.points[i], 0.8); await game.idle(900); }
      await game.idle(1500);
      await walkTo(asker, 2.0);
      await game.idle(2500);
    }
    const st = await game.state();
    const words = (await game.look()).text.join(' | ').slice(0, 220);
    console.log(`${id}: ${log.join('; ')} job ${JSON.stringify(st.job)} paws ${JSON.stringify(st.paws ?? '')} | ${words}`);
    results.push(id);
  } finally { await game.close(); }
}
