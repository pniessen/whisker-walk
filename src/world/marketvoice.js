// =============================================================================
// HER VOICE AND MOVES, AND WEATHER ON THE COBBLES (Market beauty pass 12). Part of the Market's story stage (marketstagelife.js): no
// triangle, mesh or caster is added. It lives in pass 11's pooled Points (marketfest.js): more cells on its sheet, more slots in its
// arrays, and the same normal-blend shader. This file holds the pictures and the little stories; fest hands it its `put`.
//   * A MEOW (the game's 'call' tip event): the pigeons coo and flutter (marketrhythm.js meow), the stallholders near her glance up (the same
//     file), the fiddler answers with two notes that rise from the fiddle, and the fountain tosses a few drops a little higher that fall back
//     as rings on the water. Soft sounds through marketsound.js voice().
//   * A LANDING (the game's 'pounce:land'): on the climbing crates a soft wooden knock and a puff of flour or dust; near the fruit stall's
//     crate an apple rolls a short way off and stops (a picture only: nothing to pick up, nothing counted).
//   * RUNNING THROUGH A PUDDLE: a few drops fly up and fall as rings.
//   * WEATHER, by the walk's own weather mood (marketweather.js, no new clock): in a shower the stallholders pull their canopies down (one by
//     one), the puddles ripple with the drops; on a bright morning a thin steam curls off the cafe's cups.
//   * A CALM SURPRISE, now and then (by the walk's seconds): a market cat curls on a crate and watches, shy of her coming close; a delivery
//     bicycle crosses the square and rings its bell twice. Nothing is counted; none of it is a platform or a prompt.
// Everything is pure in the walk's seconds and hash01 (no random call, no clock read here). Under reduced motion the meow, landing and
// puddle show nothing (their sounds still play), there is no shower, cat or bicycle, and the cup steam stands still. Lite and bare draw none
// (fest is not made). Everything is made once, a pool of FX_N particles that is reused; nothing is made later.
// =============================================================================
import { hash01 } from './warehouselook.js';
import { STALLS, FOUNTAIN, MUSICIAN, CAFE, CLIMB_STACK, CLIMB_STACKS, FRUIT_CRATE, PIGEON_PATCH, stallById, fromStall, awningHeight, AWNING } from './marketplan.js';

export const VSALT = 719;
const ss = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const PI = Math.PI;

// the cells (pass 11 holds 0..17 on the same sheet)
export const VCELLS = Object.freeze({ ring: 18, drop: 19, appleA: 20, appleB: 21, catCurl: 22, catUp: 23, bikeA: 24, bikeB: 25, steam: 26, tarp: 27 });
const SHOPS = STALLS.filter((s) => s.w > 0);
export const VN = Object.freeze({ fx: 44, pud: 10, tarp: SHOPS.length, cup: 6, cat: 1, bike: 1 });
export const VOICE_COUNT = Object.values(VN).reduce((a, b) => a + b, 0);

export const VOICE = Object.freeze({
  fountainY: 2.5, // m above the ground: where the toss starts (the spire's bowl)
  waterY: 1.0, // the basin's water
  drops: 12,
  puddleSpeed: 2.2, // m/s: running, not strolling
  puddleGap: 0.3,
  stackNear: 0.9, // a landing this near a crate stack, up on it
  appleNear: 3.2, // a landing this near the fruit stall's crate
  appleGap: 8,
  catPeriod: 150, catFrom: 20, catTo: 100, catShy: 2.4, catSize: 0.85,
  bikePeriod: 110, bikeRide: 8, bikeLane: -5.4, bikeHalf: 17, bikeSize: 2.6,
  cupY: 0.86, // m: a cup's rim on a cafe table
  tarpSize: 0.4, // m wider than the stall
});

