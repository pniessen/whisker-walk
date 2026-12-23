// LIVELY WORLDS: WHAT EACH PLAYTHING DOES. For every kind in playkinds.js: `press` (her E, Cross or touch, a hop on it, a landing on its seat), and `tick`
// (every frame, the moving part easing back to rest). The press count `n` picks the answer: the first press does one thing, the second another, the third a
// third, and round again. Under reduced motion every part goes straight to where it ends (no swinging, spinning or bobbing) and the sound still plays.
// The cat is never moved and never held: she can always walk off. play.js owns the clock, the touches and the pay.
import { tune } from './playsound.js';

/** @typedef {import('./playkinds.js').Built} Built */
/** @typedef {import('./playsound.js').Tone} Tone */
/** @typedef {{ x: number, z: number, r: number }} Spot */
/**
 * @typedef {{ id: string, kind: string, x: number, y: number, z: number, yaw: number, s: number, b: Built, n: number, t: number, clock: number, amp: number, w: number, a: number, aim: number, hits: number[], mel: number[], sat: number[], duo: boolean, ph: number, bx: number, bz: number, vx: number, vz: number, roam: number, knock: number, look: number, looks: string[] | null, steps: [number, number][], c: number }} Play
 */
/**
 * @typedef {{ play: (n: string | Tone[]) => boolean, burst: (st: Play, lx: number, ly: number, lz: number, hex: number, count: number, o?: { speed?: number, gravity?: number, ttl?: number, size?: number }) => void, burstAt: (x: number, y: number, z: number, hex: number, count: number, o?: { speed?: number, gravity?: number, ttl?: number, size?: number }) => void, reduced: boolean, two: boolean, toast: (label: string) => void, scenics: { id?: string, x: number, z: number, label: string }[], colliders: Spot[], groundY: (x: number, z: number) => number, cat: { x: number, z: number } }} Env
 */
/** @typedef {{ press: (st: Play, e: Env) => void, tick: (st: Play, dt: number, e: Env) => void, step?: (st: Play, i: number, e: Env) => void, bump?: (st: Play, dx: number, dz: number, speed: number, e: Env) => void }} Act */

/** What the walk's log says when she plays with each kind the first time (the 'play' award). */
export const PLAY_LABELS = Object.freeze(/** @type {Record<string, string>} */ ({
  bell: 'a bell rung', bells: 'a tune on the bells', chimes: 'the chimes batted', drum: 'a drum thumped', pump: 'a splash from the pump', windmill: 'a windmill spun',
  swing: 'a swing pushed', seesaw: 'a plank tipped', awning: 'a bouncy awning', branch: 'a bouncy branch', pulley: 'a basket hauled up', ball: 'a ball batted',
  pile: 'a jump in the pile', stones: 'the singing stones', lid: 'a peek under the lid', lamp: 'a lamp lit', kite: 'a kite tugged', telescope: 'a look through the telescope',
}));

const v3 = (/** @type {Play} */ st) => (st.n - 1) % 3; // which answer this press gives: 0, 1 or 2
const part = (/** @type {Play} */ st, /** @type {string} */ name) => st.b.parts[name];
const ring = (/** @type {number} */ t, /** @type {number} */ f, /** @type {number} */ k) => (t < 0 ? 0 : Math.sin(t * f) * Math.exp(-t * k)); // a struck thing's swing, dying away
const ease = (/** @type {number} */ x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };

/** A thing that swings from the top when struck (one bell). */
const bell = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(['bell', 'bell2', 'bell3'][v]);
    st.amp = [0.35, 0.55, 0.8][v];
    if (v === 2) e.burst(st, 0, 1.3, 0, 0xffe08a, 14);
    if (e.two) { e.play('duet'); e.burst(st, 0, 1.5, 0, 0xfff0b0, 10); } // two cats ring together: a chord
  },
  tick(st) { part(st, 'bell').rotation.x = st.amp * ring(st.t, 7, 1.1); },
});

