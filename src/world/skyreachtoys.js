// Skyreach's five toys, what they do (off with ?skychute=0; a lazy file, skychutestage.js only): the wind harp plays a string as a cat walks past it, the cloud
// drums bounce her (each its own note), the pinwheels spin as she runs by, E turns the weathervane (its clouds drift the other way), E at the bubble pipe
// blows bubbles. Every toy answers both cats, at once, the same way. No falls, no danger: a bounce is half a metre, and everything is soft and round.
// Reduced motion: nothing moves, but each toy still sounds (and the drums do not bounce).
import { buildToyParts, BUBBLES } from './skyreachtoyparts.js';
import { HARP, DRUMS, PINWHEELS, PINWHEEL_REACH, VANE, PIPE, near } from './skychuteplan.js';

export const BOUNCE = Object.freeze({ h: 0.5, sec: 0.35 });
const STRINGS_X = Array.from({ length: HARP.strings }, (_, i) => HARP.x0 + ((HARP.x1 - HARP.x0) * i) / (HARP.strings - 1));
const HINT = 2.6; // how near a toy its hint shows (generous)

/** The line a cat standing at (x, z) is shown, and what E does there (null: a hint only). Pure. @param {number} x @param {number} z */
export function toyAt(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  if (near(VANE, x, z) < VANE.reach) return { key: 'toy.vane', act: /** @type {'vane' | 'pipe' | null} */ ('vane') };
  if (near(PIPE, x, z) < PIPE.reach) return { key: 'toy.pipe', act: /** @type {'vane' | 'pipe' | null} */ ('pipe') };
  if (DRUMS.some((d) => near(d, x, z) < d.r + HINT - 1)) return { key: 'toy.drum', act: null };
  if (x > HARP.x0 - 1 && x < HARP.x1 + 1 && Math.abs(z - HARP.z) < HARP.reach + 0.6) return { key: 'toy.harp', act: null };
  if (PINWHEELS.some((w) => near(w, x, z) < HINT)) return { key: 'toy.pinwheels', act: null };
  return null;
}

/**
 * @param {import('three').Object3D} scene
 * @param {{ reduced?: () => boolean, sound?: ReturnType<typeof import('./skychutesound.js').createChuteSound> | null, lite?: boolean }} [o]
 */
