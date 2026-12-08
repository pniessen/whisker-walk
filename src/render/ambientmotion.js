// The per-kind spawn and step rules for ambient.js (split out of createAmbient;
// see docs/file-splitting.md). Same numbers, same order of random draws.

export const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? lo : v > hi ? hi : v);

// Leaves.
const LEAF_RANGE = 26; // only trees this close to the view drop leaves
const LEAF_REST_Y = 0.05; // a sprite's half-height, so a resting leaf is not cut by the lawn
const LEAF_FADE = 1.5; // seconds a resting leaf takes to fade
const RECYCLE = LEAF_RANGE + 10; // a leaf whose tree is further from the view than this is reused
// Never hide a find. A ~20cm leaf resting on a 6-10cm toy or a golden mouse
// would cover it, so a leaf coming down inside a keep-out circle (walk.js's
// grassKeepOut: rest spots, carryables and their fall spots, ground-level
// finds), padded by KEEP_OUT_PAD, fades out over its last KEEP_OUT_FADE metres
// of fall and goes back to its tree instead of resting there.
export const KEEP_OUT_PAD = 0.15;
const KEEP_OUT_FADE = 0.8;
// Autumn-ish but not a costume: mostly the canopy's own yellow-greens, with
// some gold and a few rust leaves. sRGB hex, converted once below.
const LEAF_COLOURS = [0x9cb84a, 0x86a843, 0xc9b03c, 0xd98a32, 0xb8652e];
// Seaside mist.
const SPRAY_SPAN = 16; // along the shore either side of the view, metres
const SPRAY_REACH = 45; // no mist when the view is further than this from the surf
// Faint and squashed flat (SPRAY_SQUASH of its height, turned on its side):
// at 0.36 and round, a puff 1.1 m across stood up out of the waves as a fuzzy
// white ball.
const SPRAY_ALPHA = 0.18;
const SPRAY_SQUASH = 0.35;
// Docks moths.
const MOTHS_PER_LAMP = 3;
const MOTH_RANGE = 40;
export const MOTH_RESORT = 0.5; // seconds between re-picking the lamps nearest the view
// Docks motes and neighbourhood fluff.
const MOTE_SPAN = 12;
const FLUFF_SPAN = 11;

