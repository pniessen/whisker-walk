// Sahar and the cracked jar in the world: Sahar and her jar, the paw prints, the three springs' shimmer, the tall stone and its long shadow, the guide star, the sky's looks, the dawn caravan and the
// scratch-here patches. index.js and rules.js say what happens; nothing here saves. Everything the story adds is its group (gone at walk end); the fog, sun and sky it changes are put back at dispose.
// Flat things (prints, springs, shadow, patches) lie draped on the sand, one mesh each; nothing casts a shadow; nothing is solid but Sahar, her jar and the stone (colliders, so nobody walks through them).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withLocalUuids } from '../../world/localuuids.js';
import { litMaterial } from '../../render/materials.js';
import { saharShape, jarShape } from './shape.js';
import { SAHAR, JAR, TRAIL, PRINT_GAP, SPRINGS, SPRING_R, STONE, SHADOW_LEN, PATCHES, STAR } from './spots.js';
import { lookAt, starDir } from './rules.js';

/** @typedef {{ x: number, y?: number, z: number }} At */
const SKY_R = 140;
const GOLD = 0xe8b84a;
const IN_ARMS = Object.freeze({ x: 0.12, y: 0.7, z: 0.34 }); // where the jar rides in Sahar's arms (in her own frame)
const PRINT = 0x73502a, WATER = 0x2fb5c4, SHALLOW = 0x9fe6da, SHADOW = 0x3a2c22, SCRATCH = 0x7a5a38, MARK = 0xa23b2a, HEAP = 0xd6b27a;

