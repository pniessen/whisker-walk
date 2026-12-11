// The 3-D loading screen's wave (owner 2026-12-10: the stiff swinging leg looked odd): she sits, shifts her weight, lifts one forepaw
// beside her chin with the leg BENT, dips it softly from the wrist, and lowers it again. Measured on the real rig at 60 frames a second.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { createSplash3d } from '../src/splash/splash3d.js';
import { WALK, ENDING_LEN } from '../src/splash/splash3dposes.js';
import { readSource } from './helpers/readsrc.js';

const FPS = 60;
const SIDES = 10, RINGS = 9; // the detailed limb's tube (limbs.js LIMB_SEG.full)

/** @type {{ s: number, paw: THREE.Vector3, other: THREE.Vector3, head: THREE.Vector3, nose: THREE.Vector3, rot: number, bend: number, inside: number, limb: Float32Array }[]} */
const frames = [];
const splash = createSplash3d();
/** @type {any} */ let cat;

/** A mesh's box in its own frame as an ellipsoid; true when a world point is inside it. @param {THREE.Mesh} mesh */
function ellipsoid(mesh) {
  mesh.geometry.computeBoundingBox();
  const box = /** @type {THREE.Box3} */ (mesh.geometry.boundingBox);
  const c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  return (/** @type {THREE.Vector3} */ w) => { const p = mesh.worldToLocal(w.clone()).sub(c).divide(r); return p.length() < 0.97; };
}

/** @param {number} s seconds into the ending */
function measure(s) {
  splash.drawAt(WALK + s);
  cat.updateMatrixWorld(true);
  const { legs, head, underside } = cat.userData.parts;
  const [far, near] = legs;
  const limb = /** @type {THREE.Mesh} */ (near.children[0]);
  const pos = limb.geometry.attributes.position;
  const ring = (/** @type {number} */ i) => { const c = new THREE.Vector3(); for (let j = 0; j < SIDES; j++) c.add(new THREE.Vector3().fromBufferAttribute(pos, i * SIDES + j)); return c.divideScalar(SIDES); };
  const upper = ring(3).sub(ring(0)), lower = ring(RINGS).sub(ring(RINGS - 3));
  /** @type {THREE.Object3D | undefined} */ let nose;
  head.traverse((/** @type {THREE.Object3D} */ o) => { if (o.userData.nose) nose = o; });
  const solids = [ellipsoid(head.children[0]), ellipsoid(underside)];
  // every point of the paw, and of the forearm (the tube's lower half), against her face and chest
  let inside = 0;
  const check = (/** @type {THREE.Mesh} */ m, /** @type {number} */ from, /** @type {number} */ to) => {
    const p = m.geometry.attributes.position;
    for (let i = from; i < to; i++) { const w = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (solids.some((f) => f(w))) inside++; }
  };
  const paw = near.userData.paw;
  check(paw, 0, paw.geometry.attributes.position.count);
  check(limb, 6 * SIDES, (RINGS + 1) * SIDES);
  frames.push({
    s, paw: paw.getWorldPosition(new THREE.Vector3()), other: far.userData.paw.getWorldPosition(new THREE.Vector3()),
    head: head.getWorldPosition(new THREE.Vector3()), nose: /** @type {THREE.Object3D} */ (nose).getWorldPosition(new THREE.Vector3()),
    rot: paw.rotation.x, bend: upper.angleTo(lower), inside, limb: Float32Array.from(pos.array),
  });
}

beforeAll(() => {
  const canvas = { style: {}, setAttribute() {}, remove() {} };
  const renderer = { setPixelRatio() {}, setClearColor() {}, setSize() {}, render() {}, dispose() {}, forceContextLoss() {} };
  const host = { append() {}, getBoundingClientRect: () => ({ width: 960, height: 540 }) };
  splash.start(/** @type {any} */ (host), { ending: 'wave', clock: { now: () => 0, raf: () => 0, caf: () => {} }, createCanvas: () => /** @type {any} */ (canvas), createRenderer: () => renderer });
  cat = /** @type {NonNullable<typeof splash.debug>} */ (splash.debug).cat;
  for (let i = 0; i <= ENDING_LEN.wave * FPS; i++) measure(i / FPS);
});
afterAll(() => splash.dispose());

const up = () => frames.filter((f) => f.s >= 1.07 && f.s <= 2.15); // the paw is up and waving
const sit = () => frames[0];

