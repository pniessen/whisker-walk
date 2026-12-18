import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat, setBodyLook, setIdleLife } from '../src/cat/animator.js';
import { bodyLook } from '../src/cat/catlife.js';
import { SIT_MOVE } from '../src/cat/sitdown.js';
import { swimLook } from '../src/cat/swimpose.js';
import { headLife } from '../src/cat/headlife.js';
import { tailLife } from '../src/cat/taillife.js';
import { askPet, ASK } from '../src/cat/askpet.js';
import { armed, WRAP } from '../src/cat/tailwrap.js';
import { SALTS } from '../src/cat/salts.js';
import { SCRATCH } from '../src/cat/sitscratch.js';
import { slotEvent, slotIndex } from '../src/cat/idlelife.js';

// Sitting down and getting up (src/cat/sitdown.js): look only, installed with the tail's and the head's life
// (catlife.js). Driven frame by frame, follow -> sit -> follow, against a twin posed without any layer.

beforeAll(() => setIdleLife(null, (cat, t) => t));
afterAll(() => setBodyLook(null));

const DT = 1 / 60;
// a tabby, Digit (long-legged), a fluffy persian, and a custom long-legged one
const BREEDS = ['tabby', 'digit', 'persian', 'd2'];
const DRESSED = [{ body: 'sweater' }, { body: 'cape' }, { body: 'confetticape' }, { back: 'wings' }, { back: 'balloon' }, { neck: 'scarf' }, { body: 'raincoat' }];

// the twin: every layer the game installs except sitting down and getting up
const without = (cat, state, t, moveSpeed, rm) => { swimLook(cat, state, t, moveSpeed, rm); headLife(cat, state, t, moveSpeed, rm); tailLife(cat, state, t, moveSpeed, rm); askPet(cat, state, t, rm); };
/** One frame, with the layer or without. */
function frame(cat, state, i, { speed = 0, rm = false, on = true } = {}) {
  setBodyLook(on ? bodyLook : without);
  animateCat(cat, state, 10 + i * DT, speed, rm);
}

const v = new THREE.Vector3();
/** Every drawn vertex of the cat, in her frame, by mesh. */
function shot(cat) {
  cat.updateMatrixWorld(true);
  const out = new Map();
  cat.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q && q !== cat; q = q.parent) if (!q.visible) return;
    const pos = o.geometry.attributes.position, a = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).toArray(a, i * 3);
    out.set(o, a);
  });
  return out;
}
/** The furthest any vertex moved between two shots (m); `only` picks the meshes. */
function jump(a, b, only = () => true) {
  let most = 0;
  for (const [mesh, p] of b) {
    const q = a.get(mesh);
    if (!q || q.length !== p.length || !only(mesh)) continue;
    for (let i = 0; i < p.length; i += 3) most = Math.max(most, Math.hypot(p[i] - q[i], p[i + 1] - q[i + 1], p[i + 2] - q[i + 2]));
  }
  return most;
}
const inTail = (cat, mesh) => { for (let q = mesh; q; q = q.parent) if (q === cat.userData.parts.tail) return true; return false; };
/** Every vertex and colour as drawn, with the scene's order for the mesh. */
function exact(cat) {
  cat.updateMatrixWorld(true);
  const out = [];
  cat.traverse((o) => {
    if (!o.isMesh) return;
    out.push([...o.matrixWorld.elements], o.geometry.attributes.position.array.slice(), o.geometry.attributes.color?.array.slice() ?? []);
  });
  return out;
}
const same = (a, b, label, eps = 1e-6) => {
  expect(a.length, label).toBe(b.length);
  let most = 0;
  for (let k = 0; k < a.length; k++) {
    expect(a[k].length, label).toBe(b[k].length);
    for (let i = 0; i < a[k].length; i++) most = Math.max(most, Math.abs(a[k][i] - b[k][i]));
  }
  expect(most, label).toBeLessThanOrEqual(eps);
};

// how far a leg's paw has gone from standing to sitting, 0 .. 1 (its place along that line in the leg's frame)
const pawWay = (leg, from, to) => {
  const d = to.clone().sub(from);
  return leg.userData.paw.position.clone().sub(from).dot(d) / d.lengthSq();
};

