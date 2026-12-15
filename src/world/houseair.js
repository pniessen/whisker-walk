// THE OLD HOUSE'S AIR (Old House step 2, Task 7, ruling D16): by day every window but
// the cellar's throws one soft sunbeam slanting down into its room, with a few dust motes
// drifting in it. One merged beam mesh and one Points mesh per level, both additive,
// depthWrite off, noCast, noMerge and tagged houseDetail / houseLevel; update shows only
// the levels in full. At dusk nothing is made. Under reduced motion the motes hold still.
// Motes are seeded by hash01 and drift on sines of `t`: no random draws, and update
// allocates nothing.

import * as THREE from 'three';
import { hash01 } from './builder.js';

export const SUNBEAM = Object.freeze({ length: 3.2, drop: 1.6, width: 1.2, opacity: 0.3, motes: 22 });
const IN = 0.1; // the beam starts this far inside the wall
const AMP = 0.12; // a mote's drift, m
/** @typedef {import('../types/houseplan.js').Win} Win */
/** @typedef {{ level: string, w: Win, at: (s: number, v: number) => number[], min: number[], max: number[] }} Beam */
/** @typedef {{ level: string, mesh: THREE.Mesh, points: THREE.Points, base: Float32Array, phase: Float32Array, rate: Float32Array, mp: Float32Array, n: number, placed: boolean, gold?: number }} Layer */
/** @typedef {{ windows: readonly Win[], rooms: readonly import('../types/houseplan.js').Room[], levels: readonly { id: string, y: number }[], dusk?: boolean, reducedMotion?: boolean, mood?: { sun: number, flash: number, motes: number } | null }} AirOptions */
/** @type {Record<string, number[]>} */
const SIDE = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }; // inward (x, z)

