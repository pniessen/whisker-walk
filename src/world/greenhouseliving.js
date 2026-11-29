// =============================================================================
// THE GREENHOUSE'S LITTLE LIVING THINGS (beauty pass 15, 2026-11-28). Dots only, in the seasons layer's existing pooled Points (the slots are
// handed in by greenhouseseasons.js): no mesh, no triangle, no caster, no light, no collider, no word, no gameplay effect.
//   * THE KITCHEN BED GROWS: the five seedlings rise and unfold over the first minutes of a walk, and a little red tomato ripens on the middle one;
//   * A DRAGONFLY zigzags over the fountain by day (wings shimmer);
//   * A SNAIL creeps along the path by the potting bench, a faint shining trail behind it;
//   * THE GLASS: beads of water gather on the Palm House's south wall and slide down in the rain (a few at dawn dew too);
//   * SURPRISES, by the walk's hash (rare): a sunflower seed in the kitchen bed's corner springs up and opens when she comes near (a soft chime,
//     once a walk, only on the walk's own audio and only while unmuted); a mouse peeks from the pot stack at dusk and ducks when she comes close.
// Reduced motion: ONE still picture at every hour and date (seedlings half grown with the tomato, dragonfly hovering, snail resting, beads in
// place, sunflower open, mouse peeking). Lite: fewer beads and no wing shimmer. The bare rung hides the Points (render/baregate.js).
// Pure functions of the walk's seconds, the hour handed in and the hash of the walk (no random number, no clock of its own).
// =============================================================================
import { hash01 } from './warehouselook.js';
import { GH_STORY_SALT } from './greenhousestory.js';
import * as P from './greenhouseplan.js';

const SALT = GH_STORY_SALT + 150;
const TAU = Math.PI * 2;
const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const LIVING_COUNT = 60;
export const ROLL_SUNFLOWER = 0.3, ROLL_MOUSE = 0.3;
export const GROW_SECS = 150; // the seedlings take this long to reach full height
export const SUNFLOWER = Object.freeze({ x: P.KITCHEN_BED.x + 1.7, z: P.KITCHEN_BED.z - 0.75, near: 5.5 });
export const SNAIL = Object.freeze({ x0: 17.4, x1: 19.4, z: 17.4, speed: 0.012 });
export const FLY_AT = Object.freeze({ x: P.FOUNTAIN.x, z: P.FOUNTAIN.z, r: 4.6 });
export const MOUSE_AT = Object.freeze({ x: P.POT_STACKS[0].x - 0.55, z: P.POT_STACKS[0].z + 0.1, h: P.POT_STACKS[0].h, scare: 3.4 });
export const GLASS = Object.freeze({ z: P.PALM_HOUSE.z1 + 0.12, x0: P.PALM_HOUSE.x0 + 1.5, x1: P.PALM_HOUSE.x1 - 1.5, gap: 2.2, top: 3.2, bottom: 0.7 });

/** how grown the seedlings are after `clock` seconds (0.25..1; reduced motion: a still, half-grown picture) */
export const growthAt = (clock, still = false) => (still ? 0.7 : 0.25 + 0.75 * sst(clock / GROW_SECS));
/** is it a day the dragonfly is out (pure; the hour arrives as a number) */
export const flyDay = (hour, dusk = false) => { const h = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : 12; return !dusk && h >= 8 && h < 18; };
/** the dragonfly's place after `clock` seconds: a wide slow circle with quick darts */
export function flyAt(clock) {
  const a = clock * 0.45 + 0.6 * Math.sin(clock * 1.3);
  return { x: FLY_AT.x + Math.cos(a) * FLY_AT.r, y: 1.7 + 0.35 * Math.sin(clock * 0.9) + 0.15 * Math.sin(clock * 5.1), z: FLY_AT.z + Math.sin(a) * FLY_AT.r * 0.8, a };
}
/** where the snail is after `clock` seconds (it creeps along and starts over) */
export const snailX = (clock, still = false) => { const L = SNAIL.x1 - SNAIL.x0; return SNAIL.x0 + (still ? 0.55 * L : (clock * SNAIL.speed) % L); };
/** how much water shows on the glass: rain, or the dew of the first hours (still: a constant little) */
export function glassWet(rain, hour, still = false) {
  if (still) return 0.7;
  const h = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : 12;
  return Math.max(clamp01(+rain || 0), h >= 5 && h < 9 ? 0.5 : 0);
}

