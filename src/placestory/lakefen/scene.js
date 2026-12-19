// Glim's Light in the world: the far spark, the reed spark she carries, the lanterns' glow, the glow along the boardwalk, the ring of lily pads (with their splash and soft dip) and the beacon of a nudge.
// index.js and rules.js say what happens; nothing here saves. Everything it adds is one group (gone at walk end). Only glow: no light is added (the place's own dusk stays), and nothing is dark enough to lose the path.
import * as THREE from 'three';
import { withLocalUuids } from '../../world/localuuids.js';
import { LANTERN, SMALL_LANTERNS, PAD_RING, PAD_R, STRETCHES, BOARDWALK_X } from './spots.js';
import { GLOW } from './rules.js';

/** @typedef {{ x: number, y?: number, z: number }} At */
const H = Object.freeze({ reed: 0.45, gem: 0.98, rim: 0.004, ring: 0.01, pad: 0.07 }); // (heights above the ground, metres)
const WARM = 0xffd488, SPARK = 0xfff0b0, PAD = 0x6fae62, SPLASH = 0xcfe4f0;

/** A soft round dot (a data texture: no canvas). */
function dotTexture() {
  const n = 16, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const a = Math.max(0, 1 - Math.hypot(x - 7.5, y - 7.5) / 8) ** 1.6, i = (y * n + x) * 4;
      d[i] = 255; d[i + 1] = 245; d[i + 2] = 190; d[i + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter; // (a big halo is soft, not blocks)
  t.needsUpdate = true;
  return t;
}

/** @param {import('../../types/placestory.js').StoryHost} host */
export function createLakefenScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`lakefen-story:${key}`, fn));
  const reduced = host.reducedMotion;
  const root = local('group', () => host.add(new THREE.Group()));
  root.name = 'lakefen-story';
  const y = (/** @type {At} */ p) => host.ground.y(p.x, p.z);
  const tex = local('tex', dotTexture);
  const glowMat = (/** @type {number} */ color, opacity = 0) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const halo = (/** @type {number} */ size, opacity = 1) => new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)), new THREE.PointsMaterial({ size, sizeAttenuation: true, color: WARM, map: tex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  let time = 0;

  // ---- the lanterns: a lit paper globe over each unlit one (the base world's is drawn pale), and a halo --------------------------------------------------------------
  const lamp = (/** @type {At} */ p, /** @type {number} */ yy, /** @type {number} */ r, /** @type {number} */ z, /** @type {string} */ name) => local(name, () => {
    const g = new THREE.Group(); g.name = name; g.visible = false;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), new THREE.MeshBasicMaterial({ color: WARM, fog: false }));
    globe.scale.y = 1.2; globe.userData.noCast = true;
    const h = halo(r * 9, 0.9); h.frustumCulled = false;
    g.add(globe, h);
    g.position.set(p.x, yy, z);
    root.add(g);
    return g;
  });
  const big = lamp(LANTERN, 1.78, 0.5, LANTERN.z + 0.08, 'big');
  const small = SMALL_LANTERNS.map((p, i) => lamp(p, 1.66, 0.22, p.z, `small${i}`));
  /** @type {boolean[]} */ const lamps = [false, false, false, false];
  const lampMeshes = [big, ...small];

  // ---- the glow along the boardwalk: four stretches of soft light on the planks, never dimmer than the floor ---------------------------------------------------------------
  const stretches = STRETCHES.map((s, i) => local(`stretch${i}`, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, Math.abs(s.b - s.a)), glowMat(WARM, GLOW.floor));
    m.rotation.x = -Math.PI / 2;
    m.position.set(BOARDWALK_X, 0.105, (s.a + s.b) / 2);
    m.userData.noCast = true; m.renderOrder = 2;
    root.add(m);
    return m;
  }));
  /** @type {number[]} */ const target = [GLOW.floor, GLOW.floor, GLOW.floor, GLOW.floor];

  // ---- the sparks: the far one that answers, and the one on a reed ---------------------------------------------------------------------------------------------------------
  const far = local('far', () => { const g = new THREE.Group(); g.visible = false; g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: SPARK, fog: false })), halo(2.6)); root.add(g); return g; });
  const sparkMesh = () => {
    const g = new THREE.Group();
    const reed = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.9, 4), new THREE.MeshLambertMaterial({ color: 0x8fa064 }));
    reed.position.y = H.reed;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: SPARK, fog: false }));
    gem.position.y = H.gem;
    const h = halo(1.1); h.position.y = H.gem; h.frustumCulled = false;
    g.add(reed, gem, h);
    return g;
  };

  // ---- the lily pads: seven round pads in the east pool; each dips softly and sends a ring when she lands --------------------------------------------------------------------------
  const pads = PAD_RING.map((p, i) => local(`pad${i}`, () => {
    const g = new THREE.Group(); g.visible = false;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(PAD_R, 14, 0.3, Math.PI * 1.85), new THREE.MeshBasicMaterial({ color: PAD, fog: false }));
    disc.rotation.x = -Math.PI / 2; disc.userData.noCast = true;
    const rim = new THREE.Mesh(new THREE.RingGeometry(PAD_R * 0.9, PAD_R * 1.12, 16), glowMat(SPARK, 0.35)); // a pale rim: readable on a small screen
    rim.rotation.x = -Math.PI / 2; rim.position.y = H.rim;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 20), glowMat(SPLASH, 0));
    ring.rotation.x = -Math.PI / 2; ring.position.y = H.ring; ring.visible = false;
    g.add(disc, rim, ring);
    g.position.set(p.x, H.pad + (i % 2) * 0.002, p.z);
    root.add(g);
    return { g, ring, dip: -1, age: -1 };
  }));

  // ---- the beacon: a soft tall column of warm light over the place that is wanted, after a nudge --------------------------------------------------------------------------------
  const beam = local('beam', () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 9, 10, 1, true).translate(0, 4.5, 0), glowMat(WARM, 0)); m.visible = false; m.userData.noCast = true; root.add(m); return m; });

  return {
    root, big, small, pads, far, sparkMesh,
    /** the level each stretch is heading for (it eases there; reduced motion: at once) */
    glowTarget: target,
    glowNow: () => stretches.map((m) => /** @type {THREE.MeshBasicMaterial} */ (m.material).opacity),
    /** a lantern's lit state (0 big, 1..3 small) */
    lamp: (/** @type {number} */ i, /** @type {boolean} */ on) => { lamps[i] = on; lampMeshes[i].visible = on; },
    lampLit: (/** @type {number} */ i) => lamps[i],
    padsShow(/** @type {boolean} */ on) { for (const p of pads) p.g.visible = on; },
    /** the answering spark at `at` (or hidden) */
    farAt(/** @type {{ x: number, y: number, z: number, on: boolean } | null} */ at) { far.visible = !!at?.on; if (at) far.position.set(at.x, y(at) + at.y, at.z); },
    /** a landing on pad `i`: a ring of water, a soft dip */
    splash(/** @type {number} */ i) {
      const p = pads[i]; p.age = 0; p.dip = reduced ? -1 : 0; p.ring.visible = true;
      /** @type {{ fx?: { burst(at: At, color: number, count?: number): void } }} */ (host.session).fx?.burst({ x: PAD_RING[i].x, y: 0.2, z: PAD_RING[i].z }, SPLASH, 8);
    },
    sparkle(/** @type {At} */ p, color = 0xfff2c0, n = 10) { /** @type {{ fx?: { burst(at: At, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); },
    /** the beacon over `at`, or away */
    beacon(/** @type {At | null} */ at) { beam.visible = !!at; if (at) beam.position.set(at.x, y(at), at.z); },
    beaconShown: () => beam.visible,
    update(/** @type {number} */ dt) {
      time += dt;
      stretches.forEach((m, i) => {
        const mat = /** @type {THREE.MeshBasicMaterial} */ (m.material), want = target[i] * (reduced ? 1 : 0.9 + 0.1 * Math.sin(time * 1.6 + i));
        mat.opacity = reduced ? want : mat.opacity + (want - mat.opacity) * Math.min(1, dt * 2.5);
      });
      for (const p of pads) {
        if (p.dip >= 0) { p.dip += dt; p.g.position.y = H.pad - 0.05 * Math.sin(Math.PI * Math.min(1, p.dip / 0.35)); if (p.dip >= 0.35) { p.dip = -1; p.g.position.y = H.pad; } }
        if (p.age >= 0) {
          p.age += dt;
          const u = Math.min(1, p.age / 1.3);
          p.ring.scale.setScalar(reduced ? 1 : 0.2 + 0.9 * u);
          /** @type {THREE.MeshBasicMaterial} */ (p.ring.material).opacity = 0.55 * (1 - u) * (1 - u);
          if (u >= 1) { p.age = -1; p.ring.visible = false; }
        }
      }
      if (beam.visible) /** @type {THREE.MeshBasicMaterial} */ (beam.material).opacity = reduced ? 0.22 : 0.2 + 0.08 * Math.sin(time * 2.4);
    },
    dispose() { tex.dispose(); root.removeFromParent(); }, // (the host frees the rest of what it was handed)
  };
}
