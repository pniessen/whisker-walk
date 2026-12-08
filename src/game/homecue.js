// After ALL GOALS COMPLETE: one gentle pointer home, shown once, never a card.
// A camp walk lights the same things the first camp walk does (the "Your home base" pill with its metre count and
// the paw prints toward the camp); anywhere without a camp, one short line. Nothing here is saved.

import { findPath, pointAlong, pathLength } from '../pathfind.js';
import { line } from '../tutorialwords.js';
import { phrase } from '../clanphrases.js';
import { isWalkableAt } from '../player.js';
import { TRAIL_EVERY_S, TRAIL_AHEAD_M, flat, wobbler, layTrail } from './guidewalkkit.js';

/** @typedef {{ x: number, z: number }} P */
/** @typedef {{ cat: { position: P }, areaData: { bounds: object }, campMarker?: P | null, homeCue?: unknown, quest?: { state?: string } | null, farmObjective?: boolean, race?: { state?: string } | null, reducedMotion?: boolean }} S */
/** @param {S} s the walk session @param {{ toast(text: string): void, setObjective(text: string | null, meters?: number): void }} hud */
export function beginHomeCue(s, hud) {
  if (!s || s.homeCue) return; // once a walk
  const camp = s.campMarker;
  if (!camp) { s.homeCue = { tick() {} }; hud.toast(phrase('goals.home')); return; }
  const wobble = wobbler();
  let trailIn = 0;
  let shown = false;
  s.homeCue = {
    tick(/** @type {number} */ dt) {
      if (!s.homeCue || !s.cat) return;
      const cat = s.cat.position;
      const busy = s.quest?.state === 'active' || s.farmObjective || (s.race?.state && s.race.state !== 'idle' && s.race.state !== 'done');
      const dist = flat(cat, camp);
      if (dist <= 6) { if (shown) hud.setObjective(null); s.homeCue = { tick() {} }; return; } // home: the pointer goes quiet
      if (!busy) { hud.setObjective(line('camp.pill'), dist); shown = true; }
      trailIn -= dt;
      if (trailIn > 0) return;
      trailIn = TRAIL_EVERY_S;
      const walkable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(s.areaData, x, z);
      const way = findPath(walkable, s.areaData.bounds, cat, camp, {}) ?? [{ x: camp.x, z: camp.z }];
      if (pathLength(cat, way) > 1.5) layTrail(s, pointAlong(cat, way, TRAIL_AHEAD_M), wobble, !!s.reducedMotion);
    },
  };
}