const PLAN = [['follow', 20], ['requestPet', 50], ['follow', 40]];
/** follow -> sit -> follow, a layered cat and a plain twin side by side; each(step) per frame */
function drive(breed, acc, each, { rm = false } = {}) {
  const cat = buildCat(breed, acc ? { ...acc } : undefined), twin = buildCat(breed, acc ? { ...acc } : undefined);
  cat.userData.idleSeed = twin.userData.idleSeed = 7; // the tail's swish is seeded by the cat's object id otherwise
  let i = 0;
  for (const [state, n] of PLAN) {
    for (let k = 0; k < n; k++, i++) {
      frame(cat, state, i, { rm });
      frame(twin, state, i, { rm, on: false });
      each({ cat, twin, state, k, i });
    }
  }
}

// the tail's own mood (taillife.js) is not part of this: compare with it left out of the settled poses
const noTail = (cat) => { cat.userData.parts.tail.visible = false; return cat; };
function settled(cat) {
  const { tail } = cat.userData.parts;
  const hidden = new Set();
  tail.traverse((o) => hidden.add(o));
  cat.updateMatrixWorld(true);
  const out = [];
  cat.traverse((o) => {
    if (!o.isMesh || hidden.has(o)) return;
    out.push([...o.matrixWorld.elements], o.geometry.attributes.position.array.slice(), o.geometry.attributes.color?.array.slice() ?? []);
  });
  out.push(tail.position.toArray());
  return out;
}

