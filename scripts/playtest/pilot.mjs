#!/usr/bin/env node
// The scripted pilot: no AI. It plays an item by the control player's own guide data (the step's goal, the game's route to it) and the
// on-screen press line, to check cheaply that every step can be reached and done before any player is paid for. It is a check of the
// harness and the game, never a player: its runs are not in any table of players. docs/playtest.md.
//   node scripts/playtest/pilot.mjs <item> [--steps 300] [--out playtest-out/pilot]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame } from './game.mjs';
import { itemById } from './items.mjs';
import { observe } from './observe.mjs';
import { aheadOn, bearing, walkTarget } from './players.mjs';

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const WALK = 2.4; // metres a second, about

/** The next point to walk to: a few metres on along the route (the guide's own), else the goal. */
export const nextPoint = (/** @type {{ x: number, z: number }} */ cat, /** @type {{ x: number, z: number }} */ goal, /** @type {{ x: number, z: number }[] | null} */ route) => (route?.length ? aheadOn([{ x: cat.x, z: cat.z }, ...route], cat, 3) : null) ?? goal;

export async function pilot(/** @type {string} */ id, { steps = 300, out = join(ROOT, 'playtest-out', 'pilot') } = {}) {
  const item = itemById(id);
  if (!item) throw new Error(`no such item ${id}`);
  const dir = join(out, id);
  mkdirSync(dir, { recursive: true });
  const game = await openGame({ place: item.place, item });
  const keys = /** @type {string[]} */ ([]);
  const lines = /** @type {string[]} */ ([]);
  const say = (/** @type {string} */ line) => { lines.push(line); };
  lines.push = (...a) => { for (const l of a) console.log(l); return Array.prototype.push.apply(lines, a); };
  let stuckAt = null, still = 0, lastKey = '';
  const passed = /** @type {Map<string, number>} */ (new Map());
  try {
    for (let n = 0; n < steps; n++) {
      const raw = await game.state();
      const seen = observe(item, raw, 0, keys);
      if (n % 10 === 0) { writeFileSync(join(dir, `look-${String(n).padStart(3, '0')}.jpg`), await game.shot()); say(`  ${n}: cat ${JSON.stringify(raw.cat)}`); }
      const text = /** @type {string[]} */ (await game.words());
      if (seen.done) { lines.push(`${n}: DONE`); break; }
      const stepKey = `${seen.index}`;
      if (stepKey !== lastKey) { lines.push(`${n}: step ${seen.index + 1} ${(seen.steps ?? [])[seen.index] ?? ''} ${JSON.stringify(raw.story?.words ?? raw.meant?.[raw.index] ?? raw.errands)}`); lastKey = stepKey; still = 0; }
      const press = text.find((t) => /^E\b|Press E|\{Act\}|Press E or Esc/.test(t));
      if (text.some((t) => /Press E or Esc to close/.test(t))) { await game.press('e'); continue; }
      const aim = walkTarget(item, raw, passed);
      const atAim = aim.to && raw.cat && Math.hypot(aim.to.x - raw.cat.x, aim.to.z - raw.cat.z) < 2.5; // (a prompt with no "E" in it, like Granite's "Lift the latch", is pressed at the goal)
      if (raw.prompt && (press || atAim)) { await game.press('e'); lines.push(`${n}: press E (${press ?? raw.prompt})`); continue; }
      if (!aim.to || !raw.cat) { await game.wait(2000); continue; }
      const goal = aim.to;
      const route = aim.via && aim.via.n > 1 ? null : await game.route(goal.x, goal.z).catch(() => null);
      const to = nextPoint(raw.cat, goal, route);
      const b = bearing(raw.cat, raw.view ?? 0, to);
      if (b.metres < 1.2 && !raw.prompt) { // there, and nothing offered: try a jump (a ledge), else a press
        still += 1;
        if (still % 3 === 0) await game.hold('w+space', 800); else await game.press('e');
        if (still > 12) { stuckAt = { step: seen.index + 1, cat: raw.cat, goal, text }; break; }
        continue;
      }
      if (Math.abs(b.deg) > 10) await game.turn(b.deg > 0 ? 'right' : 'left', Math.abs(b.deg));
      const before = raw.cat;
      await game.hold('w', Math.min(4000, Math.max(300, (b.metres / WALK) * 1000)));
      const after = (await game.state()).cat;
      if (after && Math.hypot(after.x - before.x, after.z - before.z) < 0.3) {
        still += 1;
        await game.hold(still % 2 ? 'w+space' : 'w+d', 900);
        if (still > 15) { stuckAt = { step: seen.index + 1, cat: raw.cat, goal, text }; break; }
      } else still = Math.max(0, still - 1);
    }
  } finally {
    const final = await game.state().catch(() => null);
    writeFileSync(join(dir, 'pilot.json'), JSON.stringify({ id, keys, lines, stuckAt, nudged: final?.story?.nudged ?? [], cat: final?.cat ?? null }, null, 1));
    const l = await game.look().catch(() => null);
    if (l) writeFileSync(join(dir, 'last.jpg'), l.jpeg);
    await game.close();
  }
  return { keys, lines, stuckAt };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2);
  const i = a.indexOf('--steps');
  const o = a.indexOf('--out');
  pilot(a[0], { steps: i >= 0 ? Number(a[i + 1]) : 300, ...(o >= 0 ? { out: resolve(a[o + 1]) } : {}) })
    .then((r) => { console.log(r.lines.join('\n')); console.log(r.stuckAt ? `STUCK at step ${r.stuckAt.step}: cat ${JSON.stringify(r.stuckAt.cat)} goal ${JSON.stringify(r.stuckAt.goal)}` : 'finished or out of steps'); })
    .catch((e) => { console.error(e); process.exit(1); });
}