/** A row of five tuned bells: up the scale, a little tune, then all at once. Two cats: the tune comes with its harmony. */
const TUNES = [[0, 1, 2, 3, 4], [4, 2, 3, 1, 2, 0], [0, 2, 4]];
const bells = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st), notes = TUNES[v], gap = v === 2 ? 0 : 0.18;
    e.play(tune(notes, gap));
    st.hits = [9, 9, 9, 9, 9];
    notes.forEach((n, i) => { const k = n % 5; st.hits[k] = Math.min(st.hits[k], i * gap); });
    if (v === 2) e.burst(st, 0, 1.2, 0, 0xffe08a, 16);
    if (e.two) { e.play(tune(notes.map((n) => n + 2), gap)); e.burst(st, 0, 1.6, 0, 0xfff0b0, 12); }
  },
  tick(st) { for (let i = 0; i < 5; i++) part(st, `b${i}`).rotation.x = 0.45 * ring(st.t - (st.hits[i] ?? 9), 10, 2.5); },
});

/** Hanging tubes that clatter together. */
const chimes = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(v ? 'chimes2' : 'chimes');
    if (v === 2) { e.play('tinkle'); e.burst(st, 0, 1.2, 0, 0xdfeeff, 12); }
    st.amp = [0.3, 0.45, 0.7][v];
  },
  tick(st) {
    for (let i = 0; i < 5; i++) {
      const p = part(st, `t${i}`);
      p.rotation.x = st.amp * ring(st.t, 9 + i * 0.7, 1.3);
      p.rotation.z = st.amp * 0.6 * ring(st.t + i * 0.05, 8 - i * 0.5, 1.3);
    }
  },
});

/** A drum or barrel: one thump, two, then a roll. */
const drum = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(['thump', 'thump2', 'roll'][v]);
    st.hits = [[0], [0, 0.18], [0, 0.07, 0.14, 0.21, 0.28, 0.35]][v];
    if (v === 2) e.burst(st, 0, 0.65, 0, 0xd8c8a8, 10, { speed: 1.2 });
  },
  tick(st) {
    const sq = st.hits.reduce((a, h) => a + (st.t > h ? 0.09 * Math.exp(-(st.t - h) * 14) : 0), 0);
    part(st, 'body').scale.set(1 + sq / 2, 1 - sq, 1 + sq / 2);
  },
});

/** A pump at a trough: a splash, a bigger one, then a fountain. */
const pump = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(v === 1 ? 'gurgle' : 'splash');
    if (v === 2) e.play('pop');
    e.burst(st, 0, 0.85, 0.36, 0x8cc8f0, [10, 18, 30][v], { speed: [1.2, 1.8, 2.8][v], gravity: 6 });
  },
  tick(st) { part(st, 'handle').rotation.x = 0.55 * Math.sin(ease(st.t / 0.6) * Math.PI); },
});

/** A wheel or windmill: spin, spin faster, spin back. */
const windmill = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(v === 2 ? 'swoop' : 'whirr');
    if (e.reduced) { part(st, 'rotor').rotation.z += (v === 2 ? -1 : 1) * Math.PI / 4; st.w = 0; return; } // a still step round
    st.w = v === 2 ? -Math.max(6, Math.abs(st.w)) * Math.sign(st.w || 1) : st.w + (v ? 9 : 5) * Math.sign(st.w || 1);
  },
  tick(st, dt) {
    st.w *= Math.exp(-0.35 * dt);
    if (Math.abs(st.w) > 0.01) part(st, 'rotor').rotation.z += st.w * dt;
  },
});

/** A swing: a push, a higher push, then a calm stop. With her in it, it only rocks. */
const swing = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(v === 2 ? 'lower' : 'creak');
    st.aim = v === 2 ? 1 : 0; // 1: slowing on purpose
    st.amp = v === 2 ? st.amp : st.sat.length ? 0.12 : Math.min(0.7, st.amp + (v ? 0.3 : 0.35));
  },
  tick(st, dt) {
    if (st.sat.length) st.amp = Math.min(st.amp, 0.12);
    st.amp *= Math.exp(-(st.aim ? 1.4 : 0.12) * dt);
    part(st, 'seat').rotation.x = st.amp * Math.sin(st.clock * 2.4);
  },
});