describe('sitting down and getting up', () => {
  it('ends in exactly today\'s sit and today\'s stand', () => {
    for (const breed of BREEDS) {
      for (const acc of [null, ...DRESSED]) {
        drive(breed, acc, ({ cat, twin, state, k }) => {
          if ((state === 'requestPet' && k === 49) || (state === 'follow' && k === 39)) {
            expect(cat.userData.sitMove.on).toBe(false);
            expect(cat.userData.drawnShift).toBeFalsy();
            expect(cat.userData.sitDip).toBeFalsy();
            same(settled(cat), settled(twin), `${breed} ${JSON.stringify(acc)} ${state} settled`);
          }
        });
      }
    }
  });

  it('moves over 0.35 to 0.6 s each way, and no part jumps between frames', () => {
    for (const s of [SIT_MOVE.down, SIT_MOVE.up]) { expect(s).toBeGreaterThanOrEqual(0.35); expect(s).toBeLessThanOrEqual(0.6); }
    for (const breed of BREEDS) {
      for (const acc of breed === "tabby" || breed === "digit" ? [null, ...DRESSED] : [null, DRESSED[1]]) { // every garment on two cats keeps a loaded machine inside the time limit
        let was = null, most = 0, tail = 0, wasPlain = null, snap = 0;
        const label = `${breed} ${JSON.stringify(acc)}`;
        drive(breed, acc, ({ cat, twin, i }) => {
          const now = shot(cat), plain = shot(twin);
          if (was && i > 2) {
            most = Math.max(most, jump(was, now, (m) => !inTail(cat, m)));
            tail = Math.max(tail, jump(was, now, (m) => inTail(cat, m)));
            snap = Math.max(snap, jump(wasPlain, plain));
          }
          was = now; wasPlain = plain;
        });
        expect(snap, `${label}: today's switch jumps this far`).toBeGreaterThan(0.2);
        expect(most, `${label}: the furthest any point of her moves in a frame`).toBeLessThan(0.06);
        expect(tail, `${label}: the tail, which sweeps right round her`).toBeLessThan(0.15);
      }
    }
  });

  it('keeps the chest, neck, tail root and back from popping', () => {
    for (const breed of BREEDS) {
      const was = new Map();
      drive(breed, { neck: 'scarf', back: 'backpack' }, ({ cat, i }) => {
        const { body, head, tail, underside } = cat.userData.parts;
        cat.updateMatrixWorld(true);
        const at = { body: body.getWorldPosition(new THREE.Vector3()), head: head.getWorldPosition(new THREE.Vector3()), root: tail.getWorldPosition(new THREE.Vector3()), chest: new THREE.Vector3(...underside.userData.chestCentre).applyMatrix4(underside.matrixWorld) };
        for (const [name, p] of Object.entries(at)) {
          if (was.has(name) && i > 2) expect(was.get(name).distanceTo(p), `${breed} ${name} frame ${i}`).toBeLessThan(0.05); // a long-legged cat's tail root has half a metre to go
          was.set(name, p);
        }
      });
    }
  });

  it('folds the hind legs before the front paws step, drops the rump with the chest up, and brings the tail round last', () => {
    for (const breed of BREEDS) {
      const cat = buildCat(breed);
      for (let i = 0; i < 20; i++) frame(cat, 'follow', i);
      const { legs, body, tail, tailPivots } = cat.userData.parts;
      const hindFrom = legs[2].userData.paw.position.clone(), frontZ = legs[0].position.z;
      const hindTo = hindFrom.clone().add(legs[2].userData.folds.sit.paw.clone().sub(legs[2].userData.folds.stand.paw));
      const y0 = body.position.y, wrap = () => tailPivots.reduce((s, p) => s + p.rotation.y, 0);
      const end = buildCat(breed);
      setBodyLook(null);
      animateCat(end, 'requestPet', 10, 0);
      const y1 = end.userData.parts.body.position.y, front1 = end.userData.parts.legs[0].position.z, pitch1 = end.userData.parts.body.rotation.x;
      const wrap1 = end.userData.parts.tailPivots.reduce((s, p) => s + p.rotation.y, 0);
      const half = { hind: 0, front: 0, drop: 0, pitch: 0, tail: 0 };
      for (let k = 0; k < 40; k++) {
        frame(cat, 'requestPet', 20 + k);
        const way = { hind: pawWay(legs[2], hindFrom, hindTo), front: (legs[0].position.z - frontZ) / (front1 - frontZ), drop: (y0 - body.position.y) / (y0 - y1), pitch: body.rotation.x / pitch1, tail: wrap() / wrap1 };
        for (const key of Object.keys(half)) if (!half[key] && way[key] >= 0.5) half[key] = k + 1;
      }
      expect(half.hind, `${breed} hind folds`).toBeGreaterThan(0);
      expect(half.hind, `${breed} hind before the rump`).toBeLessThan(half.drop);
      expect(half.hind, `${breed} hind well before the front`).toBeLessThan(half.front - 5);
      expect(half.pitch, `${breed} the chest is up (pitched) before the body is down`).toBeLessThanOrEqual(half.drop);
      expect(half.tail, `${breed} the tail last`).toBeGreaterThan(half.front);
      expect(tail.position.y).toBeLessThan(0.3);
    }
  });

  it('steps each front paw up a little, left then right', () => {
    const cat = buildCat('tabby');
    for (let i = 0; i < 20; i++) frame(cat, 'follow', i);
    const { legs } = cat.userData.parts;
    const rest = legs.map((l) => l.userData.paw.position.y);
    const top = [0, 0], when = [0, 0];
    for (let k = 0; k < 40; k++) {
      frame(cat, 'requestPet', 20 + k);
      for (let f = 0; f < 2; f++) { const up = legs[f].userData.paw.position.y - rest[f]; if (up > top[f]) { top[f] = up; when[f] = k; } }
    }
    for (let f = 0; f < 2; f++) { expect(top[f]).toBeGreaterThan(0.015); expect(top[f]).toBeLessThan(0.07); expect(legs[f].userData.paw.position.y).toBeCloseTo(rest[f], 6); }
    expect(when[0]).toBeLessThan(when[1]);
  });

  it('getting up: the weight goes forward, the tail lifts, and the rump comes up', () => {
    const cat = buildCat('tabby');
    let i = 0;
    for (; i < 20; i++) frame(cat, 'follow', i);
    for (; i < 70; i++) frame(cat, 'requestPet', i);
    const { head, body, tail } = cat.userData.parts;
    let low = Infinity, rootX = Infinity;
    for (; i < 100; i++) { frame(cat, 'follow', i, { speed: 1.4 }); low = Math.min(low, body.rotation.x); rootX = Math.min(rootX, tail.rotation.x); }
    expect(low, 'nose down for a moment').toBeLessThan(-0.01);
    expect(rootX, 'the tail up past its walking angle').toBeLessThan(tail.rotation.x - 0.1);
    expect(Math.abs(body.rotation.x)).toBeLessThan(0.01);
    expect(head.position.z).toBeCloseTo(cat.userData.base.headPos[2], 6);
  });

  it('gets out of the way at once when another pose starts mid-way', () => {
    for (const breed of BREEDS) {
      for (const state of ['pounce', 'scared', 'nap', 'stalk', 'stretch', 'swim', 'land']) {
        for (const acc of [{ body: 'sweater' }, { body: 'cape' }]) {
          for (const [from, at] of [['follow', 12], ['requestPet', 8]]) {
            const cat = buildCat(breed, { ...acc }), twin = buildCat(breed, { ...acc }); cat.userData.idleSeed = twin.userData.idleSeed = 7;
            let i = 0;
            const both = (s, n) => { for (let k = 0; k < n; k++, i++) { frame(cat, s, i); frame(twin, s, i, { on: false }); } };
            if (from === 'requestPet') both('requestPet', 10);
            both('follow', 40);
            if (from === 'follow') both('requestPet', at); // part-way down
            else { both('requestPet', 40); both('follow', at); } // part-way up
            expect(cat.userData.sitMove.on).toBe(true);
            both(state, 1);
            expect(cat.userData.sitMove.on).toBe(false);
            same(settled(cat), settled(twin), `${breed} ${state} from ${from} ${JSON.stringify(acc)}`);
          }
        }
      }
    }
  });

  it('drops the move when she moves while the pose still says sit; turning back half way starts from what is drawn', () => {
    const cat = buildCat('tabby'), twin = buildCat('tabby'); cat.userData.idleSeed = twin.userData.idleSeed = 7;
    let i = 0;
    const both = (s, n, speed = 0) => { for (let k = 0; k < n; k++, i++) { frame(cat, s, i, { speed }); frame(twin, s, i, { speed, on: false }); } };
    both('follow', 20);
    both('requestPet', 12);
    both('requestPet', 1, 1);
    expect(cat.userData.sitMove.on).toBe(false);
    same(settled(cat), settled(twin), 'moving in the sit pose');
    both('follow', 40);
    both('requestPet', 14);
    const before = shot(cat);
    frame(cat, 'follow', i, { speed: 0.5 });
    expect(cat.userData.sitMove.on).toBe(true);
    expect(jump(before, shot(cat))).toBeLessThan(0.07);
    i++;
    for (let k = 0; k < 30; k++, i++) frame(cat, 'follow', i, { speed: 0.5 });
    expect(cat.userData.sitMove.on).toBe(false);
  });

  it('sits down from the groom with the licking paw lowered smoothly', () => {
    const cat = buildCat('tabby'), twin = buildCat('tabby'); cat.userData.idleSeed = twin.userData.idleSeed = 7;
    let was = null, most = 0, i = 0;
    for (const [s, n] of [['groom', 30], ['requestPet', 45]]) {
      for (let k = 0; k < n; k++, i++) {
        frame(cat, s, i); frame(twin, s, i, { on: false });
        const now = shot(cat);
        if (was && s === 'requestPet') most = Math.max(most, jump(was, now, (m) => !inTail(cat, m)));
        was = now;
      }
    }
    expect(most).toBeLessThan(0.05);
    same(settled(cat), settled(twin), 'sat from groom');
  });

  it('reduced motion: a short plain blend, with no step and no weight shift', () => {
    expect(SIT_MOVE.soft).toBeLessThanOrEqual(0.2);
    const cat = buildCat('tabby');
    let i = 0;
    for (; i < 20; i++) frame(cat, 'follow', i, { rm: true });
    const { legs, body } = cat.userData.parts;
    const rest = legs[0].userData.paw.position.y;
    let frames = 0;
    for (; i < 60; i++) {
      frame(cat, 'requestPet', i, { rm: true });
      if (cat.userData.sitMove.on) frames++;
      expect(legs[0].userData.paw.position.y).toBeCloseTo(rest, 6);
    }
    expect(frames).toBeGreaterThan(5);
    expect(frames * DT).toBeLessThanOrEqual(SIT_MOVE.soft + DT);
    for (; i < 90; i++) { frame(cat, 'follow', i, { rm: true }); expect(body.rotation.x).toBeGreaterThan(-1e-9); }
  });

  it('switches as before on a first pose, a clock jump and a pose changed at the same time; Hagrid is untouched', () => {
    const cat = buildCat('tabby');
    frame(cat, 'requestPet', 0);
    expect(cat.userData.sitMove.on).toBe(false);
    frame(cat, 'follow', 600);
    expect(cat.userData.sitMove.on).toBe(false);
    frame(cat, 'requestPet', 600);
    expect(cat.userData.sitMove.on).toBe(false);
    const hen = buildCat('hagrid'), twin = buildCat('hagrid');
    let i = 0;
    for (const [s, n] of PLAN) {
      for (let k = 0; k < n; k++, i++) {
        frame(hen, s, i); frame(twin, s, i, { on: false });
        same(exact(noTail(hen)), exact(noTail(twin)), `hagrid ${s} ${k}`);
      }
    }
    expect(hen.userData.sitMove).toBeUndefined();
  });

  it('leaves her place and heading alone, and the bumps read the pose\'s own head and body', () => {
    const cat = buildCat('digit'), twin = buildCat('digit'); cat.userData.idleSeed = twin.userData.idleSeed = 7;
    cat.position.set(3, 0, -2); cat.rotation.y = 1.1; twin.position.copy(cat.position); twin.rotation.y = 1.1;
    let i = 0, seen = 0;
    for (const [s, n] of PLAN) {
      for (let k = 0; k < n; k++, i++) {
        frame(cat, s, i); frame(twin, s, i, { on: false });
        expect(cat.position.toArray()).toEqual([3, 0, -2]);
        expect(cat.rotation.y).toBe(1.1);
        const shift = cat.userData.drawnShift;
        if (!shift) continue;
        seen++;
        const a = cat.userData.parts, b = twin.userData.parts;
        const drawn = a.head.position.clone();
        shift(-1);
        for (const name of ['body', 'head']) {
          expect(a[name].position.distanceTo(b[name].position), `${name} ${i}`).toBeLessThan(1e-9);
          expect(Math.abs(a[name].rotation.x - b[name].rotation.x)).toBeLessThan(1e-9);
          expect(a[name].scale.distanceTo(b[name].scale)).toBeLessThan(1e-9);
        }
        shift(1);
        expect(a.head.position.distanceTo(drawn)).toBeLessThan(1e-12);
      }
    }
    expect(seen).toBeGreaterThan(30);
  });

  it('never puts the tail or a paw under the ground part-way', () => {
    const lowest = (cat) => {
      let low = Infinity;
      for (const [mesh, p] of shot(cat)) {
        let q = mesh;
        while (q && q !== cat.userData.parts.tail && !cat.userData.parts.legs.includes(q)) q = q.parent;
        if (q) for (let k = 1; k < p.length; k += 3) low = Math.min(low, p[k]);
      }
      return low;
    };
    for (const breed of BREEDS) {
      const sat = buildCat(breed);
      setBodyLook(null);
      animateCat(sat, 'requestPet', 10, 0);
      const floor = Math.min(0, lowest(sat)) - 0.03; // a fat plume lies a little into the ground as it is
      drive(breed, null, ({ cat, i }) => {
        if (cat.userData.sitMove.on) expect(lowest(cat), `${breed} frame ${i}`).toBeGreaterThan(floor);
      });
    }
  });

  it('is the same every time', () => {
    const run = () => {
      const out = [];
      drive('persian', { body: 'cape' }, ({ cat, i }) => { if (i % 7 === 0) out.push(...exact(cat)); });
      return out;
    };
    same(run(), run(), 'replay', 0);
  });
});

