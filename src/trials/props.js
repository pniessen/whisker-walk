// Trial-only props, one per hazard kind: new meshes made when a trial starts and removed with it. Nothing here is in a world
// file; the Rooftops and the Lighthouse never see them outside a trial. Each prop shows its tell (a visible motion) and its
// active look; reduced motion shortens the motion (`amp` 0.4) but never removes it.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';

/** @typedef {import('../types/trials.js').HazardSpec} HazardSpec */
/** @typedef {import('../types/trials.js').HazardPhase} HazardPhase */
/** @typedef {{ group: import('three').Group, animate(phase: HazardPhase, k: number, t: number): void, dispose(): void }} Prop */

/** @param {import('three').BufferGeometry} g @param {number} color @param {number} [x] @param {number} [y] @param {number} [z] */
const part = (g, color, x = 0, y = 0, z = 0, extra = {}) => {
  const m = new THREE.Mesh(g, litMaterial(color, extra));
  m.position.set(x, y, z);
  return m;
};

/** @param {import('three').Group} group @returns {() => void} */
function disposer(group) {
  return () => {
    group.traverse((o) => {
      const m = /** @type {import('three').Mesh} */ (o);
      if (m.isMesh) { m.geometry.dispose(); /** @type {import('three').Material} */ (m.material).dispose(); }
    });
    group.parent?.remove(group);
    group.clear();
  };
}

/**
 * @param {HazardSpec} spec
 * @param {{ along?: { x: number, z: number }, amp: number }} o `along`: the unit direction of the gap or crossing, for a line or a gust
 * @returns {Prop}
 */