// createMotion(ctx) — ctx: { kind, cap, buf, st, rand, anchors, shore, canal,
// bounds, colliders, ground, kept, setColour }. `buf` holds the per-particle
// typed arrays; `st` is the shared mutable state { focus, wx, wz, wet }.
export function createMotion(/** @type {import('../types/render.js').MotionCtx} */ ctx) {
  const { kind, cap, buf, st, rand, anchors, shore, canal, bounds, colliders, ground, kept, setColour } = ctx;
  const { mode, age, life, bx, by, bz, p0, p1, p2, p3, anchor, alpha } = buf;
  const leafColours = LEAF_COLOURS;
  const wait = (/** @type {number} */ i, /** @type {number} */ lo, /** @type {number} */ hi) => {
    mode[i] = 0;
    age[i] = -(lo + rand() * (hi - lo));
    alpha[i] = 0;
  };

  function spawnLeaf(/** @type {number} */ i) {
    // Reservoir-pick a tree near the view: no array built per spawn.
    let pick = -1;
    let seen = 0;
    for (let k = 0; k < anchors.length; k++) {
      const a = anchors[k];
      if ((a.x - st.focus.x) ** 2 + (a.z - st.focus.z) ** 2 > LEAF_RANGE * LEAF_RANGE) continue;
      seen++;
      if (rand() * seen < 1) pick = k;
    }
    if (pick < 0) { wait(i, 1, 3); return; }
    const t = anchors[pick];
    const ang = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.7 * t.r;
    anchor[i] = pick;
    bx[i] = t.x + Math.cos(ang) * r;
    bz[i] = t.z + Math.sin(ang) * r;
    // From the underside of the canopy, where a leaf would let go.
    by[i] = t.y - 0.35 * t.r + rand() * 0.3 * t.r;
    mode[i] = 1;
    age[i] = 0;
    life[i] = 2.5 + rand() * 2.5; // seconds resting on the ground
    p0[i] = rand() * Math.PI * 2;
    p1[i] = 0.28 + rand() * 0.16; // fall speed, m/s: a ~10s fall from a big oak
    p2[i] = 1.0 + rand() * 0.8; // swing frequency, rad/s
    p3[i] = (rand() < 0.5 ? -1 : 1) * (1.2 + rand() * 1.8); // spin, rad/s
    setColour(i, leafColours[Math.floor(rand() * leafColours.length)]);
  }

  function stepLeaf(/** @type {number} */ i, /** @type {number} */ dt, /** @type {import('../types/render.js').Mote} */ out) {
    if (mode[i] === 0) {
      age[i] += dt;
      if (age[i] >= 0) spawnLeaf(i);
      if (mode[i] === 0) { out.x = bx[i]; out.y = -10; out.z = bz[i]; return; }
    }
    // The view has moved on: a leaf from a tree this far away is a speck in
    // the fog, so give it back to the trees near the cat instead of letting
    // it finish a fall nobody sees.
    const tree = anchors[anchor[i]];
    if ((tree.x - st.focus.x) ** 2 + (tree.z - st.focus.z) ** 2 > RECYCLE * RECYCLE) {
      wait(i, 0, 1.5);
      out.x = bx[i]; out.y = -10; out.z = bz[i];
      return;
    }
    age[i] += dt;
    const a = age[i];
    if (mode[i] === 1) {
      const ph = p0[i];
      const s = Math.sin(a * p2[i] + ph);
      const c = Math.cos(a * p2[i] + ph);
      // Fastest through the bottom of each swing, slow at its ends: a leaf
      // falling like a leaf rather than a stone.
      by[i] -= p1[i] * (0.55 + 0.9 * c * c) * dt;
      bx[i] += st.wx * 0.35 * dt;
      bz[i] += st.wz * 0.35 * dt;
      const amp = 0.25;
      out.x = bx[i] + Math.cos(ph) * s * amp;
      out.z = bz[i] + Math.sin(ph) * s * amp;
      out.y = by[i];
      out.rot = a * p3[i];
      out.squash = 0.25 + 0.75 * Math.abs(Math.cos(a * p3[i] * 0.6 + ph));
      alpha[i] = Math.min(1, a / 0.6);
      // Coming down on a find: fade out on the way down, never rest on it.
      // Only tested over the last stretch of the fall, so a leaf high in a
      // tree costs nothing here.
      const rest = ground.flat ? LEAF_REST_Y : ground.y(out.x, out.z) + LEAF_REST_Y;
      const blocked = by[i] < rest + KEEP_OUT_FADE && kept(out.x, out.z);
      if (blocked) alpha[i] *= smooth(rest, rest + KEEP_OUT_FADE, by[i]);
      if (blocked && by[i] <= rest) {
        wait(i, 0.5, 3);
        out.y = -10;
        return;
      }
      if (by[i] <= rest) {
        // Land where it is drawn, so it does not jump on touchdown.
        bx[i] = out.x;
        bz[i] = out.z;
        by[i] = rest;
        p0[i] = out.rot;
        mode[i] = 2;
        age[i] = 0;
      }
      return;
    }
    // Resting: still, then fading, then back to waiting.
    out.x = bx[i];
    out.y = by[i];
    out.z = bz[i];
    out.rot = p0[i];
    out.squash = 0.5;
    alpha[i] = 1 - smooth(life[i], life[i] + LEAF_FADE, a);
    if (a > life[i] + LEAF_FADE) wait(i, 0.5, 3);
  }

  function spawnSpray(/** @type {number} */ i) {
    if (Math.abs(st.focus.x - /** @type {NonNullable<typeof shore>} */ (shore).minX) > SPRAY_REACH) { wait(i, 1, 2); return; }
    bx[i] = /** @type {NonNullable<typeof shore>} */ (shore).minX - 0.8 + rand() * 2.4; // either side of the waterline
    bz[i] = clamp(st.focus.z + (rand() * 2 - 1) * SPRAY_SPAN, bounds.minZ + 1, bounds.maxZ - 1);
    by[i] = 0.06 + rand() * 0.08;
    if (!ground.flat) by[i] += ground.y(bx[i], bz[i]);
    mode[i] = 1;
    age[i] = 0;
    life[i] = 2.6 + rand() * 2;
    p0[i] = rand() * Math.PI * 2;
    p1[i] = 0.02 + rand() * 0.03; // rise, m/s: a haze lifting, not a puff
    setColour(i, 0xf2f6f8);
  }

  function stepSpray(/** @type {number} */ i, /** @type {number} */ dt, /** @type {import('../types/render.js').Mote} */ out) {
    age[i] += dt;
    if (mode[i] === 0 && age[i] >= 0) spawnSpray(i);
    if (mode[i] === 0) { out.y = -10; out.x = bx[i]; out.z = bz[i]; return; }
    const u = age[i] / life[i];
    by[i] += p1[i] * dt;
    bx[i] += st.wx * 0.15 * dt;
    bz[i] += st.wz * 0.15 * dt;
    out.x = bx[i];
    out.y = by[i];
    out.z = bz[i];
    // On its side: the shader narrows the sprite's x after turning it, so a
    // quarter turn squashes it in screen height — a flat wisp, not a ball.
    out.rot = Math.PI / 2;
    out.squash = SPRAY_SQUASH;
    out.scale = 0.55 + 0.65 * u; // a wisp spreads as it thins
    alpha[i] = SPRAY_ALPHA * Math.sin(Math.PI * Math.min(1, u));
    if (u >= 1) wait(i, 0, 1.5);
  }

  // Motes and fluff share one behaviour: born somewhere near the view, ride
  // the wind with a slow wander, fade in and out. Fluff rides it harder.
  function spawnDrifter(/** @type {number} */ i) {
    let x;
    let z;
    if (kind === 'motes') {
      x = clamp(st.focus.x + (rand() * 2 - 1) * MOTE_SPAN, /** @type {NonNullable<typeof canal>} */ (canal).minX + 1, /** @type {NonNullable<typeof canal>} */ (canal).maxX - 1);
      z = /** @type {NonNullable<typeof canal>} */ (canal).minZ + 0.6 + rand() * (/** @type {NonNullable<typeof canal>} */ (canal).maxZ - /** @type {NonNullable<typeof canal>} */ (canal).minZ - 1.2);
    } else {
      x = clamp(st.focus.x + (rand() * 2 - 1) * FLUFF_SPAN, bounds.minX + 1, bounds.maxX - 1);
      z = clamp(st.focus.z + (rand() * 2 - 1) * FLUFF_SPAN, bounds.minZ + 1, bounds.maxZ - 1);
      // Not born inside a house or a tree trunk.
      for (const c of colliders) {
        if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + 0.3) ** 2) { wait(i, 0.5, 1.5); return; }
      }
    }
    bx[i] = x;
    bz[i] = z;
    by[i] = kind === 'motes' ? 0.35 + rand() * 1.3 : 0.4 + rand() * 1.4;
    mode[i] = 1;
    age[i] = 0;
    life[i] = kind === 'motes' ? 6 + rand() * 5 : 9 + rand() * 5;
    p0[i] = rand() * Math.PI * 2;
    p1[i] = 0.4 + rand() * 0.5; // wander frequency
    setColour(i, kind === 'motes' ? 0xfff0c8 : 0xf6f6ee);
  }

  function stepDrifter(/** @type {number} */ i, /** @type {number} */ dt, /** @type {import('../types/render.js').Mote} */ out) {
    age[i] += dt;
    if (mode[i] === 0 && age[i] >= 0) spawnDrifter(i);
    if (mode[i] === 0) { out.y = -10; out.x = bx[i]; out.z = bz[i]; return; }
    // Left far behind by the view: reuse it near the cat (see stepLeaf).
    const span = kind === 'motes' ? MOTE_SPAN : FLUFF_SPAN;
    if ((bx[i] - st.focus.x) ** 2 + (bz[i] - st.focus.z) ** 2 > 4 * span * span) {
      wait(i, 0, 1.5);
      out.y = -10; out.x = bx[i]; out.z = bz[i];
      return;
    }
    const a = age[i];
    const ride = kind === 'motes' ? 0.12 : 0.5;
    bx[i] += st.wx * ride * dt;
    bz[i] += st.wz * ride * dt;
    const ph = p0[i];
    out.x = bx[i] + 0.3 * Math.sin(a * p1[i] + ph);
    out.z = bz[i] + 0.3 * Math.cos(a * p1[i] * 0.8 + ph);
    out.y = by[i] + 0.2 * Math.sin(a * p1[i] * 1.3 + ph * 2);
    out.rot = kind === 'fluff' ? a * 0.4 + ph : 0;
    out.squash = 1;
    const fade = smooth(0, 1.5, a) * (1 - smooth(life[i] - 1.5, life[i], a));
    const twinkle = kind === 'motes' ? 0.55 * (0.7 + 0.3 * Math.sin(a * 2.3 + ph)) : 0.85;
    // No sunny fluff in a shower (see RAIN_TINT).
    alpha[i] = fade * twinkle * (1 - st.wet);
    if (a >= life[i]) wait(i, 0, 2);
  }

  // Moths: each lamp slot holds MOTHS_PER_LAMP moths; the slots hold the
  // lamps nearest the view, re-picked twice a second. Orbits are a pure
  // function of time, so nothing accumulates.
  const slots = Math.ceil(cap / MOTHS_PER_LAMP);
  const near = new Int16Array(slots).fill(-1);
  const nearD = new Float32Array(slots);
  let resortIn = 0;
  function pickLamps() {
    near.fill(-1);
    nearD.fill(Infinity);
    for (let k = 0; k < anchors.length; k++) {
      const d = (anchors[k].x - st.focus.x) ** 2 + (anchors[k].z - st.focus.z) ** 2;
      if (d > MOTH_RANGE * MOTH_RANGE) continue;
      // Insertion into a small sorted list: slots is at most 8.
      let j = slots - 1;
      if (d >= nearD[j]) continue;
      while (j > 0 && nearD[j - 1] > d) {
        nearD[j] = nearD[j - 1];
        near[j] = near[j - 1];
        j--;
      }
      nearD[j] = d;
      near[j] = k;
    }
  }
  function initMoth(/** @type {number} */ i) {
    p0[i] = rand() * Math.PI * 2;
    p1[i] = (rand() < 0.5 ? -1 : 1) * (1.3 + rand() * 1.0); // orbit, rad/s
    p2[i] = 0.42 + rand() * 0.3; // orbit radius, clear of the 0.22 globe
    p3[i] = 0.6 + rand() * 0.5; // bob frequency
    setColour(i, 0xf3e6c4);
  }
  function stepMoth(/** @type {number} */ i, /** @type {number} */ dt, /** @type {number} */ t, /** @type {import('../types/render.js').Mote} */ out) {
    const lamp = near[Math.floor(i / MOTHS_PER_LAMP)];
    if (lamp !== anchor[i]) {
      anchor[i] = lamp;
      age[i] = 0; // a moth at a newly near lamp fades in rather than popping
    }
    if (lamp < 0) { alpha[i] = 0; out.y = -10; out.x = 0; out.z = 0; return; }
    age[i] += dt;
    const L = anchors[lamp];
    const ph = p0[i];
    const ang = ph + p1[i] * t;
    const r = p2[i] + 0.08 * Math.sin(t * 1.9 + ph);
    out.x = L.x + Math.cos(ang) * r;
    out.z = L.z + Math.sin(ang) * r;
    out.y = L.y + 0.05 + 0.22 * Math.sin(t * p3[i] + ph * 3);
    out.rot = 0.3 * Math.sin(t * 1.3 + ph);
    // About three wingbeats a second: visible, never a buzz.
    out.squash = 0.3 + 0.7 * Math.abs(Math.sin(t * 9 + ph));
    alpha[i] = Math.min(1, age[i]);
  }
  return { wait, stepLeaf, stepSpray, stepDrifter, stepMoth, pickLamps, initMoth };
}