// The sitting tail wrapped round the front paws (cat/tailwrap.js): her own cat only, in a seeded and rare window.
describe('the tail wrapped round the front paws', () => {
  const SEED = 7, FINE = 1 / 30;
  /** The first moment after `from` at which a window opens. */
  const opens = (from = 100) => { let t = from; while (armed(SEED, t)) t += 0.5; while (!armed(SEED, t)) t += 0.5; return t; };
  /** Her own cat (marked by the walk) and a twin nobody marked, posed with every layer. */
  function pair(breed = 'tabby', walk = {}) {
    const cat = buildCat(breed), twin = buildCat(breed), s = { started: true, ...walk };
    cat.userData.idleSeed = twin.userData.idleSeed = SEED;
    cat.userData.walkOf = () => s;
    return { cat, twin, step(state, t, { speed = 0, rm = false } = {}) { setBodyLook(bodyLook); animateCat(cat, state, t, speed, rm); animateCat(twin, state, t, speed, rm); } };
  }
  const links = (cat) => { const { tail, tailPivots } = cat.userData.parts; return [tail.position.toArray(), [tail.rotation.x, tail.userData.stretch || 1], ...tailPivots.map((p) => [p.rotation.x, p.rotation.y, p.rotation.z, p.position.z, p.children[0].scale.z])]; };
  const apart = (a, b) => { const x = links(a).flat(), y = links(b).flat(); return Math.max(...x.map((n, i) => Math.abs(n - y[i]))); };
  const p = (cat) => cat.userData.tailWrap?.p ?? 0;

  /** How deep links 2 to 5 go into her (head, body, chest, legs), and any link under the ground (m). */
  function sunk(cat) {
    cat.updateMatrixWorld(true);
    const { tailPivots, body, underside, head, legs } = cat.userData.parts;
    const solid = [];
    for (const part of [body, underside, head, ...legs]) part.traverse((o) => { if (o.isMesh) solid.push(o); });
    const sides = solid.map((m) => { const side = m.material.side; m.material.side = THREE.DoubleSide; return side; });
    const boxes = solid.map((m) => new THREE.Box3().setFromObject(m, true));
    const ray = new THREE.Raycaster(), at = new THREE.Vector3(), skew = new THREE.Vector3(0.31, 0.87, 0.38).normalize();
    const ways = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((d) => new THREE.Vector3(...d));
    const hits = (m, dir) => { ray.set(at, dir); const h = ray.intersectObject(m, false); return h.filter((x, j) => !j || x.distance - h[j - 1].distance > 1e-5); };
    let deep = 0, ground = 0;
    tailPivots.forEach((pivot, i) => {
      for (const seg of pivot.children.filter((c) => c.isMesh)) {
        const pos = seg.geometry.attributes.position;
        for (let a = 0; a < pos.count; a += 2) {
          at.fromBufferAttribute(pos, a).applyMatrix4(seg.matrixWorld);
          ground = Math.max(ground, -at.y);
          if (i === 0) continue; // the root link is sunk in the rump
          solid.forEach((m, j) => {
            if (!boxes[j].containsPoint(at) || hits(m, skew).length % 2 === 0) return;
            const out = Math.min(...ways.map((d) => hits(m, d)[0]?.distance ?? 0)); // an open part: a way with no wall is outside
            deep = Math.max(deep, out);
          });
        }
      }
    });
    solid.forEach((m, j) => { m.material.side = sides[j]; });
    return { body: deep, ground };
  }

  it('is exactly today\'s sit tail before and after, and lies over the front paws in between', () => {
    for (const breed of ['tabby', 'persian', 'mainecoon', 'd2', 'digit']) {
      const c = pair(breed), t0 = opens();
      c.step('follow', t0 - FINE);
      let t = t0, held = false;
      for (; armed(SEED, t) || t < t0 + 2; t += FINE) {
        c.step('requestPet', t);
        if (c.cat.userData.sitMove.on) continue;
        if (p(c.cat) === 0) expect(apart(c.cat, c.twin), `${breed} ${t - t0}`).toBeLessThan(1e-6);
        expect(c.cat.userData.parts.tail.position.toArray(), 'the root never moves').toEqual(c.twin.userData.parts.tail.position.toArray());
        if (p(c.cat) !== 1 || held) continue;
        held = true;
        c.cat.updateMatrixWorld(true);
        const { tail, tailPivots, legs } = c.cat.userData.parts;
        const tip = new THREE.Vector3(0, 0, 0.14 * tail.userData.stretch).applyMatrix4(tailPivots[4].matrixWorld);
        const paw = new THREE.Box3().setFromObject(legs[1], true), k = c.cat.scale.x; // her right front leg and paw
        expect(tip.z, `${breed}: the tip is over the toes`).toBeLessThan(paw.min.z + 0.12 * k);
        expect(tip.x, `${breed}: across to the right paw`).toBeGreaterThan(paw.min.x - 0.03 * k);
        expect(tip.y, `${breed}: and low on them`).toBeLessThan(0.18 * k);
      }
      expect(held, `${breed} wrapped`).toBe(true);
      for (let k = 0; k < 30; k++, t += FINE) c.step('requestPet', t);
      expect(p(c.cat)).toBe(0);
      expect(apart(c.cat, c.twin), `${breed} after`).toBeLessThan(1e-6);
    }
  });

  it('puts no tail link through her body, a leg or the ground: plain, plumed and long-haired coats', () => {
    for (const breed of ['tabby', 'digit', 'persian', 'mainecoon', 'd2']) {
      const c = pair(breed), t0 = opens();
      c.step('requestPet', t0);
      const today = sunk(c.cat); // today's own sit tail ends in the hind foot
      let t = t0 + FINE, held = 0;
      for (let n = 0; held < 2; t += FINE, n++) {
        c.step('requestPet', t);
        const at = p(c.cat), label = `${breed} at ${at.toFixed(2)}`;
        if (at > 0 && at < 1 && n % 8 === 0) {
          const now = sunk(c.cat);
          expect(now.body, label).toBeLessThan(Math.max(today.body, 0.01) + 0.01);
          expect(now.ground, label).toBeLessThan(0.012);
        }
        if (at === 1 && n % 30 === 0) {
          held++;
          const now = sunk(c.cat);
          expect(now.body, `${breed} wrapped`).toBeLessThan(0.012);
          expect(now.ground, `${breed} wrapped`).toBeLessThan(0.01);
        }
        expect(n, `${breed} never wrapped`).toBeLessThan(2000);
      }
    }
  }, 60000);

  it('is rare: once in a window at the most, and never within 2 s of sitting down or of a paw lift', () => {
    const c = pair(), onsets = [];
    const lifted = (t) => slotEvent(SEED, SALTS.askPaw, ASK.paw.every, ASK.paw.p, ASK.paw.dur, t) >= 0;
    let on = false, sat = 0, rest = null;
    for (let k = 0; k < 10000; k++) {
      const t = 100 + k * 0.1;
      const up = k % 900 >= 880; // she gets up now and then
      c.step(up ? 'follow' : 'requestPet', t);
      sat = up ? 0 : sat + 0.1;
      const now = !!c.cat.userData.tailWrap.on;
      if (now && !on) {
        onsets.push(slotIndex(SEED, SALTS.tailWrap, WRAP.every, t));
        expect(sat).toBeGreaterThanOrEqual(WRAP.wait[0] - 1e-9);
        for (let back = 0; back <= 2; back += 0.5) expect(lifted(t - back), `paw ${t - back}`).toBe(false);
        rest = [0, 1].map((i) => c.cat.userData.parts.legs[i].position.y);
      }
      on = now;
      if (!up && p(c.cat) > 0.25) for (const i of [0, 1]) expect(c.cat.userData.parts.legs[i].position.y, 'no paw lifted from under the tail').toBeCloseTo(rest[i], 9);
    }
    expect(new Set(onsets).size).toBe(onsets.length);
    expect(onsets.length).toBeGreaterThanOrEqual(6);
    expect(onsets.length).toBeLessThanOrEqual(Math.ceil(1000 / WRAP.every) + 1);
  });

  it('never wraps while her tail tip swings at something she watches, and the two never overlap', () => {
    const group = { position: new THREE.Vector3(0.3, 0.4, -1.5), visible: true, userData: {} };
    const c = pair('tabby', { critters: { list: [{ type: 'butterfly', group }] } });
    let watched = 0, wrapped = 0;
    for (let k = 0; k < 6000; k++) {
      group.position.x = 0.3 * Math.sin(k * 0.2);
      c.step('requestPet', 100 + k / 20);
      const watch = c.cat.userData.tailLife?.watch ?? 0;
      if (watch > 0) watched++;
      if (p(c.cat) > 0) wrapped++;
      expect(watch > 0 && p(c.cat) > 0.05, `frame ${k}`).toBe(false);
    }
    expect(watched).toBeGreaterThan(0);
    expect(wrapped).toBeGreaterThan(0);
  });

  it('is for her own floor sit only: no other cat, no Hagrid, no perch, seat, scratch, fuss or step', () => {
    const t0 = opens();
    const run = (c, state, o) => { for (let k = 0; k < 200; k++) c.step(state, t0 + k * FINE, o); return c; };
    const own = run(pair(), 'requestPet');
    expect(p(own.cat)).toBe(1);
    expect(own.twin.userData.tailWrap).toBeUndefined();
    expect(p(run(pair(), 'perch').cat)).toBe(0);
    expect(p(run(pair('tabby', { perched: { ride: false } }), 'requestPet').cat)).toBe(0);
    expect(p(run(pair('tabby', { critters: { list: [{ scratch: {} }] } }), 'requestPet').cat)).toBe(0);
    expect(p(run(pair(), 'requestPet', { speed: 0.2 }).cat)).toBe(0);
    expect(run(pair('hagrid'), 'requestPet').cat.userData.tailWrap).toBeUndefined();
    // the scratch behind the ear: the tail is back before the hind leg lifts
    let s = 100;
    while (!(slotEvent(SEED, SALTS.scratch, SCRATCH.every, SCRATCH.p, [SCRATCH.dur, SCRATCH.dur], s) >= 0 && armed(SEED, s - 8) && armed(SEED, s + 5))) s += 0.2;
    while (slotEvent(SEED, SALTS.scratch, SCRATCH.every, SCRATCH.p, [SCRATCH.dur, SCRATCH.dur], s - 0.05) >= 0) s -= 0.05;
    const c = pair();
    for (let t = s - 8; t < s + 1; t += FINE) { c.step('requestPet', t); if (t >= s) expect(p(c.cat)).toBe(0); }
  });

  it('gives way when she stands or naps, with no jump', () => {
    for (const next of ['follow', 'nap']) {
      const c = pair(), t0 = opens();
      let t = t0;
      for (let n = 0; p(c.cat) < 1 && n < 2000; n++, t += DT) c.step('requestPet', t);
      let was = shot(c.cat), most = 0;
      for (let k = 0; k < 90; k++, t += DT) {
        c.step(next, t);
        expect(p(c.cat)).toBe(0);
        const now = shot(c.cat);
        most = Math.max(most, jump(was, now, (m) => inTail(c.cat, m)));
        was = now;
      }
      expect(most, `${next}: the furthest the tail moves in a frame`).toBeLessThan(0.2); // an eased sweep: the wrapped tip has over a metre to go in the 0.45 s of getting up
      if (next === 'follow') expect(apart(c.cat, c.twin)).toBeLessThan(0.01);
    }
  });

  it('reduced motion: a slower, smaller settle that lies still', () => {
    expect(WRAP.soft.in).toBeGreaterThan(WRAP.in);
    expect(WRAP.soft.most).toBeLessThan(1);
    const c = pair(), t0 = opens();
    let t = t0, was = 0;
    for (; p(c.cat) < WRAP.soft.most && t < t0 + 20; t += FINE) {
      c.step('requestPet', t, { rm: true });
      expect(p(c.cat), 'only ever further round').toBeGreaterThanOrEqual(was);
      was = p(c.cat);
    }
    expect(was).toBe(WRAP.soft.most);
    const still = links(c.cat);
    for (let k = 0; k < 150; k++, t += FINE) { c.step('requestPet', t, { rm: true }); links(c.cat).flat().forEach((n, i) => expect(n).toBeCloseTo(still.flat()[i], 9)); }
  });

  it('is the same every time', () => {
    const run = () => { const c = pair(), t0 = opens(), out = []; for (let k = 0; k < 150; k++) { c.step('requestPet', t0 + k * FINE); out.push(links(c.cat)); } return out; };
    expect(run()).toEqual(run());
  });
});