export function makeProp(spec, { along = { x: 1, z: 0 }, amp }) {
  const group = new THREE.Group();
  group.position.set(spec.at.x, spec.at.y, spec.at.z);
  group.rotation.y = Math.atan2(-along.z, along.x);
  /** @type {Prop['animate']} */
  let animate = () => {};
  const lerp = (a, b, k) => a + (b - a) * k;
  const wiggle = (phase, k, t) => (phase === 'idle' ? 0.05 : phase === 'tell' ? 0.25 * amp * Math.sin(t * 14) : 0.6 * amp * Math.sin(t * 9) * (1 - 0.3 * k));
  if (spec.kind === 'washing') {
    // a line strung over the gap, with shirts that sway in the tell and flap while it is active
    const half = Math.max(spec.radius, 1);
    group.add(part(new THREE.BoxGeometry(half * 2, 0.03, 0.03), 0x8a7a6a, 0, 0.6, 0));
    const shirts = [-0.6, 0, 0.6].map((x, i) => { const s = part(new THREE.BoxGeometry(0.4, 0.5, 0.04), [0xff7a8a, 0xfff4dc, 0x7ab8ff][i], x * half, 0.3, 0); group.add(s); return s; });
    animate = (phase, k, t) => shirts.forEach((s, i) => { s.rotation.z = wiggle(phase, k, t + i); s.scale.y = phase === 'active' ? 1.2 : 1; });
  } else if (spec.kind === 'sleeper') {
    // a dozing cat on the sill: a loaf that stirs in the tell and sits up, eyes open, while it is awake
    const body = part(new THREE.SphereGeometry(0.28, 10, 8), 0xb08a5a, 0, 0.18, 0);
    body.scale.set(1.3, 0.8, 1);
    const head = part(new THREE.SphereGeometry(0.16, 10, 8), 0xb08a5a, 0.3, 0.28, 0);
    group.add(body, head);
    animate = (phase, k, t) => { head.position.y = phase === 'idle' ? 0.2 + 0.01 * Math.sin(t * 2) : phase === 'tell' ? 0.3 + 0.03 * amp * Math.sin(t * 12) : 0.5; body.scale.y = phase === 'active' ? 1.2 : 0.8; };
  } else if (spec.kind === 'flock' || spec.kind === 'gulls') {
    // birds on the landing: they bob in the tell and burst upward and outward when it is active
    const color = spec.look ?? (spec.kind === 'gulls' ? 0xf4f4f4 : 0x9a9aa8);
    const birds = [[-0.5, 0.1], [0, -0.3], [0.4, 0.3], [0.7, -0.2], [-0.2, 0.5]].map(([x, z]) => { const b = part(new THREE.SphereGeometry(0.11, 8, 6), color, x, 0.11, z); b.scale.set(1.3, 1, 1); group.add(b); return b; });
    animate = (phase, k, t) => birds.forEach((b, i) => {
      const lift = phase === 'active' ? lerp(0.2, 1.8, Math.min(1, k * 2)) * (0.7 + 0.1 * i) : phase === 'tell' ? 0.06 * amp * (1 + Math.sin(t * 16 + i)) : 0;
      b.position.y = 0.11 + lift;
    });
  } else if (spec.kind === 'sprinkler') {
    // a lawn sprinkler: it gurgles (a wobble and a few drops) in the tell, then the head turns and the jet sweeps round the stretch
    const head = part(new THREE.CylinderGeometry(0.06, 0.09, 0.3, 8), 0x4a7a9a, 0, 0.15, 0);
    const arm = new THREE.Group();
    const jets = [0.45, 0.9, 1.35].map((r) => { const d = part(new THREE.SphereGeometry(0.07, 6, 5), 0x9ad4ff, r * Math.max(spec.radius, 1) * 0.7, 0.3 + 0.35 * r, 0, { transparent: true }); arm.add(d); return d; });
    arm.position.y = 0.3;
    group.add(head, arm);
    animate = (phase, k, t) => {
      head.rotation.z = phase === 'tell' ? 0.12 * amp * Math.sin(t * 20) : 0;
      arm.rotation.y = phase === 'active' ? k * Math.PI * 2 * (amp > 0.5 ? 1 : 0.3) : 0;
      jets.forEach((d, i) => { /** @type {import('three').MeshStandardMaterial} */ (d.material).opacity = phase === 'idle' ? 0 : phase === 'tell' ? 0.35 + 0.2 * Math.sin(t * 12 + i) : 0.9; d.scale.setScalar(phase === 'active' ? 1.5 : 1); });
    };
  } else if (spec.kind === 'wave') {
    // water that heaves in the tell and breaks over the top while it is active
    const wave = part(new THREE.CylinderGeometry(spec.radius * 0.9, spec.radius * 1.1, 1, 14), 0x6ab8e8, 0, 0, 0, { transparent: true });
    group.add(wave);
    animate = (phase, k, t) => {
      const h = phase === 'idle' ? 0.05 : phase === 'tell' ? 0.3 + 0.2 * amp * Math.sin(t * 8) : 1.4;
      wave.scale.y = h; wave.position.y = h / 2;
      /** @type {import('three').MeshStandardMaterial} */ (wave.material).opacity = phase === 'idle' ? 0.2 : phase === 'tell' ? 0.45 : 0.7;
    };
  } else {
    // a gust: streaks that slide along the crossing, faint in the tell and fast and bright while it blows
    const streaks = [-1.5, 0, 1.5].map((x, i) => { const s = part(new THREE.BoxGeometry(1.2, 0.03, 0.03), 0xffffff, x, 0.4 + 0.25 * i, 0.2 * i - 0.2, { transparent: true }); group.add(s); return s; });
    animate = (phase, k, t) => streaks.forEach((s, i) => {
      s.position.x = ((t * (phase === 'active' ? 5 : 1.5) * amp + i * 1.7) % (spec.radius * 2)) - spec.radius;
      /** @type {import('three').MeshStandardMaterial} */ (s.material).opacity = phase === 'idle' ? 0.12 : phase === 'tell' ? 0.45 : 0.9;
    });
  }
  return { group, animate, dispose: disposer(group) };
}
