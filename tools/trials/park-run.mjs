// TRIAL ONLY: times every layout of the Meadow Run with the game's own cat mover (createPlayer), headless.
// Run: npx vite-node tools/trials/park-run.mjs
import * as THREE from 'three';
import { createPlayer, zoomTuning, BASE_ZOOM_TUNING, LONG_ZOOM_CHARGE_TIME, LONG_ZOOM_HOLD_TIME } from '../../src/player.js';
import { mulberry32 } from '../../src/rng.js';
import * as C from '../../src/dev/parkruncourse.js';

const LONG = { chargeTime: LONG_ZOOM_CHARGE_TIME, holdTime: LONG_ZOOM_HOLD_TIME };
export const SKILLS = { ordinary: BASE_ZOOM_TUNING, long: LONG };
export const PACES = { slow: 3.2, middle: 4.2, fast: 5.1 };
const DT = 1 / 60;
const deg = (r) => (r * 180) / Math.PI;

// style: 'straight' aims at the hoop; 'keys' rounds the aim to 8 directions; 'wobbly' is 0.3 s late at each hoop
// and drifts up to 35 degrees off, redrawn every 0.4 s.
export function run(course, layout, { skill = 'ordinary', pace = 4.2, style = 'straight', seed = 1, wet = true, trace = null } = {}) {
  const player = createPlayer(new THREE.PerspectiveCamera(), null, { headless: true });
  const cat = new THREE.Object3D();
  player.setAvatar(cat, pace);
  player.enable();
  player.setZoomTuning(SKILLS[skill]);
  const waters = wet ? C.trays(course, layout) : [];
  const colliders = C.boxes(course, layout);
  const list = C.hoops(course, layout);
  cat.position.set(course.pad.x, 0, course.pad.z);
  const rng = mulberry32(seed);
  let t = 0, i = 0, wob = 0, wobAt = 0, hold = 0, last = 0, dashing = 0, lost = [];
  let was = false;
  while (i < list.length && t < 120) {
    const h = list[i];
    let a = Math.atan2(h.z - cat.position.z, h.x - cat.position.x);
    if (style === 'keys') a = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
    if (style === 'wobbly') {
      if (t >= wobAt) { wob = ((rng() * 2 - 1) * 35 * Math.PI) / 180; wobAt = t + 0.4; }
      a += wob;
      if (hold > 0) { a = last; hold -= DT; }
    }
    last = a;
    player.setTouchMove({ x: Math.cos(a), z: Math.sin(a), mag: 1 });
    player.update(DT, colliders, null, waters);
    t += DT;
    if (player.zooming) dashing += DT;
    if (was && !player.zooming) lost.push({ at: i + 1, wet: player.inWater, t });
    was = player.zooming;
    if (trace) trace.push({ t, x: cat.position.x, z: cat.position.z, zoom: player.zooming, wet: player.inWater });
    if (Math.hypot(cat.position.x - h.x, cat.position.z - h.z) < C.HOOP_COUNT_R) { i++; hold = style === 'wobbly' ? 0.3 : 0; }
  }
  return { t, done: i === list.length, dashShare: dashing / t, lost };
}

const mean = (course, layout, o) => {
  if (o.style !== 'wobbly') return run(course, layout, o).t;
  let s = 0;
  for (let k = 1; k <= 20; k++) s += run(course, layout, { ...o, seed: k }).t;
  return s / 20;
};

export function legs(course, layout) {
  const pts = [course.pad, ...C.hoops(course, layout)];
  return pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.z - pts[i].z));
}
export function corners(course, layout) {
  const pts = [course.pad, ...C.hoops(course, layout)];
  return pts.slice(1, -1).map((p, i) => {
    const a = Math.atan2(p.z - pts[i].z, p.x - pts[i].x), b = Math.atan2(pts[i + 2].z - p.z, pts[i + 2].x - p.x);
    let d = Math.abs(b - a);
    if (d > Math.PI) d = 2 * Math.PI - d;
    return Math.round(deg(d));
  });
}
// The stand-in dog: the hoop-to-hoop line at k times her pace, stopped `shake` seconds at each tray.
export const dogTime = (course, layout, pace, k, shake) =>
  (legs(course, layout).reduce((a, b) => a + b, 0) - C.HOOP_COUNT_R) / (k * pace) + shake * [...layout].filter((c) => c === 'S').length;

export function table(course, o) {
  return Object.fromEntries(C.LAYOUTS.map((l) => [l, mean(course, l, o)]));
}

// P2 for one table of her times against a dog (gap > 0: she wins by that many seconds).
export function judge(course, times, pace, k, shake) {
  const gap = Object.fromEntries(C.LAYOUTS.map((l) => [l, dogTime(course, l, pace, k, shake) - times[l]]));
  const order = [...C.LAYOUTS].sort((a, b) => gap[b] - gap[a]);
  const best = order[0];
  const margin = gap[best] - Math.max(gap.SSS, gap.DDD);
  const wins = C.LAYOUTS.filter((l) => gap[l] > 0).length;
  return { gap, best, margin, wins, pass: margin >= 0.25 && wins >= 2 && wins <= 6 };
}

// The kindest dog there is: every k and shake time, the one with the biggest smaller margin of the two cats.
export function kindestDog(course, pace, style = 'straight') {
  const t = { ordinary: table(course, { skill: 'ordinary', pace, style }), long: table(course, { skill: 'long', pace, style }) };
  let found = null, count = 0;
  for (let k = 0.9; k <= 1.8001; k += 0.005) {
    for (let shake = 0; shake <= 4.0001; shake += 0.02) {
      const a = judge(course, t.ordinary, pace, k, shake), b = judge(course, t.long, pace, k, shake);
      const m = Math.min(a.margin, b.margin);
      const winsOk = [a, b].every((j) => j.wins >= 2 && j.wins <= 6);
      if (a.pass && b.pass) count++;
      const score = (winsOk ? 100 : 0) + m;
      if (!found || score > found.score) found = { score, k: +k.toFixed(3), shake: +shake.toFixed(2), ordinary: a, long: b };
    }
  }
  return { ...found, passingDogs: count, times: t };
}

