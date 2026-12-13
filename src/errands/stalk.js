// STALK (job sets B3.5; spec section 4.3): a patch of long grass; touching it, there sits the place's own prey a few metres off. Creeping (the sneak
// pace) lets her close; rushing, or a pounce from too far, sends it scurrying, and it comes back to try again: nothing fails. It ends at pouncing range
// (crept up on, or pounced): a sparkle, and the creature is spotted and left alone. A quiet cat (a Napper) gets closer before it bolts, and every cat's
// Stealth stars let her get closer still (catstats/effects.js).
// With the cue language on (the default; ?cues=0 is the old look): the prey is out and in view from the start, PREY_SEEN_R at most from the start spot, drawn
// bigger (PREY_SCALE; the bigger kinds by less, PREY_SCALES) so it can be seen at that distance; the start spot carries the shared Twinkle (cueerrands.js); and the first creep changes what she
// can see: it freezes, looks at her and rises on its toes, with a little rustle.
// A lazy file (the errands chunk).
import { PERSONALITIES } from '../cat/brain.js';
import { buildCritter } from '../critters.js';
import { isWadeableAt } from '../player.js';
import { createMarkErrand, flat } from './markerrand.js';
import { grassMark } from './errandprops.js';
import { drop } from './lendprops.js';
import { phrase } from '../clanphrases.js';
import { noticeScale } from '../catstats/effects.js';
import { cuesOn } from '../cues.js';

export const SPOOK_R = 4; // metres: rushing this near sends it off...
export const QUIET_SPOOK_R = 3; // ...this near for a quiet cat
export const NEAR_R = 1.4; // crept (or walked softly) this near: she has done it
export const POUNCE_R = 1.8; // a pounce from here lands on it
export const GENTLE = 1.4; // metres a second: walking softly (the sneak pace is creeping whatever its speed)
export const FLEE_SPEED = 4;
export const FLEE_FAR = 3.5; // how far from its patch it scurries
export const HIDE_S = 2; // it waits this long, and until she is further off, before it comes back
export const PREY_SEEN_R = 8; // metres: with the cue language on, the prey is out this near the start spot, or nearer
export const PREY_SCALE = 3.5; // drawn this much bigger then (a mouse is a speck at 7 m)
// ...and the bigger kinds by less, so no prey is longer or taller than the cat, a small kit too (test/errandstalk.test.js measures them)
export const PREY_SCALES = Object.freeze({ rat: 1.35, rabbit: 1.5, crab: 2.2, bird: 2.65 });
export const PERK_S = 0.6; // the first creep: it freezes and rises for this long
export const LEASH = 18; // metres from its patch: she has walked off

/** @typedef {import('./markerrand.js').MarkCtx & { area: Parameters<typeof isWadeableAt>[0], breed?: string, player?: () => ({ stalking?: boolean } | null | undefined), pounce?: () => number, look?: (at: { x: number, y: number, z: number } | null) => void }} StalkCtx */