/** A seesaw: tip one way, the other, then bounce. One cat on an end: her end goes down. Both ends taken: it see-saws by itself, with a tune. */
const seesaw = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(v === 2 ? 'boing' : 'thunk');
    st.aim = v === 2 ? st.aim : v ? -0.2 : 0.2;
    st.knock = v === 2 ? 2.5 : 0; // a bounce's time left
  },
  tick(st, dt, e) {
    const both = st.sat.includes(-1) && st.sat.includes(1);
    if (both && !st.duo) { e.play('duet'); e.burst(st, 0, 1, 0, 0xffe08a, 16); }
    st.duo = both;
    st.knock = Math.max(0, st.knock - dt);
    const one = st.sat.length === 1 ? -st.sat[0] * 0.1 : null;
    const wave = st.duo ? 0.14 * Math.sin(st.clock * 2.5) : st.knock ? 0.2 * Math.sin(st.knock * 9) * (st.knock / 2.5) : one ?? st.aim;
    if (st.duo) { const ph = Math.floor(st.clock * 2.5 / Math.PI); if (ph !== st.ph) { st.ph = ph; e.play('thunk'); } }
    const target = e.reduced ? (st.duo || st.knock ? 0 : one ?? st.aim) : wave;
    st.a = e.reduced ? target : st.a + (target - st.a) * Math.min(1, dt * 6);
    part(st, 'plank').rotation.z = st.a;
  },
});

/** A springy thing she bounces on (an awning, a low branch): it dips and springs back. */
const springy = (/** @type {string} */ name, /** @type {'y' | 'z'} */ mode, /** @type {number} */ leaf) => /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(v === 2 ? 'pop' : 'boing');
    st.amp = [0.15, 0.25, 0.35][v];
    if (v === 2 || mode === 'z') e.burst(st, mode === 'z' ? 0.6 : 0, mode === 'z' ? 0.9 : 1.05, 0, leaf, v === 2 ? 14 : 6, { gravity: 2, speed: 1 });
  },
  tick(st) {
    const k = st.amp * ring(st.t, 14, 3);
    const p = part(st, name);
    if (mode === 'y') { p.position.y = 0.92 - k * 0.25; p.rotation.x = k * 0.15; } else p.rotation.z = -k * 0.6;
  },
});

/** A rope and pulley: the basket goes up, comes down, and the third time it brings up a fish. */
const pulley = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(v === 1 ? 'lower' : 'lift');
    st.aim = v === 1 ? 0 : 1;
    if (v === 0) part(st, 'fish').visible = false;
    if (v === 2) { part(st, 'fish').visible = true; e.play('pop'); }
  },
  tick(st, dt, e) {
    st.a = e.reduced ? st.aim : st.a + Math.sign(st.aim - st.a) * Math.min(Math.abs(st.aim - st.a), dt * 0.8);
    const y = ease(st.a) * 1.6;
    part(st, 'basket').position.y = y;
    part(st, 'rope').scale.y = Math.max(0.05, 2.3 - (y + 0.48));
    if (st.a > 0.98 && st.aim === 1 && part(st, 'fish').visible && st.t < 4 && st.ph !== st.n) { st.ph = st.n; e.burst(st, 0, 2.2, 0.7, 0xfff0b0, 12); }
  },
});

const BALL_R = 0.2;
/** A ball that rolls where it is batted and bounces off whatever is solid, inside its own patch (roam). */
const ballAct = /** @type {Act} */ ({
  press(st, e) {
    const dx = st.bx - e.cat.x, dz = st.bz - e.cat.z, d = Math.hypot(dx, dz) || 1;
    ballAct.bump?.(st, dx / d, dz / d, [1.4, 2.4, 4.6][v3(st)], e);
    if (v3(st) === 2) e.play('boing');
  },
  bump(st, dx, dz, speed, e) {
    const k = e.reduced ? 0.6 : 1; // a calmer roll under reduced motion
    st.vx = dx * (speed + 1.2) * k;
    st.vz = dz * (speed + 1.2) * k;
    e.play('thunk');
  },
  tick(st, dt, e) {
    const sp = Math.hypot(st.vx, st.vz);
    if (sp < 0.03) return;
    st.bx += st.vx * dt;
    st.bz += st.vz * dt;
    for (const c of e.colliders) bounce(st, c.x, c.z, c.r + BALL_R, 1, e);
    bounce(st, st.x, st.z, st.roam, -1, e); // the edge of its patch, from inside
    const f = Math.exp(-(e.reduced ? 2 : 0.9) * dt);
    st.vx *= f;
    st.vz *= f;
    const p = part(st, 'ball');
    p.position.set((st.bx - st.x) / st.s, (e.groundY(st.bx, st.bz) - st.y) / st.s + BALL_R, (st.bz - st.z) / st.s);
    p.rotation.x += (st.vz * dt) / BALL_R;
    p.rotation.z -= (st.vx * dt) / BALL_R;
  },
});