/** A bright core with four thin rays (a data texture: no canvas), for the guide star. */
function dotTexture() {
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x - 15.5) / 16, v = (y - 15.5) / 16, r2 = u * u + v * v;
      const ray = (Math.exp(-Math.abs(v) * 22) * Math.max(0, 1 - Math.abs(u))) ** 1.5 + (Math.exp(-Math.abs(u) * 22) * Math.max(0, 1 - Math.abs(v))) ** 1.5;
      const a = Math.min(1, Math.exp(-r2 * 30) * 1.2 + Math.exp(-r2 * 6) * 0.25 + ray * 0.9), i = (y * n + x) * 4;
      d[i] = 255; d[i + 1] = 250; d[i + 2] = 225; d[i + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** @param {import('../../types/placestory.js').StoryHost} host */
export function createDunesScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`dunes-story:${key}`, fn));
  const reduced = host.reducedMotion;
  const root = local('group', () => host.add(new THREE.Group()));
  root.name = 'dunes-story';
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => host.ground.y(x, z);
  const y = (/** @type {At} */ p) => gy(p.x, p.z);
  const body = local('body', () => litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
  const flat = (/** @type {number} */ opacity = 1) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: opacity < 1, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  /** Paints a geometry one colour and lays it on the sand: every vertex's height is the ground's there plus `lift`. */
  const lay = (/** @type {THREE.BufferGeometry} */ g0, /** @type {number} */ hex, lift = 0.07) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    const p = g.attributes.position, c = new THREE.Color(hex), col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { p.setY(i, gy(p.getX(i), p.getZ(i)) + lift); c.toArray(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  /** A flat disc of radius r at (x, z), lying down. */
  const disc = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ seg = 14) => new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2).translate(x, 0, z);
  const merge = (/** @type {THREE.BufferGeometry[]} */ gs) => local(`merge${gs.length}`, () => mergeAll(gs));
  const decal = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ g, /** @type {number} */ opacity = 1) => {
    const m = local(name, () => new THREE.Mesh(g, flat(opacity)));
    m.name = `dunes-story:${name}`;
    m.userData.noCast = true; m.userData.noMerge = true; m.frustumCulled = false;
    m.visible = false;
    root.add(m);
    return m;
  };

  // ---- Sahar and her jar -------------------------------------------------------------------------------------------------------------------------------------
  const saharGroup = local('saharGroup', () => new THREE.Group());
  saharGroup.name = 'dunes-story:sahar';
  const saharMesh = local('sahar', () => new THREE.Mesh(saharShape(), body));
  saharMesh.userData.noCast = true;
  saharGroup.add(saharMesh);
  saharGroup.position.set(SAHAR.x, y(SAHAR), SAHAR.z);
  root.add(saharGroup);
  const jarBuilt = local('jarShape', jarShape);
  const jarGroup = local('jarGroup', () => new THREE.Group());
  jarGroup.name = 'dunes-story:jar';
  const jarMesh = local('jar', () => new THREE.Mesh(jarBuilt.geometry, body));
  jarMesh.userData.noCast = true;
  jarGroup.add(jarMesh);
  jarGroup.position.set(JAR.x, y(JAR), JAR.z);
  root.add(jarGroup);
  const crackColour = (/** @type {number} */ i, /** @type {number} */ hex) => {
    const a = jarBuilt.geometry.attributes.color, c = new THREE.Color(hex), [s, n] = jarBuilt.crackRanges[i];
    for (let v = s; v < s + n; v++) a.setXYZ(v, c.r, c.g, c.b);
    a.needsUpdate = true;
  };

  // ---- the paw prints: a pad and four toes, left and right in turn, along the way to the first spring ---------------------------------------------------------------
  const prints = (() => {
    /** @type {THREE.BufferGeometry[]} */ const parts = [];
    let n = 0;
    for (let i = 0; i + 1 < TRAIL.length; i++) {
      const a = TRAIL[i], b = TRAIL[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
      for (let s = PRINT_GAP / 2; s < len - 0.5; s += PRINT_GAP, n++) {
        const side = n % 2 ? 1 : -1, cx = a.x + dx * s - dz * 0.3 * side, cz = a.z + dz * s + dx * 0.3 * side; // (dx, dz) is the way she walks: the toes point along it
        parts.push(lay(disc(0.2, cx, cz, 6), PRINT, 0.06));
        for (let t = -1.5; t <= 1.5; t++) parts.push(lay(disc(0.1, cx + dx * 0.32 - dz * 0.13 * t - dx * 0.04 * t * t, cz + dz * 0.32 + dx * 0.13 * t - dz * 0.04 * t * t, 5), PRINT, 0.06));
      }
    }
    return decal('prints', merge(parts));
  })();

  // ---- the springs: a blue shimmer each, found one by one (a prefix of one mesh's draw range) --------------------------------------------------------------------
  const springVerts = (16 + 32) * 3; // (a disc of 16 and a ring of 32 triangles a spring, drawn non-indexed)
  const springs = (() => {
    /** @type {THREE.BufferGeometry[]} */ const parts = [];
    for (const s of SPRINGS) parts.push(lay(disc(SPRING_R * 0.72, s.x, s.z, 16), WATER, 0.07), lay(new THREE.RingGeometry(SPRING_R * 0.72, SPRING_R, 16, 1).rotateX(-Math.PI / 2).translate(s.x, 0, s.z), SHALLOW, 0.06));
    const g = merge(parts);
    g.setDrawRange(0, 0);
    const m = decal('springs', g);
    m.visible = true;
    return m;
  })();

  // ---- the tall stone and its long shadow, towards the second spring ------------------------------------------------------------------------------------------------
  const stone = local('stone', () => {
    const g = new THREE.Group();
    g.name = 'dunes-story:stone';
    const paint = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) => { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); geo.deleteAttribute('uv'); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo.index ? geo.toNonIndexed() : geo; };
    const parts = [paint(new THREE.CylinderGeometry(0.26, 0.48, 2.6, 7).translate(0, 1.3, 0), 0xc9a77c), paint(new THREE.SphereGeometry(0.34, 7, 5).scale(1, 0.7, 1).translate(0, 2.7, 0), 0xb89468), paint(new THREE.SphereGeometry(0.4, 7, 5).scale(1.3, 0.5, 1.1).translate(0.3, 0.2, 0.2), 0xb08a5e), paint(new THREE.SphereGeometry(0.3, 6, 5).scale(1.2, 0.5, 1).translate(-0.4, 0.15, -0.3), 0xbf9a6e)];
    const m = new THREE.Mesh(mergeGeometries(parts), body);
    m.userData.noCast = true;
    g.add(m);
    g.position.set(STONE.x, y(STONE), STONE.z);
    root.add(g);
    return g;
  });
  const shadow = (() => {
    const dx = SPRINGS[1].x - STONE.x, dz = SPRINGS[1].z - STONE.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d, N = 14;
    const pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const s = 0.4 + (SHADOW_LEN * i) / N, w = 0.75 - 0.5 * (i / N); // (wide at the foot, narrow at the tip)
      for (const sd of [-1, 1]) pos.push(STONE.x + ux * s - uz * w * sd, 0, STONE.z + uz * s + ux * w * sd);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    return decal('shadow', lay(g, SHADOW, 0.05), 0.4);
  })();

  // ---- the guide star: one soft point in the sky towards the third spring, a beam of light over what a nudge wants -------------------------------------------------------
  const starMat = local('starMat', () => new THREE.PointsMaterial({ map: dotTexture(), color: 0xfff4d0, size: 54, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  const star = local('star', () => new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)), starMat));
  star.name = 'dunes-story:star';
  star.frustumCulled = false; star.visible = false; star.userData.noCast = true;
  root.add(star);
  const beamMat = local('beamMat', () => new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  const beam = local('beam', () => new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.4, 14, 12, 1, true).translate(0, 7, 0), beamMat));
  beam.name = 'dunes-story:beam';
  beam.userData.noCast = true; beam.frustumCulled = false; beam.visible = false;
  root.add(beam);

  // ---- the sky: a dome of colour round the cat, and the walk's fog, sun and sky as they were --------------------------------------------------------------------------
  // (the dome's colour is strongest at the horizon and thin overhead, so a warm evening never greys the blue: its alpha is a vertex colour's fourth number)
  const domeMat = local('domeMat', () => new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, side: THREE.BackSide }));
  const dome = local('dome', () => {
    const g = new THREE.SphereGeometry(SKY_R, 16, 10), p = g.attributes.position, a = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) { a.set([1, 1, 1, Math.max(0.18, Math.min(1, 1 - (p.getY(i) / SKY_R) * 1.3))], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 4));
    return new THREE.Mesh(g, domeMat);
  });
  dome.name = 'dunes-story:dome';
  dome.userData.noCast = true; dome.frustumCulled = false; dome.visible = false;
  root.add(dome);
  const fog = /** @type {THREE.Fog | null} */ (host.scene.fog instanceof THREE.Fog ? host.scene.fog : null);
  const base = fog ? { near: fog.near, far: fog.far, color: fog.color.getHex() } : null;
  /** @type {THREE.DirectionalLight[]} */ const suns = [];
  /** @type {THREE.HemisphereLight[]} */ const hemis = [];
  host.scene.traverse((o) => { if (/** @type {THREE.DirectionalLight} */ (o).isDirectionalLight) suns.push(/** @type {THREE.DirectionalLight} */ (o)); else if (/** @type {THREE.HemisphereLight} */ (o).isHemisphereLight) hemis.push(/** @type {THREE.HemisphereLight} */ (o)); });
  const sunWas = suns.map((s) => ({ c: s.color.getHex(), i: s.intensity })), hemiWas = hemis.map((h) => ({ c: h.color.getHex(), i: h.intensity }));
  const tint = new THREE.Color();
  const view = { level: 0, star: 0, show: false };

  /** The sky at `level` (0 noon, 1 late afternoon, 2 dusk, 3 dawn; rules.js lookAt). */
  function look(/** @type {number} */ level) {
    const L = lookAt(level);
    view.level = level; view.star = L.star;
    dome.visible = L.domeA > 0.001;
    domeMat.color.set(L.dome); domeMat.opacity = L.domeA;
    if (fog && base) { fog.near = base.near * L.fogMul; fog.far = base.far * L.fogMul; fog.color.set(base.color).lerp(tint.set(L.fog), L.fogK); }
    suns.forEach((s, i) => { s.color.set(sunWas[i].c).multiply(tint.set(L.sun)); s.intensity = sunWas[i].i * L.sunMul; });
    hemis.forEach((h, i) => { h.color.set(hemiWas[i].c).multiply(tint.set(L.hemi)); h.intensity = hemiWas[i].i * L.hemiMul; });
    starMat.opacity = Math.min(1, L.star);
    star.visible = L.star > 0.01 && view.show;
  }

  // ---- the scratch-here patches: a dark spot with a red cross, until it is dug ------------------------------------------------------------------------------------------
  /** @type {{ x: number, z: number, range: [number, number], dug: boolean }[]} */
  const patches = [];
  /** @type {THREE.Mesh | null} */ let patchMesh = null;
  function layPatches(/** @type {readonly { x: number, z: number }[]} */ spots) {
    /** @type {THREE.BufferGeometry[]} */ const parts = [];
    let at = 0;
    for (const s of spots) {
      const bar = (/** @type {number} */ a) => new THREE.PlaneGeometry(1.5, 0.18, 2, 1).rotateX(-Math.PI / 2).rotateY(a).translate(s.x, 0, s.z);
      const g = [lay(disc(PATCHES.r, s.x, s.z, 10), SCRATCH, 0.06), lay(bar(0.7), MARK, 0.075), lay(bar(-0.7), MARK, 0.075)];
      const n = g.reduce((v, q) => v + q.attributes.position.count, 0);
      patches.push({ x: s.x, z: s.z, range: [at, n], dug: false });
      at += n;
      parts.push(...g);
    }
    if (!parts.length) return;
    patchMesh = decal('patches', merge(parts));
    patchMesh.visible = true;
  }
  function dugPatch(/** @type {number} */ i) {
    const p = patches[i], g = patchMesh?.geometry;
    if (!p || !g) return;
    p.dug = true;
    const a = g.attributes.color, c = new THREE.Color(HEAP);
    for (let v = p.range[0]; v < p.range[0] + p.range[1]; v++) a.setXYZ(v, c.r, c.g, c.b);
    a.needsUpdate = true;
  }

  let time = 0;
  function sparkle(/** @type {At} */ p, color = 0xfff2c0, n = 10) { /** @type {{ fx?: { burst(at: At, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); }

  return {
    sahar: saharGroup, jar: jarGroup, stone, shadow, prints, springs, star, beam, view, look, layPatches, dugPatch, patches, sparkle, local, y, gy,
    /** Sahar stands here, turned to `yaw`, `walking`: a small bob. */
    setSahar(/** @type {At} */ p, /** @type {number} */ yaw, walking = false) {
      saharGroup.position.set(p.x, y(p) + (walking && !reduced ? Math.abs(Math.sin(time * 7)) * 0.05 : 0), p.z);
      saharGroup.rotation.y = yaw;
    },
    /** Sahar turns a little towards `p` (never snapping). */
    faceSahar(/** @type {At} */ p, /** @type {number} */ dt) {
      const want = Math.atan2(p.x - saharGroup.position.x, p.z - saharGroup.position.z);
      const was = saharGroup.rotation.y, d = Math.atan2(Math.sin(want - was), Math.cos(want - was));
      saharGroup.rotation.y = was + (reduced ? d : Math.sign(d) * Math.min(Math.abs(d), 3 * dt));
    },
    /** Pieces 0..n-1 of the jar's crack are mended in gold. */
    mendTo(/** @type {number} */ n) { for (let i = 0; i < 3; i++) crackColour(i, i < n ? GOLD : 0x3a2418); },
    /** The jar goes into Sahar's arms for the road. */
    carryJar() { saharGroup.add(jarGroup); jarGroup.position.set(IN_ARMS.x, IN_ARMS.y, IN_ARMS.z); jarGroup.scale.setScalar(0.7); },
    /** `n` springs are shown. */
    springsShown(/** @type {number} */ n) { springs.geometry.setDrawRange(0, n * springVerts); },
    /** The beam stands over `p`, or goes away (null). */
    beacon(/** @type {At | null} */ p) {
      beam.visible = !!p;
      if (p) beam.position.set(p.x, y(p), p.z);
      beamMat.opacity = p ? 0.4 : 0;
    },
    update(/** @type {number} */ dt, /** @type {At} */ cat) {
      time += dt;
      if (dome.visible) dome.position.set(cat.x, y(cat), cat.z);
      if (star.visible) {
        const d = starDir(cat, SPRINGS[2], STAR);
        star.position.set(cat.x + d.x * STAR.dist, y(cat) + 1 + d.y * STAR.dist, cat.z + d.z * STAR.dist);
        starMat.size = reduced ? 54 : 54 + 6 * Math.sin(time * 2.2);
      }
      if (beam.visible && !reduced) beamMat.opacity = 0.35 + 0.1 * Math.sin(time * 2);
      if (!reduced) /** @type {THREE.MeshBasicMaterial} */ (springs.material).color.setScalar(0.92 + 0.08 * Math.sin(time * 1.6));
    },
    /** `show`: the star may be seen (the story has reached dusk). */
    starOn(/** @type {boolean} */ on) { view.show = on; star.visible = on && view.star > 0.01; },
    /** the walk's own fog, sun and sky back as they were */
    restore() {
      if (fog && base) { fog.near = base.near; fog.far = base.far; fog.color.set(base.color); }
      suns.forEach((s, i) => { s.color.set(sunWas[i].c); s.intensity = sunWas[i].i; });
      hemis.forEach((h, i) => { h.color.set(hemiWas[i].c); h.intensity = hemiWas[i].i; });
    },
    dispose() { this.restore(); },
  };
}

/** Merges painted, non-indexed geometries that share position and colour attributes. */
function mergeAll(/** @type {THREE.BufferGeometry[]} */ gs) {
  let n = 0;
  for (const g of gs) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let at = 0;
  for (const g of gs) {
    const p = g.attributes.position, c = g.attributes.color;
    pos.set(/** @type {Float32Array} */ (p.array), at * 3);
    if (c) col.set(/** @type {Float32Array} */ (c.array), at * 3);
    at += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