export function createStalkErrand(/** @type {StalkCtx} */ ctx) {
  const { scene, spot, ground, cat, area } = ctx;
  const home = /** @type {{ x: number, z: number }} */ (spot.to ?? spot);
  const spook = (PERSONALITIES[/** @type {keyof typeof PERSONALITIES} */ (ctx.breed)]?.special === 'napper' ? QUIET_SPOOK_R : SPOOK_R) * noticeScale(cat.userData.stars);
  let prey = /** @type {import('three').Object3D | null} */ (null);
  let mode = /** @type {'sit'|'bolt'|'hide'|'back'} */ ('sit');
  let to = home;
  let hid = 0;
  let last = /** @type {{ x: number, z: number } | null} */ (null);
  let pounced = 0;
  let perk = PERK_S; // seconds since it froze at the first creep
  let stirred = false;
  const size = PREY_SCALES[/** @type {keyof typeof PREY_SCALES} */ (spot.prey)] ?? PREY_SCALE;

  const put = (/** @type {number} */ x, /** @type {number} */ z) => prey?.position.set(x, ground.y(x, z), z);
  const face = (/** @type {{ x: number, z: number }} */ p) => { if (prey) prey.rotation.y = Math.atan2(prey.position.x - p.x, prey.position.z - p.z); };
  // where it scurries: the open spot beside its patch that is furthest from her
  function cover() {
    let best = home, far = -1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = { x: home.x + Math.cos(a) * FLEE_FAR, z: home.z + Math.sin(a) * FLEE_FAR };
      const open = [0.25, 0.5, 0.75, 1].every((k) => {
        const x = home.x + (p.x - home.x) * k, z = home.z + (p.z - home.z) * k;
        return isWadeableAt(area, x, z) && ground.sameLevel(home.x, home.z, x, z);
      });
      const d = flat(p, cat.position);
      if (open && d > far) { best = p; far = d; }
    }
    return best;
  }
  function move(/** @type {number} */ dt) {
    const p = /** @type {import('three').Object3D} */ (prey);
    const d = flat(to, p.position);
    const k = d > 0 ? Math.min(1, (FLEE_SPEED * dt) / d) : 1;
    face({ x: p.position.x * 2 - to.x, z: p.position.z * 2 - to.z });
    put(p.position.x + (to.x - p.position.x) * k, p.position.z + (to.z - p.position.z) * k);
    return k === 1;
  }
  // out at its patch: the cue language has it there from the start (looking away); otherwise touching the grass puts it out
  function build() {
    prey = buildCritter(spot.prey ?? 'mouse', { x: home.x, z: home.z });
    prey.name = 'errand:prey';
    prey.traverse((o) => { o.castShadow = false; o.userData.noCast = true; });
    if (cuesOn()) prey.scale.setScalar(size);
    put(home.x, home.z);
    scene.add(prey);
    mode = 'sit';
    last = null;
    stirred = false;
    perk = PERK_S;
  }
  function showing() {
    if (!cuesOn()) return;
    build();
    face({ x: home.x * 2 - spot.x, z: home.z * 2 - spot.z });
  }
  function clear() {
    if (prey) drop(scene, prey);
    prey = null;
    ctx.look?.(null);
  }

  const self = createMarkErrand(ctx, {
    kind: 'stalk',
    mark: grassMark(),
    line: () => phrase('errand.stalk.done'),
    begin() {
      clear(); // (the one left alone last time stayed to be looked at)
      build();
      pounced = ctx.pounce?.() ?? 0;
    },
    run(dt) {
      const p = /** @type {import('three').Object3D} */ (prey);
      const speed = last && dt > 0 ? flat(last, cat.position) / dt : 0;
      last = { x: cat.position.x, z: cat.position.z };
      const pt = ctx.pounce?.() ?? 0;
      const jumped = pt > 0 && pounced <= 0;
      pounced = pt;
      if (flat(cat.position, home) > LEASH) { ctx.look?.(null); return 'off'; }
      const d = flat(cat.position, p.position);
      const soft = !!ctx.player?.()?.stalking || speed <= GENTLE;
      if (cuesOn() && mode === 'sit' && !stirred && (ctx.player?.()?.stalking || (soft && speed > 0.2))) { stirred = true; perk = 0; ctx.audio?.trill?.(0.25, 2.4); } // the first creep: a sound and a change she can see
      if (perk < PERK_S) { perk += dt; p.scale.set(size, size * (1 + (ctx.reducedMotion ? 0 : 0.5 * Math.sin((Math.PI * Math.min(perk, PERK_S)) / PERK_S))), size); }
      ctx.look?.(mode === 'sit' && ctx.player?.()?.stalking ? p.position : null); // her head follows the prey while she creeps (cat/headaim.js aimNotice)
      if (mode === 'sit') {
        face(cat.position);
        const level = ground.sameLevel(cat.position.x, cat.position.z, p.position.x, p.position.z);
        if (level && ((jumped && d <= POUNCE_R) || (soft && d <= NEAR_R))) { ctx.look?.(null); return 'done'; }
        if (d < spook && (jumped || !soft)) { mode = 'bolt'; to = cover(); }
      } else if (mode === 'bolt') {
        if (move(dt)) { mode = 'hide'; hid = 0; }
      } else if (mode === 'hide') {
        hid += dt;
        face(cat.position);
        if (hid >= HIDE_S && flat(cat.position, home) > spook) { mode = 'back'; to = home; }
      } else if (move(dt)) mode = 'sit';
      return undefined;
    },
    startTake: true,
    reset() { clear(); showing(); },
    dispose: clear,
    cue: () => ({ to: prey?.position, take: prey?.position }),
  });
  showing(); // (in view before she touches the grass)
  return Object.assign(self, { spook, prey: () => prey, mode: () => mode });
}