const f = (n) => n.toFixed(2);
export function report(course) {
  console.log(`\n===== ${course.name} =====`);
  console.log('legs DDD', legs(course, 'DDD').map(f).join(' '), '| legs SSS', legs(course, 'SSS').map(f).join(' '));
  for (const l of C.LAYOUTS) console.log('corners', l, corners(course, l).join(' '));
  for (const skill of ['ordinary', 'long']) {
    for (const [pn, pace] of Object.entries(PACES)) {
      console.log(`\n-- ${skill}, ${pn} ${pace} m/s`);
      for (const style of ['straight', 'keys', 'wobbly']) {
        const t = table(course, { skill, pace, style });
        console.log(style.padEnd(9), C.LAYOUTS.map((l) => `${l} ${f(t[l])}`).join('  '));
      }
      // pure cost of the water: the same SSS/one-S path with and without water in the tray
      console.log('water cost, flag 2 3 4:', ['SDD', 'DSD', 'DDS'].map((l) => f(mean(course, l, { skill, pace, style: 'straight' }) - mean(course, l, { skill, pace, style: 'straight', wet: false }))).join(' '));
      console.log('dry DDD lost dash:', JSON.stringify(['straight', 'keys', 'wobbly'].map((style) => run(course, 'DDD', { skill, pace, style }).lost.length)));
    }
  }
  const d = kindestDog(course, PACES.middle);
  console.log(`\nkindest dog (middle pace): k=${d.k} shake=${d.shake}s; passing dog settings: ${d.passingDogs}`);
  for (const s of ['ordinary', 'long']) console.log(s, 'best', d[s].best, 'margin', f(d[s].margin), 'wins', d[s].wins, C.LAYOUTS.map((l) => `${l} ${f(d[s].gap[l])}`).join(' '));
  console.log('the same dog at other paces and steering:');
  for (const [pn, pace] of Object.entries(PACES)) {
    for (const style of ['straight', 'keys', 'wobbly']) {
      for (const skill of ['ordinary', 'long']) {
        const j = judge(course, table(course, { skill, pace, style }), pace, d.k, d.shake);
        const order = [...C.LAYOUTS].sort((a, b) => j.gap[b] - j.gap[a]);
        console.log(pn.padEnd(6), style.padEnd(8), skill.padEnd(8), 'best', j.best, 'worst', order.at(-1), 'margin', f(j.margin), 'wins', j.wins, j.pass ? 'PASS' : 'fail');
      }
    }
  }
}

// Course-free: the cost of one tray by how far before the end of a 45 m straight it lies.
function straightCost() {
  console.log('\n===== one tray on a straight, 45 m run, 4.2 m/s: seconds lost to the water, by metres left after the tray =====');
  for (const skill of ['ordinary', 'long']) {
    const row = [];
    for (const left of [2, 4, 6, 8, 12, 18, 24, 30]) {
      const time = (wet) => {
        const player = createPlayer(new THREE.PerspectiveCamera(), null, { headless: true });
        const cat = new THREE.Object3D();
        player.setAvatar(cat, 4.2); player.enable(); player.setZoomTuning(SKILLS[skill]);
        player.setTouchMove({ x: 0, z: 1, mag: 1 });
        const z = 45 - left - C.TRAY_HALF;
        const waters = wet ? C.trays({ ...C.COURSE_1, mid: [{ s: { x: 0, z }, d: { x: 0, z } }] }, 'S') : [];
        let t = 0;
        while (cat.position.z < 45) { player.update(DT, [], null, waters); t += DT; }
        return t;
      };
      row.push(`${left} m: ${(time(true) - time(false)).toFixed(2)}`);
    }
    console.log(skill.padEnd(8), row.join('  '));
  }
}

// Course-free: the smallest instant turn of the stick that takes away a build-up, and one that takes away a dash.
function turnLimits() {
  console.log('\n===== smallest sudden turn that loses it (degrees), 4.2 m/s =====');
  for (const skill of ['ordinary', 'long']) {
    const lose = (warm) => {
      for (let a = 5; a <= 180; a++) {
        const player = createPlayer(new THREE.PerspectiveCamera(), null, { headless: true });
        const cat = new THREE.Object3D();
        player.setAvatar(cat, 4.2); player.enable(); player.setZoomTuning(SKILLS[skill]);
        player.setTouchMove({ x: 1, z: 0, mag: 1 });
        for (let t = 0; t < warm; t += DT) player.update(DT, [], null, []);
        const before = player.zooming;
        const r = (a * Math.PI) / 180;
        player.setTouchMove({ x: Math.cos(r), z: Math.sin(r), mag: 1 });
        // after the turn: a dash must last; a build-up must finish no later than it would have
        let first = null;
        for (let t = 0; t < 2.5; t += DT) {
          player.update(DT, [], null, []);
          if (before && !player.zooming) return a;
          if (!before && player.zooming && first === null) first = t;
        }
        if (!before && (first === null || warm + first > (skill === 'long' ? LONG.chargeTime : BASE_ZOOM_TUNING.chargeTime) + 0.45)) return a;
      }
      return 'never';
    };
    console.log(skill.padEnd(8), 'building (0.7 s in):', lose(0.7), ' dashing:', lose(3));
  }
}

if (process.env.PARKRUN !== 'lib') {
  report(C.COURSE_1);
  report(C.COURSE_2);
  straightCost();
  turnLimits();
}