export function createSkyreachToys(scene, o = {}) {
  const parts = buildToyParts(scene, { lite: o.lite });
  const reduced = () => !!o.reduced?.();
  const play = (/** @type {Parameters<NonNullable<typeof o.sound>['play']>[0]} */ name, /** @type {number} */ i = 0) => { try { o.sound?.play(name, i); } catch { /* a sound never stops a toy */ } };
  /** @type {{ x: number, z: number, side: number, drum: number, bounce: number }[]} */
  const cats = [];
  const wiggle = new Array(HARP.strings).fill(0);
  const squash = new Array(DRUMS.length).fill(0);
  const spin = new Array(PINWHEELS.length).fill(0);
  let whirrIn = 0, vaneAt = 0, vaneTo = 0, cloudT = 0;
  /** @type {{ t: number, x: number, z: number, live: boolean }[]} */
  const bubbles = Array.from({ length: BUBBLES }, () => ({ t: 0, x: 0, z: 0, live: false }));
  let blown = 0;

  /** Which string gap a cat stands in: -1 west of the first, n-1 past the last. @param {number} x */
  const sideOf = (x) => { let s = -1; for (let i = 0; i < STRINGS_X.length; i++) if (x >= STRINGS_X[i]) s = i; return s; };

  function blow() {
    play('bubble');
    if (reduced()) return;
    for (let k = 0; k < 8; k++) {
      const b = bubbles[blown++ % BUBBLES];
      b.t = -k * 0.15; b.x = 0.35 + (k % 3) * 0.08; b.z = ((k % 4) - 1.5) * 0.12; b.live = true;
    }
  }

  return {
    parts,
    /** @param {number} x @param {number} z */
    promptAt(x, z) { return toyAt(x, z)?.key ?? null; },
    /** E pressed by a cat at (x, z): true when a toy took it. @param {number} x @param {number} z */
    interact(x, z) {
      const t = toyAt(x, z);
      if (t?.act === 'vane') { vaneTo += Math.PI / 2; play('vane'); if (reduced()) vaneAt = vaneTo; return true; }
      if (t?.act === 'pipe') { blow(); return true; }
      return false;
    },
    /** How high cat i bounces now (0 on the grass). @param {number} i */
    lift(i) { const c = cats[i]; return c && c.bounce > 0 ? BOUNCE.h * Math.sin(Math.PI * (1 - c.bounce / BOUNCE.sec)) : 0; },
    /** @param {number} _t @param {number} dt @param {({ x: number, z: number } | null)[]} at where the cats are */
    update(_t, dt, at) {
      dt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
      const still = reduced();
      let fastest = 0;
      for (let i = 0; i < at.length; i++) {
        const p = at[i];
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) { cats[i] = cats[i] ?? { x: 0, z: 0, side: -2, drum: -1, bounce: 0 }; cats[i].side = -2; cats[i].drum = -1; continue; }
        const c = (cats[i] = cats[i] ?? { x: p.x, z: p.z, side: -2, drum: -1, bounce: 0 });
        const speed = dt > 0 ? Math.hypot(p.x - c.x, p.z - c.z) / dt : 0;
        // the harp: a string plays as she crosses its line beside the frame
        const by = Math.abs(p.z - HARP.z) < HARP.reach && p.x > HARP.x0 - 1 && p.x < HARP.x1 + 1;
        const side = by ? sideOf(p.x) : -2;
        if (by && c.side !== -2 && side !== c.side) {
          const lo = Math.min(side, c.side), hi = Math.max(side, c.side);
          for (let s = lo + 1; s <= hi; s++) if (s >= 0) { play('string', s); wiggle[s] = 1; }
        }
        c.side = side;
        // the drums: stepping onto one bounces her and sounds its note
        const d = DRUMS.findIndex((dr) => near(dr, p.x, p.z) < dr.r);
        if (d >= 0 && d !== c.drum) { play('drum', DRUMS[d].note); squash[d] = 1; if (!still) c.bounce = BOUNCE.sec; }
        c.drum = d;
        c.bounce = Math.max(0, c.bounce - dt);
        // the pinwheels: the quicker she passes, the quicker they turn
        if (PINWHEELS.some((w) => near(w, p.x, p.z) < PINWHEEL_REACH)) fastest = Math.max(fastest, speed);
        c.x = p.x; c.z = p.z;
      }
      cats.length = at.length;
      whirrIn = Math.max(0, whirrIn - dt);
      if (fastest > 1.5 && whirrIn === 0) { play('whirr'); whirrIn = 0.9; }
      for (let k = 0; k < spin.length; k++) spin[k] = Math.max(spin[k] * Math.exp(-0.8 * dt), Math.min(fastest, 6) * (1 + (k % 3) * 0.15));
      if (still) { for (const w of parts.wheels) w.rotation.z = 0; } else parts.wheels.forEach((w, k) => { w.rotation.z += spin[k] * dt; });
      // the harp's strings wiggle, the drums squash, the vane eases round, the clouds drift the other way
      for (let s = 0; s < wiggle.length; s++) {
        wiggle[s] = Math.max(0, wiggle[s] - dt * 1.5);
        parts.strings[s].rotation.z = still ? 0 : 0.08 * wiggle[s] * Math.sin(wiggle[s] * 40);
      }
      for (let k = 0; k < squash.length; k++) { squash[k] = Math.max(0, squash[k] - dt * 3); parts.drums[k].scale.y = still ? 1 : 1 - 0.25 * Math.sin(Math.PI * squash[k]); }
      vaneAt = still ? vaneTo : vaneAt + (vaneTo - vaneAt) * Math.min(1, dt * 3);
      parts.arrow.rotation.y = vaneAt;
      if (!still) cloudT += dt * 0.15;
      parts.clouds.forEach((c, k) => { const a = -vaneAt - cloudT + (k * Math.PI * 2) / 3; c.position.set(Math.cos(a) * 2.6, 3 + 0.3 * k, Math.sin(a) * 2.6); });
      // the bubbles rise, sway and pop
      for (let k = 0; k < BUBBLES; k++) {
        const b = bubbles[k], m = parts.bubbles[k];
        if (!b.live) { m.visible = false; continue; }
        b.t += dt;
        if (still || b.t > 2.6) { b.live = false; m.visible = false; continue; }
        m.visible = b.t > 0;
        const u = Math.max(0, b.t);
        m.position.set(b.x + u * 0.5 + Math.sin(u * 3 + k) * 0.12, 1.05 + u * 0.8, b.z + Math.cos(u * 2.5 + k) * 0.12);
        m.scale.setScalar(0.6 + Math.min(u, 0.5));
      }
    },
    dispose() { parts.dispose(); },
  };
}