export function createLiving({ reducedMotion = false, lite = false, hour = 12, dusk = false, visits = 0, audio = null, force = null } = {}) {
  const sunOn = force && force.sunflower !== undefined && force.sunflower !== null ? !!force.sunflower : hash01(visits, 17, SALT) < ROLL_SUNFLOWER;
  const mouseOn = force && force.mouse !== undefined && force.mouse !== null ? !!force.mouse : hash01(visits, 18, SALT) < ROLL_MOUSE;
  const st = { bloom: 0, chimed: false, duck: 0, grow: 0, wet: 0, sunflower: sunOn, mouse: mouseOn };
  const STEM = [0.2, 0.55, 0.2], LEAF = [0.35, 0.78, 0.3], TOM = [0.95, 0.2, 0.15], SUN = [1, 0.82, 0.15], BROWN = [0.4, 0.25, 0.12];
  const FLY = [0.1, 0.55, 0.8], WING = [0.85, 0.97, 1], SHELL = [0.72, 0.5, 0.3], BODY = [0.85, 0.8, 0.6], SLIME = [0.9, 0.95, 1];
  const MOUSEC = [0.65, 0.6, 0.55], EAR = [0.95, 0.7, 0.72], DROP = [0.7, 0.88, 1];
  const ink = [0.08, 0.06, 0.06];
  let lastClock = 0;
  function dots({ put, hide, j0, clock, cat = null, rain = 0 }) {
    let j = j0;
    const dt = Math.min(0.25, Math.max(0, clock - lastClock)); lastClock = clock;
    const still = reducedMotion, mv = still ? 0 : 1;
    // ---- the kitchen bed's seedlings
    const g = growthAt(clock, still); st.grow = g;
    P.SPROUT_SPOTS.forEach(([x, z], i) => {
      const k = 0.85 + 0.15 * hash01(i, 1, SALT), gi = clamp01(g * k), sway = still ? 0 : 0.03 * Math.sin(clock * 1.1 + i * 1.7);
      put(j++, x + sway * 0.5, 0.4 + 0.1 * gi, z, STEM, 0.97, 0.12 + 0.07 * gi);
      put(j++, x + sway, 0.44 + 0.2 * gi, z, LEAF, 0.97, 0.16 + 0.24 * gi);
    });
    {
      const [x, z] = P.SPROUT_SPOTS[2], ripe = still ? 1 : sst((g - 0.82) / 0.18);
      if (ripe > 0.02) put(j++, x + 0.12, 0.5 + 0.1 * g, z + 0.12, TOM, 0.97 * ripe, 0.16 + 0.14 * ripe); else hide(j++);
    }
    // ---- the rare sunflower in the bed's corner
    const sx = SUNFLOWER.x, sz = SUNFLOWER.z, near = cat ? Math.hypot(cat.x - sx, cat.z - sz) : 1e9;
    let bloom = 0;
    if (sunOn) {
      if (still) bloom = 1;
      else {
        const want = near < SUNFLOWER.near ? 1 : 0;
        st.bloom += (want - st.bloom) * Math.min(1, dt * 0.35); bloom = st.bloom;
        if (want && bloom > 0.5 && !st.chimed) { st.chimed = true; try { if (audio && typeof audio === 'object' && audio.isMuted?.() === false) audio.chime?.(); } catch { /* sound is optional */ } }
      }
    }
    const sa = sunOn ? Math.max(0.35, bloom) : 0, sh = 0.3 + 0.5 * sa; // the green shoot is always up; the head rises and opens
    for (let k = 0; k < 5; k++, j++) { if (!sunOn) { hide(j); continue; } put(j, sx + (still ? 0 : 0.02 * Math.sin(clock * 0.9 + k)), 0.47 + sh * (k + 1) / 5, sz, STEM, 0.97, 0.2 + 0.02 * k); }
    for (let k = 0; k < 6; k++, j++) {
      if (!sunOn) { hide(j); continue; }
      const a = (k / 6) * TAU, r = 0.1 + 0.3 * bloom;
      put(j, sx + Math.cos(a) * r, 0.47 + sh * 0.5 + 0.0, sz + Math.sin(a) * r * 0.3 + 0.02, SUN, 0.97 * Math.min(1, 0.3 + bloom), 0.34 + 0.4 * bloom);
    }
    if (sunOn) put(j, sx, 0.47 + sh * 0.5, sz + 0.05, BROWN, 0.97, 0.3 + 0.25 * bloom); else hide(j); j++;
    // ---- the dragonfly over the fountain (by day; reduced motion: one still hover)
    {
      const on = still || flyDay(hour, dusk);
      const f = still ? { x: FLY_AT.x + 2.6, y: 1.8, z: FLY_AT.z - 1.6, a: 0.5 } : flyAt(clock);
      const ca = Math.cos(f.a), sa2 = Math.sin(f.a);
      if (!on) { for (let q = 0; q < 4; q++) hide(j++); }
      else {
        put(j++, f.x, f.y, f.z, FLY, 0.97, 0.42);
        put(j++, f.x - ca * 0.28, f.y, f.z + sa2 * 0.28, FLY, 0.9, 0.26);
        const wa = still ? 0.8 : 0.55 + 0.45 * Math.sin(clock * 38), wsz = lite ? 0 : 0.7;
        for (let s = -1; s <= 1; s += 2) { if (wsz > 0) put(j++, f.x + sa2 * 0.22 * s, f.y + 0.06, f.z + ca * 0.22 * s, WING, 0.75 * wa, wsz); else hide(j++); }
      }
    }
    // ---- the snail and its shining trail
    {
      const x = snailX(clock, still), z = SNAIL.z;
      for (let q = 0; q < 4; q++, j++) put(j, x - 0.2 - 0.17 * q, 0.07, z + 0.01 * q, SLIME, 0.45 * (1 - q / 4), 0.28);
      put(j++, x, 0.2, z, SHELL, 0.97, 0.36); put(j++, x + 0.2, 0.1, z, BODY, 0.97, 0.26);
      put(j++, x - 0.01, 0.21, z - 0.03, [0.45, 0.28, 0.14], 0.97, 0.18); // the shell's swirl
      put(j++, x + 0.28, 0.15, z - 0.04, ink, 0.97, 0.07); put(j++, x + 0.28, 0.15, z + 0.05, ink, 0.97, 0.07); // eye-stalk tips
    }
    // ---- the glass's beads and runs on the south wall
    const wet = glassWet(rain, hour, still); st.wet = wet;
    const nDrop = lite ? 3 : 5, NB = lite ? 4 : 8;
    for (let i = 0; i < 5; i++, j += 2) {
      if (i >= nDrop || wet < 0.05) { hide(j); hide(j + 1); continue; }
      let x = GLASS.x0 + (GLASS.x1 - GLASS.x0) * hash01(i, 2, SALT); if (Math.abs(x) < GLASS.gap) x += x < 0 ? -GLASS.gap : GLASS.gap;
      const f = still ? 0.3 + 0.12 * i : (clock * (0.05 + 0.03 * hash01(i, 3, SALT)) + hash01(i, 4, SALT)) % 1, y = GLASS.top - (GLASS.top - GLASS.bottom) * f * f;
      put(j, x, y, GLASS.z, DROP, 0.95 * wet, 0.5 + 0.3 * f);
      put(j + 1, x, Math.min(GLASS.top, y + 0.22 + 0.5 * f), GLASS.z, DROP, 0.55 * wet, 0.3);
    }
    for (let b = 0; b < 8; b++, j++) {
      if (b >= NB || wet < 0.05) { hide(j); continue; }
      let x = GLASS.x0 + (GLASS.x1 - GLASS.x0) * hash01(b, 5, SALT); if (Math.abs(x) < GLASS.gap) x += x < 0 ? -GLASS.gap : GLASS.gap;
      put(j, x, 1.0 + 2.2 * hash01(b, 6, SALT), GLASS.z, DROP, 0.85 * wet, 0.34 + 0.14 * hash01(b, 7, SALT));
    }
    // ---- the rare mouse at the pot stack (dusk and night; ducks when she is close)
    {
      const nearM = cat ? Math.hypot(cat.x - MOUSE_AT.x, cat.z - MOUSE_AT.z) : 1e9;
      if (mouseOn && !still) st.duck += ((nearM < MOUSE_AT.scare ? 1 : 0) - st.duck) * Math.min(1, dt * 2.5);
      else if (still) st.duck = 0;
      const on = mouseOn && (still || dusk || hour >= 17.5 || hour < 6), peek = on ? (1 - st.duck) : 0;
      const x = MOUSE_AT.x, z = MOUSE_AT.z, y = MOUSE_AT.h * 0.55 - 0.05 + 0.22 * peek + (still ? 0 : 0.015 * Math.sin(clock * 6 * mv));
      const a = 0.97 * (peek > 0.05 ? 1 : 0);
      put(j++, x, y, z, MOUSEC, a, 0.42); put(j++, x - 0.1, y + 0.2, z, EAR, a, 0.2); put(j++, x + 0.1, y + 0.2, z, EAR, a, 0.2);
      put(j++, x - 0.06, y + 0.04, z - 0.14, ink, a, 0.1); put(j++, x + 0.06, y + 0.04, z - 0.14, ink, a, 0.1);
    }
    for (; j < j0 + LIVING_COUNT; j++) hide(j);
    return j - j0;
  }
  return { state: st, dots, count: LIVING_COUNT };
}