/** Bounce the ball off a circle: from outside (side 1, a post or a pot) or from inside (side -1, its patch's edge). */
function bounce(/** @type {Play} */ st, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ r, /** @type {number} */ side, /** @type {Env} */ e) {
  const dx = st.bx - cx, dz = st.bz - cz, d = Math.hypot(dx, dz);
  if (!(side > 0 ? d < r : d > r) || d < 1e-6) return;
  const nx = (dx / d) * side, nz = (dz / d) * side; // the way back to free ground
  const vn = st.vx * nx + st.vz * nz;
  st.bx = cx + (dx / d) * (side > 0 ? r + 0.01 : r - 0.01);
  st.bz = cz + (dz / d) * (side > 0 ? r + 0.01 : r - 0.01);
  if (vn >= 0) return;
  st.vx = (st.vx - 2 * vn * nx) * 0.7;
  st.vz = (st.vz - 2 * vn * nz) * 0.7;
  if (Math.abs(vn) > 0.8) e.play('thunk');
}

/** A pile of leaves, hay, snow or sand: she bursts through it and it slowly heaps up again. */
const pile = /** @type {Act} */ ({
  press(st, e) {
    if (st.t < 1.2 && st.n > 1) { st.n--; return; } // still settling from the last one: no second burst yet
    const v = v3(st);
    e.play('rustle');
    if (v === 2) e.play('pop');
    st.t = 0;
    e.burst(st, 0, 0.35, 0, st.c, [18, 26, 40][v], { speed: [1.6, 2.2, 3.4][v], gravity: 2.5, ttl: 1.6 });
  },
  tick(st, dt, e) {
    const k = st.n ? Math.min(1, 0.35 + Math.max(0, st.t - 1) * 0.13) : 1;
    const h = e.reduced || st.t > 0.25 ? k : 1 - (1 - k) * (st.t / 0.25);
    part(st, 'pile').scale.set(1 + (1 - h) * 0.35, h, 1 + (1 - h) * 0.35);
  },
});

/** Stepping stones that each sing a note: she plays them with her paws. A press plays the scale up, then down, then her own last tune back. */
const stones = /** @type {Act} */ ({
  step(st, i, e) {
    e.play(`note${Math.min(7, i)}`);
    st.hits[i] = st.clock;
    st.mel = [...st.mel, i].slice(-8);
  },
  press(st, e) {
    const v = v3(st), n = st.steps.length, up = [...Array(n).keys()];
    const notes = v === 0 ? up : v === 1 ? up.reverse() : st.mel.length ? st.mel : up;
    e.play(tune(notes, 0.22));
    notes.forEach((k, i) => { st.hits[k] = st.clock + i * 0.22; });
  },
  tick(st, _dt, e) {
    for (let i = 0; i < st.steps.length; i++) {
      const since = st.clock - (st.hits[i] ?? -9);
      part(st, `s${i}`).position.y = e.reduced || since < 0 ? 0 : -0.05 * Math.exp(-since * 7) * Math.cos(since * 20);
    }
  },
});