// the pictures, painted into the sheet by marketfest.js: helpers { g, at, R, E, glow }
export function paintVoice(/** @type {import('../types/marketvoice.js').VoicePaint} */ { g, at, R, E }) {
  at(VCELLS.ring, () => { g.strokeStyle = 'rgba(235,245,255,0.95)'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(16, 26, 14.5, 4.6, 0, 0, 6.3); g.stroke(); g.strokeStyle = 'rgba(235,245,255,0.55)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(16, 26, 8, 2.6, 0, 0, 6.3); g.stroke(); });
  at(VCELLS.drop, () => { E('#ffffff', 16, 18, 4.6, 5.6); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(16, 6); g.lineTo(20.2, 16); g.lineTo(11.8, 16); g.fill(); E('rgba(150,190,230,0.8)', 17, 20, 2, 2.6); });
  const apple = (/** @type {number} */ hx) => () => { E('#b02a22', 16, 21, 8.6, 8.2); E('#cf3a2e', 15, 20, 7, 7); E('#ffd8c8', hx, 17, 2.2, 1.8); R('#5a3a1c', 15.2, 10, 1.8, 5); E('#4f9a38', 20, 11, 3.6, 1.8); };
  at(VCELLS.appleA, apple(12)); at(VCELLS.appleB, apple(20));
  const cat = (/** @type {boolean} */ up) => () => {
    const hy = up ? 12.5 : 20; // the head, tucked or lifted
    E('#3a3f46', 15, 23, 14.6, 8.6); E('#3a3f46', 24.5, hy, 7.2, 6.8); // pass 13: a dark rim all round, so the grey cat reads on grey cobbles
    E('#8e949c', 15, 23, 13, 7); E('#c9ced4', 15, 21, 11, 4.6); // the curled body, a pale back
    g.strokeStyle = '#5f656d'; g.lineWidth = 1.6; for (const x of [8, 12, 16, 20]) { g.beginPath(); g.moveTo(x, 17.5); g.lineTo(x - 1, 23); g.stroke(); }
    g.strokeStyle = '#8e949c'; g.lineWidth = 3.4; g.beginPath(); g.arc(15, 24, 12.4, 2.5, 5.9, true); g.stroke(); // the tail round the front
    R('#f4efe4', 24, 25.5, 5, 3.2); // a white paw
    E('#8e949c', 24.5, hy, 5.6, 5.2); R('#c9ced4', 22, hy + 1, 5, 3);
    g.fillStyle = '#8e949c'; g.beginPath(); g.moveTo(20.2, hy - 3); g.lineTo(21.2, hy - 8.4); g.lineTo(24, hy - 4.6); g.fill(); g.beginPath(); g.moveTo(25.2, hy - 4.6); g.lineTo(28, hy - 8.4); g.lineTo(29.2, hy - 2.6); g.fill();
    if (up) { E('#2a2218', 22.6, hy - 0.4, 0.9, 1.2); E('#2a2218', 27, hy - 0.4, 0.9, 1.2); } else { g.strokeStyle = '#2a2218'; g.lineWidth = 1; g.beginPath(); g.moveTo(21.6, hy); g.lineTo(23.8, hy); g.moveTo(26, hy); g.lineTo(28.2, hy); g.stroke(); }
    E('#e8a8a8', 25.4, hy + 1.8, 0.8, 0.6);
  };
  at(VCELLS.catCurl, cat(false)); at(VCELLS.catUp, cat(true));
  const bike = (/** @type {number} */ a) => () => {
    g.lineCap = 'round'; g.strokeStyle = 'rgba(252,248,236,0.85)'; g.lineWidth = 4.6; // pass 13: a pale halo under the dark lines, and bolder lines, so the bicycle reads
    for (const x of [7.5, 25]) { g.beginPath(); g.arc(x, 24.5, 5.6, 0, 6.3); g.stroke(); }
    g.beginPath(); g.moveTo(7.5, 24.5); g.lineTo(14, 15); g.lineTo(22, 15); g.lineTo(25, 24.5); g.moveTo(14, 15); g.lineTo(15.5, 24.5); g.lineTo(7.5, 24.5); g.moveTo(22, 15); g.lineTo(21, 11); g.stroke();
    g.strokeStyle = '#2a2420'; g.lineWidth = 2.5;
    for (const x of [7.5, 25]) { g.beginPath(); g.arc(x, 24.5, 5.6, 0, 6.3); g.stroke(); g.lineWidth = 1; for (let k = 0; k < 3; k++) { const q = a * 0.5 + k * 1.05; g.beginPath(); g.moveTo(x + Math.cos(q) * 5.4, 24.5 + Math.sin(q) * 5.4); g.lineTo(x - Math.cos(q) * 5.4, 24.5 - Math.sin(q) * 5.4); g.stroke(); } g.lineWidth = 2.5; }
    g.strokeStyle = '#2e78d0'; g.lineWidth = 2.8; g.beginPath(); g.moveTo(7.5, 24.5); g.lineTo(14, 15); g.lineTo(22, 15); g.lineTo(25, 24.5); g.moveTo(14, 15); g.lineTo(15.5, 24.5); g.lineTo(7.5, 24.5); g.moveTo(22, 15); g.lineTo(21, 11); g.stroke();
    R('#2a2420', 12, 13.2, 5.5, 1.8); // the saddle
    R('#c8503a', 14, 5.6, 5, 8); E('#e8b890', 18.4, 3.6, 2.6, 2.8); E('#3a2418', 17.6, 2.2, 2.9, 1.8); // her back, head and cap
    g.strokeStyle = '#c8503a'; g.lineWidth = 2; g.beginPath(); g.moveTo(18, 8); g.lineTo(21.5, 11); g.stroke(); // an arm to the bar
    g.strokeStyle = '#4a4a5c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(14.5, 13); g.lineTo(17 + a * 1.4, 19); g.lineTo(15.5 + a * 2, 23); g.stroke();
    R('#a8803c', 25, 12.4, 6, 4.4); E('#d8a050', 28, 11.6, 3.4, 1.8); // a basket with a loaf
  };
  at(VCELLS.bikeA, bike(0)); at(VCELLS.bikeB, bike(1));
  at(VCELLS.steam, () => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 15.5); q.addColorStop(0, 'rgba(252,253,255,0.95)'); q.addColorStop(0.5, 'rgba(228,233,243,0.78)'); q.addColorStop(0.82, 'rgba(176,186,206,0.4)'); q.addColorStop(1, 'rgba(176,186,206,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); });
  at(VCELLS.tarp, () => { R('#5d7f9f', 0, 0, 32, 5.6); for (let x = 0; x < 32; x += 8) R('#8fb0cc', x, 0, 4, 5.6); R('#3e5a76', 0, 4.6, 32, 1.1); for (let x = 2; x < 32; x += 4) E('#5d7f9f', x, 5.6, 2, 1.2); R('rgba(255,255,255,0.35)', 0, 1, 32, 0.8); });
}

// createVoice(h) -> { update, meow, land, state, reset }; h = { put, alpha, tintOf, I (the first slot of each group), gy, reduced, night, flipOf, puddles, force }
export function createVoice(/** @type {import('../types/marketvoice.js').VoiceHooks} */ h) {
  const { put, alpha, tintOf, I, gy } = h;
  const reduced = !!h.reduced;
  const night = !!h.night;
  const force = h.force ?? null; // a picture's choice: 'cat' holds the market cat on its crate, 'bike' the bicycle mid-lane
  const FY = gy + VOICE.fountainY; const WY = gy + VOICE.waterY;
  // the pool: every particle, reused in turn
  const P = Array.from({ length: VN.fx }, () => ({ t0: -1, delay: 0, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, floor: 0, cell: 0, s0: 0.1, s1: 0.1, a: 1, c: /** @type {number[] | null} */ (null), feet: false, roll: 0, dx: 0, dz: 0, fade: 0.3 }));
  let head = 0; let seq = 1; let clock = 0;
  const WHITE = [1, 1, 1];
  const take = (/** @type {Partial<typeof P[number]>} */ o) => { const p = P[head]; head = (head + 1) % VN.fx; seq++; return Object.assign(p, { t0: clock, delay: 0, g: 0, vx: 0, vy: 0, vz: 0, floor: gy, a: 1, c: WHITE, feet: false, roll: 0, fade: 0.3 }, o); };
  const hh = (/** @type {number} */ k) => hash01(seq, k, VSALT);
  const state = { meows: 0, lands: 0, knocks: 0, apples: 0, splashes: 0, tarps: 0, cat: 0, bike: 0, bells: 0, last: { x: 0, z: 0, set: false }, speed: 0, puddleAt: -9, appleAt: -99, rung: -1, steam: 0, live: 0 };
  let meowed = false; let landed = false;

  // a drop thrown up from (x, y, z), landing on `floor` after its flight, and a ring where it lands
  /** @param {number} x @param {number} y @param {number} z @param {number} vx @param {number} vy @param {number} vz @param {number} floor @param {number} size @param {number} ring */
  const toss = (x, y, z, vx, vy, vz, floor, size, ring, delay = 0) => {
    const g = 9;
    const fall = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, y - floor))) / g;
    take({ delay, life: fall, x, y, z, vx, vy, vz, g, floor, cell: VCELLS.drop, s0: size, s1: size * 0.85, a: 0.95, fade: 0.05 });
    if (ring) take({ delay: delay + fall, life: 0.9, x: x + vx * fall, y: floor, z: z + vz * fall, cell: VCELLS.ring, s0: 0.18, s1: ring, a: 0.8, feet: true, fade: 0.6 });
  };
  const puff = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ i, /** @type {number[]} */ c, /** @type {number} */ a) => take({ delay: 0.02 * i, life: 1.1, x: x + (hh(70 + i) - 0.5) * 0.4, y, z: z + (hh(71 + i) - 0.5) * 0.4, vx: (hh(72 + i) - 0.5) * 0.5, vy: 0.3 + 0.2 * hh(73 + i), vz: (hh(74 + i) - 0.5) * 0.5, cell: 3, s0: 0.25, s1: 0.8 + 0.3 * hh(75 + i), a, c, fade: 0.7 });

  /** @param {{ x: number, z: number }} cat @param {import('../types/marketvoice.js').VoiceSound | null | undefined} sound */
  function doMeow(cat, sound) {
    state.meows++;
    sound?.voice?.('coo', Math.hypot(cat.x - PIGEON_PATCH.x, cat.z - PIGEON_PATCH.z));
    sound?.voice?.('fiddle', Math.hypot(cat.x - MUSICIAN.x, cat.z - MUSICIAN.z));
    if (reduced) return;
    for (let i = 0; i < VOICE.drops; i++) { // the fountain tosses higher: drops over the basin, each a ring where it falls
      const a = i * 2.4 + hh(1) * 3; const out = 0.7 + 0.8 * hh(2 + i);
      toss(FOUNTAIN.x + Math.cos(a) * 0.3, FY, FOUNTAIN.z + Math.sin(a) * 0.3, Math.cos(a) * out, 2.6 + 1.2 * hh(3 + i), Math.sin(a) * out, WY, 0.32, 1.0, 0.06 * i);
    }
    for (let i = 0; i < 2; i++) take({ delay: 0.9 + 0.35 * i, life: 2.1, x: MUSICIAN.x + 0.2 + 0.25 * i, y: gy + 1.5, z: MUSICIAN.z + 0.1, vx: 0.12 * (i ? 1 : -1), vy: 0.42, cell: 6, s0: 0.28, s1: 0.3, a: 0.95, c: i ? [0.7, 0.9, 1] : [1, 0.85, 0.4], fade: 0.5 }); // the fiddler's two notes
  }
  /** @param {import('../types/marketvoice.js').VoiceCat} cat @param {import('../types/marketvoice.js').VoiceSound | null | undefined} sound */
  function doLand(cat, sound) {
    state.lands++;
    for (const s of CLIMB_STACKS) {
      if (Math.hypot(s.x - cat.x, s.z - cat.z) < VOICE.stackNear && cat.y - gy > CLIMB_STACK.h * 0.5) {
        state.knocks++;
        sound?.voice?.('knock', Math.hypot(s.x - cat.x, s.z - cat.z));
        if (reduced) break;
        const flour = s.stall === 'baker';
        for (let i = 0; i < 5; i++) puff(s.x, gy + CLIMB_STACK.h + 0.1, s.z, i, flour ? [1, 1, 0.97] : [0.82, 0.72, 0.56], flour ? 0.95 : 0.75);
        break;
      }
    }
    if (reduced) return;
    const c = fromStall(stallById('fruit'), FRUIT_CRATE.lx, FRUIT_CRATE.lz);
    if (Math.hypot(c.x - cat.x, c.z - cat.z) < VOICE.appleNear && clock - state.appleAt > VOICE.appleGap) { // an apple rolls a short way off and stops
      state.appleAt = clock; state.apples++;
      const fs = /** @type {NonNullable<ReturnType<typeof stallById>>} */ (stallById('fruit')); // out of its end and across the front, where she can see it: the stall's face and its crate's side
      let dx = fs.face.x * 0.8 + (c.x - fs.at.x) * 0.35; let dz = fs.face.z * 0.8 + (c.z - fs.at.z) * 0.35; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      take({ life: 3.6, x: c.x + fs.face.x * 0.5, y: gy, z: c.z + fs.face.z * 0.5, dx, dz, roll: 2.2, cell: VCELLS.appleA, s0: 0.42, s1: 0.42, a: 1, feet: true, fade: 1 });
    }
  }
  /** @param {import('../types/marketvoice.js').VoiceCat} cat @param {number} dt */
  function doPuddle(cat, dt) {
    if (dt <= 0 || reduced) { state.last.x = cat.x; state.last.z = cat.z; state.last.set = true; return; }
    const L = state.last;
    state.speed = L.set ? Math.hypot(cat.x - L.x, cat.z - L.z) / dt : 0;
    const dx = L.set ? cat.x - L.x : 0; const dz = L.set ? cat.z - L.z : 0;
    L.x = cat.x; L.z = cat.z; L.set = true;
    if (state.speed < VOICE.puddleSpeed || state.speed > 14 || clock - state.puddleAt < VOICE.puddleGap || cat.y - gy > 0.3) return;
    const pd = h.puddles ?? [];
    for (let i = 0; i < pd.length; i++) {
      const p = pd[i]; const ex = (cat.x - p.x) / (p.rx || 1); const ez = (cat.z - p.z) / (p.rz || 1);
      if (ex * ex + ez * ez > 1.2) continue;
      state.puddleAt = clock; state.splashes++;
      const l = Math.hypot(dx, dz) || 1;
      for (let k = 0; k < 5; k++) { const a = hh(10 + k) * 6.3; toss(cat.x, gy + 0.12, cat.z, Math.cos(a) * 0.7 + (dx / l) * 1.1, 1.5 + hh(11 + k) * 1.3, Math.sin(a) * 0.7 + (dz / l) * 1.1, gy, 0.09, 0.3, 0.02 * k); }
      take({ life: 0.8, x: cat.x, y: gy, z: cat.z, cell: VCELLS.ring, s0: 0.2, s1: 0.75, a: 0.85, feet: true, fade: 0.6 });
      return;
    }
  }

  // the stalls' canopies and the puddles' rain rings (the weather's wet), the cafe's steam (a bright morning)
  const tarp = SHOPS.map((s, i) => { const lz = s.d / 2 + AWNING.front; const p = fromStall(s, 0, lz); return { x: p.x, z: p.z, top: awningHeight(s, 0, lz) - 0.06, size: s.w + VOICE.tarpSize, order: (i * 0.37) % 1 }; });
  const cups = /** @type {{ x: number, z: number, k: number }[]} */ ([]);
  CAFE.tables.forEach((t, i) => { cups.push({ x: t.x + 0.16, z: t.z + 0.08, k: i * 2 }, { x: t.x - 0.14, z: t.z - 0.1, k: i * 2 + 1 }); });
  const rains = (/** @type {import('../types/marketvoice.js').VoicePuddle[]} */ puds, /** @type {number} */ wet, /** @type {number} */ t) => {
    for (let i = 0; i < VN.pud; i++) {
      const j = I.pud + i; const p = puds[(i >> 1) % Math.max(1, puds.length)];
      if (!p || wet < 0.05 || reduced) { alpha[j] = 0; continue; }
      const per = 1.5 + 0.5 * hash01(i, 5, VSALT);
      const q = ((t + hash01(i, 6, VSALT) * per) % per) / per;
      const ox = (hash01(i, 7, VSALT) - 0.5) * 1.3 * p.rx; const oz = (hash01(i, 8, VSALT) - 0.5) * 1.3 * p.rz;
      put(j, p.x + ox, gy, p.z + oz, 0.2 + 0.5 * q, VCELLS.ring, 0.75 * wet * (1 - q) * Math.min(1, q * 8), 0);
    }
  };

  /** @param {number} t */
  function flush(t) {
    for (let i = 0; i < VN.fx; i++) {
      const p = P[i]; const j = I.fx + i;
      const a = clock - p.t0 - p.delay;
      if (p.t0 < 0 || a < 0 || a > p.life) { alpha[j] = 0; continue; }
      const u = a / p.life;
      const s = p.s0 + (p.s1 - p.s0) * u;
      const al = p.a * Math.min(1, a / 0.06, (p.life - a) / p.fade);
      tintOf(j, /** @type {number[]} */ (p.c));
      if (p.roll) { // an apple rolls: it eases to a stop, the picture turning as it goes
        const d = p.roll * (1 - (1 - Math.min(1, u * 1.3)) ** 2);
        put(j, p.x + p.dx * d, gy, p.z + p.dz * d, s, Math.floor(d * 9) % 2 ? VCELLS.appleB : VCELLS.appleA, al, 0);
      } else {
        const y = p.g ? Math.max(p.floor, p.y + p.vy * a - 0.5 * p.g * a * a) : p.y + p.vy * a;
        put(j, p.x + p.vx * a, p.feet ? y : y - s * 0.5, p.z + p.vz * a, s, p.cell, al, 0);
      }
    }
    void t;
  }

  return {
    state,
    meow() { meowed = true; },
    land() { landed = true; },
    // update(dt, t, cat, part, wet, sound, camera flip function): `part` the day's part (0 morning .. 1 evening), `wet` the shower's weight
    /** @param {number} dt @param {number} t @param {{ x: number, z: number } | null | undefined} cat @param {number} part @param {number} wet @param {import('../types/marketvoice.js').VoiceSound | null | undefined} sound @param {((dx: number, dz: number) => number) | null | undefined} flipOf */
    update(dt, t, cat, part, wet, sound, flipOf) {
      clock = t;
      const act = !!cat;
      if (!act) { meowed = landed = false; state.last.set = false; }
      if (act && meowed) doMeow(cat, sound);
      if (act && landed) doLand(/** @type {import('../types/marketvoice.js').VoiceCat} */ (cat), sound);
      meowed = landed = false;
      if (act) doPuddle(/** @type {import('../types/marketvoice.js').VoiceCat} */ (cat), dt);
      // canopies: pulled one by one as the shower thickens
      let pulled = 0;
      for (let i = 0; i < VN.tarp; i++) {
        const k = tarp[i]; const w = reduced ? 0 : ss(0.12 + 0.3 * k.order, 0.34 + 0.3 * k.order, wet);
        if (w > 0.5) pulled++;
        put(I.tarp + i, k.x, gy + k.top - k.size, k.z, k.size, VCELLS.tarp, w > 0.02 ? Math.min(1, w * 1.4) : 0, 0);
      }
      state.tarps = pulled;
      rains(h.puddles ?? [], wet, t);
      // steam off the cafe's cups on a bright morning, a thread of it rising
      const morning = (1 - ss(0.22, 0.5, part)) * (1 - ss(0.1, 0.5, wet));
      state.steam = morning;
      for (let i = 0; i < VN.cup; i++) {
        const c = cups[i]; const j = I.cup + i;
        const f = reduced ? 0.5 : (t * 0.22 + i * 0.37) % 1;
        const al = morning * 0.85 * Math.sin(PI * f);
        if (!(al > 0.02)) { alpha[j] = 0; continue; }
        tintOf(j, WHITE);
        put(j, c.x + (reduced ? 0 : Math.sin(t * 0.8 + i * 2) * 0.05 * f), gy + VOICE.cupY + f * 0.55, c.z, 0.28 + 0.4 * f, VCELLS.steam, al, 0);
      }
      // the market cat on its crate, now and then (never at night, never under reduced motion), shy of her coming close
      const cj = I.cat;
      alpha[cj] = 0; state.cat = 0;
      if (!reduced && !night && CLIMB_STACKS.length) {
        const n = Math.floor(t / VOICE.catPeriod); const u = t - n * VOICE.catPeriod;
        const pick = force === 'cat' ? Math.max(0, CLIMB_STACKS.findIndex((s) => s.stall === 'flowers')) : Math.floor(hash01(n, 5, VSALT) * CLIMB_STACKS.length);
        const on = force === 'cat' ? 1 : ss(VOICE.catFrom, VOICE.catFrom + 5, u) * (1 - ss(VOICE.catTo - 5, VOICE.catTo, u));
        if (on > 0.01) {
          const s = CLIMB_STACKS[pick];
          const d = cat ? Math.hypot(cat.x - s.x, cat.z - s.z) : 99;
          const al = on * ss(1.0, VOICE.catShy, d);
          state.cat = al;
          if (al > 0.02) {
            const up = (t % 12) < 3.2 && d < 9; // now and then it lifts its head to look about
            tintOf(cj, WHITE);
            put(cj, s.x, gy + CLIMB_STACK.h + 0.02, s.z, VOICE.catSize * (1 + 0.025 * Math.sin(t * 1.7)), up ? VCELLS.catUp : VCELLS.catCurl, al, hash01(n, 6, VSALT) < 0.5 ? 1 : 0);
          }
        }
      }
      // the delivery bicycle crosses the square and rings its bell twice
      const bj = I.bike;
      alpha[bj] = 0; state.bike = 0;
      if (!reduced && !night) {
        const m = Math.floor((t + 25) / VOICE.bikePeriod); const u = (t + 25) - m * VOICE.bikePeriod;
        const ride = force === 'bike' ? 0.5 : u / VOICE.bikeRide;
        if (ride >= 0 && ride <= 1) {
          const dir = m % 2 ? 1 : -1;
          const x = dir * (-VOICE.bikeHalf + 2 * VOICE.bikeHalf * ride);
          const fr = Math.floor(t * 8) % 2;
          state.bike = 1;
          tintOf(bj, WHITE);
          put(bj, x, gy + 0.025 * fr, VOICE.bikeLane, VOICE.bikeSize, fr ? VCELLS.bikeA : VCELLS.bikeB, Math.min(1, ride * 12, (1 - ride) * 12), flipOf ? flipOf(dir, 0) : 0);
          if (ride > 0.42 && state.rung !== m) { state.rung = m; state.bells++; sound?.voice?.('bike', cat ? Math.hypot(cat.x - x, cat.z - VOICE.bikeLane) : 99); } // two dings as it passes the fountain
        }
      }
      flush(t);
    },
  };
}