export function createHouseAir(/** @type {THREE.Scene} */ scene, /** @type {AirOptions} */ { windows, rooms, levels, dusk = false, reducedMotion = false, mood = /** @type {{ sun: number, flash: number, motes: number } | null} */ (null) }) {
  const beams = /** @type {Beam[]} */ ([]);
  const layers = /** @type {Layer[]} */ ([]);
  if (dusk) return { beams, update() {}, dispose() {} };

  const levelY = new Map(levels.map((l) => [l.id, l.y]));
  const byLevel = /** @type {Map<string, Beam[]>} */ (new Map());
  for (const w of windows) {
    const room = rooms.find((r) => r.id === w.room);
    if (!room || room.level === 'cellar') continue;
    const [ix, iz] = SIDE[w.side];
    const alongX = iz !== 0; // a north or south wall runs along x
    const edge = w.side === 'n' ? room.minZ : w.side === 's' ? room.maxZ : w.side === 'w' ? room.minX : room.maxX;
    const zone = room.zone ?? room.level; // the wing's rooms are drawn with their zone
    const ly = /** @type {number} */ (levelY.get(room.level));
    const y0 = ly + (w.sill + w.head) / 2;
    const y1 = Math.max(ly + 0.03, y0 - SUNBEAM.drop);
    const hw = Math.min(SUNBEAM.width, w.width) / 2;
    const a = IN; // near end, from the wall
    const b = IN + SUNBEAM.length;
    // a point of the beam: distance s from the wall, lateral v in [-1, 1]
    const at = (/** @type {number} */ s, /** @type {number} */ v) => {
      const k = (s - a) / (b - a);
      const along = w.at + v * hw;
      const into = edge + (alongX ? iz : ix) * s;
      return alongX ? [along, y0 + (y1 - y0) * k, into] : [into, y0 + (y1 - y0) * k, along];
    };
    const corners = [at(a, -1), at(a, 1), at(b, -1), at(b, 1)];
    const box = {
      level: zone, w, at,
      min: [0, 1, 2].map((i) => Math.min(...corners.map((c) => c[i]))),
      max: [0, 1, 2].map((i) => Math.max(...corners.map((c) => c[i]))),
    };
    beams.push(box);
    if (!byLevel.has(zone)) byLevel.set(zone, []);
    /** @type {Beam[]} */ (byLevel.get(zone)).push(box);
  }

  const tag = (/** @type {THREE.Object3D} */ o, /** @type {string} */ level) => {
    o.userData.noCast = true;
    o.userData.noMerge = true;
    o.userData.houseDetail = true;
    o.userData.houseLevel = level;
    o.frustumCulled = false;
    o.renderOrder = 2;
  };
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, vertexColors: true, transparent: true, opacity: SUNBEAM.opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  // beauty pass 7: each mote is a soft round glint (a small canvas disc), not a hard white square
  const dot = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const x = c.getContext?.('2d');
    if (typeof x?.createRadialGradient !== 'function') return null;
    const g = x.createRadialGradient(8, 8, 0, 8, 8, 8);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 16, 16);
    return new THREE.CanvasTexture(c);
  })();
  const moteMat = new THREE.PointsMaterial({
    map: dot, alphaTest: 0, color: 0xfff0c8, size: 0.075, sizeAttenuation: true, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });

  for (const [level, list] of byLevel) {
    // the beams: six corners each (a bright middle fading to the sides and the far end)
    const pos = new Float32Array(list.length * 18);
    const col = new Float32Array(list.length * 18);
    const idx = /** @type {number[]} */ ([]);
    list.forEach((/** @type {Beam} */ bx, /** @type {number} */ i) => {
      const verts = [bx.at(IN, -1), bx.at(IN, 0), bx.at(IN, 1), bx.at(IN + SUNBEAM.length, -1), bx.at(IN + SUNBEAM.length, 0), bx.at(IN + SUNBEAM.length, 1)];
      const shade = [0.3, 1, 0.3, 0, 0, 0];
      verts.forEach((v, k) => {
        pos.set(v, i * 18 + k * 3);
        col.set([shade[k] * 1, shade[k] * 0.92, shade[k] * 0.7], i * 18 + k * 3);
      });
      const o = i * 6;
      idx.push(o, o + 1, o + 4, o, o + 4, o + 3, o + 1, o + 2, o + 5, o + 1, o + 5, o + 4);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, beamMat);
    mesh.name = `house-beams-${level}`;
    tag(mesh, level);
    scene.add(mesh);

    // the motes: a base spot on the beam's middle line plus a slow drift of AMP on each axis
    const n = list.length * SUNBEAM.motes;
    const base = new Float32Array(n * 3);
    const phase = new Float32Array(n * 3);
    const rate = new Float32Array(n * 3);
    list.forEach((/** @type {Beam} */ bx, /** @type {number} */ i) => {
      for (let m = 0; m < SUNBEAM.motes; m++) {
        const j = i * SUNBEAM.motes + m;
        const sx = bx.w.at, sz = bx.min[0] + bx.min[2];
        const u = 0.08 + 0.84 * hash01(sx + m, sz, 1);
        const v = (hash01(sx, sz + m, 2) * 2 - 1) * 0.8;
        base.set(bx.at(IN + u * SUNBEAM.length, v), j * 3);
        for (let c = 0; c < 3; c++) {
          phase[j * 3 + c] = hash01(sx + m, sz + c, 3 + c) * Math.PI * 2;
          rate[j * 3 + c] = 0.25 + 0.45 * hash01(sz + m, sx + c, 7 + c);
        }
      }
    });
    const mp = new Float32Array(n * 3);
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    const points = new THREE.Points(mg, moteMat);
    points.name = `house-motes-${level}`;
    tag(points, level);
    scene.add(points);
    const layer = { level, mesh, points, base, phase, rate, mp, n, placed: false };
    layers.push(layer);
  }

  // beauty pass 3: a mote near the cat is swept round her as she walks (cat { x, y, z }, energy 0..1; none when she is still or motion is reduced)
  let cx = 0, cy = 0, cz = 0, ce = 0, tone = 1, amp = AMP;
  let gold = 0, gx = 0, gy = 0, gz = 0, goldLow = false; // beauty pass 7 (housevista.js): the golden moment gathers the motes round a focal point
  function place(/** @type {Layer} */ L, /** @type {number} */ t) {
    const { base, phase, rate, mp, n } = L;
    for (let j = 0; j < n * 3; j++) mp[j] = base[j] + amp * Math.sin(t * rate[j] + phase[j]);
    if (ce > 0.02) {
      for (let m = 0; m < n; m++) {
        const o = m * 3;
        const dx = mp[o] - cx, dz = mp[o + 2] - cz, dy = mp[o + 1] - cy - 0.5;
        const d2 = dx * dx + dz * dz;
        if (d2 > 1.9 || dy > 1.4 || dy < -1.4) continue;
        const k = ce * (1 - d2 / 1.9);
        const a = t * 2.2 + m;
        mp[o] += -dz * 0.4 * k + Math.cos(a) * 0.1 * k;
        mp[o + 1] += 0.16 * k;
        mp[o + 2] += dx * 0.4 * k + Math.sin(a) * 0.1 * k;
      }
    }
    if (gold > 0.005) {
      for (let m = 0; m < n; m += goldLow ? 2 : 1) {
        const o = m * 3, a = t * 0.5 + m * 2.4, r = 0.25 + 0.55 * ((m * 7) % 11) / 11;
        mp[o] += (gx + Math.cos(a) * r - mp[o]) * 0.9 * gold;
        mp[o + 1] += (gy + 0.1 + 0.5 * Math.sin(a * 1.3 + m) - mp[o + 1]) * 0.9 * gold;
        mp[o + 2] += (gz + Math.sin(a) * r - mp[o + 2]) * 0.9 * gold;
      }
    }
    L.points.geometry.attributes.position.needsUpdate = true;
    L.placed = true;
    L.gold = gold;
  }

  // the Old House's solarium goes calm while she lies in a sunny slot: the motes drift at half speed (their clock loses half of dt)
  let calm = false;
  let lost = 0;
  return {
    beams,
    setCalm(/** @type {boolean} */ on) { calm = !!on; },
    setGold(/** @type {number} */ g, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, low = false) { gold = g; gx = x; gy = y; gz = z; goldLow = low; },
    // the day's light (houseglow.js dayPart): the shafts and motes take its sun colour and strength
    setTone(/** @type {readonly number[]} */ rgb, /** @type {number} */ k) { beamMat.color.setRGB(rgb[0], rgb[1], rgb[2]); moteMat.color.setRGB(1.0 * (0.4 + 0.6 * rgb[0]), 0.94 * (0.4 + 0.6 * rgb[1]), 0.78 * (0.4 + 0.6 * rgb[2])); tone = k; },
    update(/** @type {number} */ dt, /** @type {number} */ t0, /** @type {{ has: (level: string) => boolean }} */ full, cat = /** @type {{ x: number, y: number, z: number } | null} */ (null), energy = 0) {
      if (cat) { cx = cat.x; cy = cat.y; cz = cat.z; ce = reducedMotion ? 0 : energy; } else ce = 0;
      if (calm && !reducedMotion) lost += dt * 0.5;
      const t = t0 - lost;
      // beauty pass 2: the shafts breathe a little, as a high cloud passes (still under reduced motion)
      beamMat.opacity = SUNBEAM.opacity * tone * (reducedMotion ? 1 : 1 + 0.18 * Math.sin(t * 0.45) * Math.sin(t * 0.17 + 1)) * (mood ? Math.min(2, mood.sun + mood.flash * 2) : 1);
      if (mood) { moteMat.size = 0.075 * mood.motes; amp = AMP * mood.motes; }
      moteMat.size = (mood ? 0.075 * mood.motes : 0.075) * (1 + 0.8 * gold); // beauty pass 6: a sunny morning's motes are bigger and dance wider; a storm's flash lights the shafts
      for (let i = 0; i < layers.length; i++) {
        const L = layers[i];
        const show = full.has(L.level);
        L.mesh.visible = show;
        L.points.visible = show;
        if (show && (!L.placed || !reducedMotion || L.gold !== gold)) place(L, reducedMotion ? 0 : t);
      }
    },
    dispose() {
      for (const L of layers) {
        scene.remove(L.mesh);
        scene.remove(L.points);
        L.mesh.geometry.dispose();
        L.points.geometry.dispose();
      }
      layers.length = 0;
      beamMat.dispose();
      moteMat.dispose();
      dot?.dispose();
    },
  };
}