/** A lid (a basket's, a box's): it lifts on a small surprise, a different one each time. */
const lid = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(['pop', 'look', 'tinkle'][v]);
    if (v === 2) e.burst(st, 0, 0.8, 0, 0xffc8e0, 16, { speed: 1.3, gravity: 1 });
  },
  tick(st, dt, e) {
    if (!st.n) return;
    const open = st.t >= 0.2, v = v3(st);
    const aim = open ? -1.9 : 0;
    st.a = e.reduced ? -1.9 : st.a + (aim - st.a) * Math.min(1, dt * 12);
    part(st, 'lid').rotation.x = st.a;
    for (const k of [0, 1]) {
      const s = part(st, `s${k}`);
      s.visible = open && v === k;
      s.position.y = 0.42 + 0.18 * (e.reduced ? 1 : ease((st.t - 0.2) / 0.4));
    }
  },
});

/** A lamp to light: warm, then another glow, then out again. */
const GLOWS = [0xffc860, 0xff9ab4, 0x5a5040];
const lamp = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(v === 2 ? 'dim' : 'glow');
    st.b.glow?.color.setHex(GLOWS[v]);
    if (v < 2) e.burst(st, 0, 1.75, 0, GLOWS[v], 10, { speed: 0.6, gravity: -0.4 });
  },
  tick() {},
});

/** A kite on a line: it rides the air, jumps when tugged, and loops the third time. */
const kite = /** @type {Act} */ ({
  press(st, e) {
    const v = v3(st);
    e.play(v === 2 ? 'swoop' : 'whoosh');
    st.amp = [0.6, 1, 0][v];
  },
  tick(st, _dt, e) {
    const k = part(st, 'kite'), t = st.t, v = st.n ? v3(st) : -1;
    const idle = e.reduced ? 0 : 1;
    const tug = v >= 0 && v < 2 ? st.amp * (e.reduced ? 0.5 : Math.sin(ease(t / 0.9) * Math.PI)) : 0;
    const loop = v === 2 && !e.reduced ? ease(t / 1.6) * Math.PI * 2 : 0;
    k.position.set(Math.sin(st.clock * 0.7) * 0.4 * idle + Math.sin(loop) * 0.8, 4 + tug + Math.sin(st.clock * 1.3) * 0.15 * idle + (1 - Math.cos(loop)) * 0.6, 2.5);
    k.rotation.z = loop + Math.sin(st.clock * 0.9) * 0.15 * idle;
    const line = st.b.line;
    if (line) {
      const a = /** @type {import('three').BufferAttribute} */ (line.geometry.getAttribute('position'));
      a.setXYZ(0, 0, 0.5, 0);
      a.setXYZ(1, k.position.x, k.position.y - 0.3, k.position.z);
      a.needsUpdate = true;
    }
  },
});

/** A telescope: it turns to a far thing (a scenic of the plan, nearest last), sparkles there, and says what it is. */
const telescope = /** @type {Act} */ ({
  press(st, e) {
    const far = e.scenics.filter((s) => (!st.looks || st.looks.includes(s.id ?? '')) && Math.hypot(s.x - st.x, s.z - st.z) > 12)
      .sort((a, b) => Math.hypot(b.x - st.x, b.z - st.z) - Math.hypot(a.x - st.x, a.z - st.z));
    e.play('look');
    if (!far.length) return;
    const s = far[st.look++ % far.length];
    const dx = s.x - st.x, dz = s.z - st.z, cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
    st.aim = Math.atan2(dx * cy - dz * sy, dx * sy + dz * cy); // the far thing's bearing in the telescope's own frame
    e.burstAt(s.x, e.groundY(s.x, s.z) + 2, s.z, 0xffe08a, 18);
    e.toast(`Far off: ${s.label}`);
  },
  tick(st, dt, e) {
    const tube = part(st, 'tube');
    tube.rotation.order = 'YXZ';
    let d = st.aim - tube.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    tube.rotation.y += e.reduced ? d : d * Math.min(1, dt * 3);
    tube.rotation.x = -0.12;
  },
});

/** @type {Record<string, Act>} */
export const ACTS = { bell, bells, chimes, drum, pump, windmill, swing, seesaw, awning: springy('top', 'y', 0xe8dcc0), branch: springy('bough', 'z', 0x7aa04a), pulley, ball: ballAct, pile, stones, lid, lamp, kite, telescope };