describe('splash3d: the wave is a cat\'s wave', () => {
  it('the leg is bent at the elbow while she waves, not a stiff stick', () => {
    for (const f of up()) expect(f.bend, `at ${f.s} s`).toBeGreaterThan(1.2);
    expect(sit().bend).toBeLessThan(0.7);
  });
  it('the paw comes up close beside her chin, a little toward the camera', () => {
    for (const f of up()) {
      expect(f.paw.distanceTo(f.nose), `at ${f.s} s`).toBeLessThan(0.2);
      expect(f.paw.y).toBeGreaterThan(sit().paw.y + 0.38);
      expect(f.paw.y).toBeLessThan(f.nose.y + 0.02); // below her nose: the face stays clear
      expect(f.paw.x).toBeGreaterThan(f.nose.x + 0.08); // on the camera's side of it
    }
  });
  it('neither paw nor forearm passes through her face or chest', () => {
    expect(frames.filter((f) => f.inside > 0).map((f) => `${f.s.toFixed(2)}:${f.inside}`)).toEqual([]);
  });
  it('nothing jumps from one frame to the next, and nothing is fast', () => {
    let paw = 0, point = 0, dip = 0;
    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1], b = frames[i];
      const v = b.paw.distanceTo(a.paw) * FPS;
      paw = Math.max(paw, v); if (v > 1.4) process.stdout.write(`DBG ${b.s.toFixed(3)} ${v.toFixed(2)}\n`);
      if (b.s > 1.1 && b.s < 2.1) dip = Math.max(dip, v);
      for (let k = 0; k < b.limb.length; k += 3) point = Math.max(point, Math.hypot(b.limb[k] - a.limb[k], b.limb[k + 1] - a.limb[k + 1], b.limb[k + 2] - a.limb[k + 2]) * FPS);
    }
    expect(paw).toBeLessThan(1.6); // m/s
    expect(point).toBeLessThan(2);
    expect(dip).toBeLessThan(0.45); // the dips are unhurried
  });
  it('she dips the paw two or three times from the wrist', () => {
    const r = frames.filter((f) => f.s >= 1.05 && f.s <= 2.2).map((f) => f.rot);
    const dips = r.filter((v, i) => i > 0 && i < r.length - 1 && v < r[i - 1] && v <= r[i + 1] && v < -0.9).length;
    expect(dips).toBeGreaterThanOrEqual(2);
    expect(dips).toBeLessThanOrEqual(3);
  });
  it('her weight goes onto the other front leg, whose paw stays planted, and her head tilts toward the wave', () => {
    const mid = up()[10];
    expect(mid.head.x).not.toBeCloseTo(sit().head.x, 3);
    for (const f of frames) expect(f.other.distanceTo(sit().other), `at ${f.s} s`).toBeLessThan(0.008);
  });
  it('the weight shift never adds up from frame to frame, in body, chest or head', () => {
    const { body, head, underside } = cat.userData.parts;
    const at = () => [body.position.x, underside.position.x, head.position.x, head.rotation.y, head.rotation.z];
    splash.drawAt(WALK); const sat = at();
    for (let i = 0; i <= ENDING_LEN.wave * FPS; i++) {
      splash.drawAt(WALK + i / FPS);
      at().forEach((v, k) => expect(Math.abs(v - sat[k])).toBeLessThan(k < 3 ? 0.04 : 0.3));
    }
    at().forEach((v, k) => expect(v).toBeCloseTo(sat[k], 6));
  });
  it('the leg\'s shading comes back exactly too', () => {
    const nor = cat.userData.parts.legs[1].children[0].geometry.attributes.normal;
    splash.drawAt(WALK); const sat = Float32Array.from(nor.array);
    splash.drawAt(WALK + 1.5); splash.drawAt(WALK + 2.95);
    expect(Math.max(...sat.map((v, i) => Math.abs(v - nor.array[i])))).toBeLessThan(1e-4);
  });
  it('she starts from the sit and is back in it at the end', () => {
    const last = /** @type {(typeof frames)[number]} */ (frames.at(-1));
    expect(last.paw.distanceTo(sit().paw)).toBeLessThan(1e-4);
    expect(sit().paw.y).toBeLessThan(0.1);
    expect(Math.abs(last.bend - sit().bend)).toBeLessThan(1e-3);
    for (let k = 0; k < last.limb.length; k++) expect(Math.abs(last.limb[k] - sit().limb[k])).toBeLessThan(1e-4);
  });
});

describe('splash, drawn version: the wave bends at the elbow too', () => {
  const css = readSource('src/splash/flat.css');
  const html = readSource('index.html');
  /** The turns (deg) one @keyframes block names, in order. @param {string} name */
  const turns = (name) => {
    const from = css.indexOf(`@keyframes ${name} `);
    const block = from < 0 ? '' : css.slice(from + 1).split('@')[0];
    return [...block.matchAll(/rotate\((-?\d+)deg\)/g)].map((m) => Number(m[1]));
  };
  it('the near front leg has a forearm of its own', () => {
    expect(html).toContain('class="part p-fore"');
    expect(css).toContain('[data-e="1"] .p-fore');
  });
  it('the upper arm stays low and the forearm folds up from the elbow, with two soft dips', () => {
    expect(Math.min(...turns('e1-lfn'))).toBeGreaterThanOrEqual(-60); // no stick swung out from the shoulder
    const fore = turns('e1-fore');
    expect(Math.min(...fore)).toBeLessThanOrEqual(-120);
    const raised = fore.filter((v) => v <= -100);
    expect(raised.filter((v) => v > -130)).toHaveLength(2); // two dips
    expect(Math.max(...raised) - Math.min(...raised)).toBeLessThanOrEqual(35);
  });
});
