// Skyreach's parachute, drawn (off with ?skychute=0; a lazy file, skychutestage.js only): one cat's canopy with its gores, cords, harness and pack, and the
// soft shadow under her that grows as she comes down. Only drawing: where she is and how open it is come from skychute.js through skychutecat.js.
//   * The dome is twelve gores in the chute's colours (the rainbow round, bumble-bee bands, a paw print on top), each triangle one colour so the seams are crisp.
//   * It POPS from a bundle with a small overshoot, ripples in the wind (still under reduced motion), narrows when folded for a swoop, and leans into a turn.
//   * At the landing it settles over her like a soft tent, then slides off behind her as she wriggles out. Nothing casts a shadow but the drawn one.
import * as THREE from 'three';
import { smoother } from './skychute.js';
import { islandAt, SEA_Y } from './skyreachplan.js';

export const CANOPY = Object.freeze({ r: 1.7, flat: 0.75, cap: 0.42, gores: 12, rimUp: 2.3, harness: 0.7, packY: 0.72 });
const RIM_Y = CANOPY.r * Math.cos(CANOPY.cap * Math.PI) * CANOPY.flat; // the dome's own rim height before it is lifted
const RIM_R = CANOPY.r * Math.sin(CANOPY.cap * Math.PI);
const LIFT = CANOPY.rimUp - RIM_Y; // the dome sits this far over the harness

/** The overshooting ease of a pop. @param {number} u */
export const popEase = (u) => { const x = Math.min(1, Math.max(0, u)); const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

/** One triangle's colour on the dome, from its middle. @param {string} id @param {readonly number[]} colours @param {number} x @param {number} y @param {number} z */
export function goreColour(id, colours, x, y, z) {
  const phi = (Math.atan2(z, x) + Math.PI * 2) % (Math.PI * 2);
  const gore = Math.floor(phi / ((Math.PI * 2) / CANOPY.gores)) % CANOPY.gores;
  if (id === 'rainbow') return colours[gore % colours.length];
  if (id === 'bee') { const theta = Math.acos(Math.min(1, Math.max(-1, y / (CANOPY.r * CANOPY.flat)))); return Math.floor(theta / ((CANOPY.cap * Math.PI) / 5)) % 2 === 0 ? colours[0] : colours[1]; }
  // the paw print, seen from below and above: a big pad and four toe beans on the crown, on gores of two soft shades
  const u = x / RIM_R, v = z / RIM_R;
  const inPrint = Math.hypot(u / 1.15, v - 0.14) < 0.3 || [[-0.36, -0.22], [-0.13, -0.4], [0.13, -0.4], [0.36, -0.22]].some(([a, b]) => Math.hypot(u - a, v - b) < 0.12);
  if (inPrint) return colours[1];
  return gore % 2 === 0 ? colours[0] : new THREE.Color(colours[0]).lerp(new THREE.Color(0xffffff), 0.25).getHex();
}

/** The dome's geometry: non-indexed, coloured per triangle, the rim scalloped between the cords. @param {string} id @param {readonly number[]} colours */
export function domeGeometry(id, colours) {
  const g = new THREE.SphereGeometry(CANOPY.r, CANOPY.gores * 2, 8, 0, Math.PI * 2, 0, CANOPY.cap * Math.PI).toNonIndexed();
  g.scale(1, CANOPY.flat, 1);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) { // the rim lifts a little between two cords
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y < RIM_Y + 0.02) pos.setY(i, y + 0.14 * Math.abs(Math.sin((Math.atan2(z, x) * CANOPY.gores) / 2)));
  }
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let t = 0; t < pos.count; t += 3) {
    const mx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3, my = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3, mz = (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
    c.set(goreColour(id, colours, mx, my, mz));
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (t + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.translate(0, LIFT, 0);
  g.computeVertexNormals();
  return g;
}

/** Where the cords meet the rim (one per seam), in the pivot's space. */
export const cordEnds = () => Array.from({ length: CANOPY.gores }, (_, k) => { const a = (k / CANOPY.gores) * Math.PI * 2; return [Math.cos(a) * RIM_R, CANOPY.rimUp, Math.sin(a) * RIM_R]; });

/** How the canopy is drawn for one cat's state: the dome's scale, how far it has sunk, whether the cords and the pack show. Pure, for the tests.
 * @param {{ phase: string, s: number, t: number, open: number }} st @param {{ popSec: number, landSec: number, wriggleSec: number }} C */
export function canopyShape(st, C) {
  const none = { show: false, sxz: 0, sy: 0, sink: 0, slide: 0, cords: false, pack: true };
  if (st.phase === 'run' || st.phase === 'leap') return none;
  if (st.phase === 'drift') {
    if (st.s < C.popSec) { const k = popEase(st.s / C.popSec); return { show: true, sxz: 0.12 + 0.88 * k, sy: 0.25 + 0.75 * k, sink: 0, slide: 0, cords: true, pack: true }; }
    const f = st.open < 0.99 ? 1 : 0; // folded for a swoop: narrow and tall
    return { show: true, sxz: 1 - 0.45 * f, sy: 1 + 0.3 * f, sink: 0, slide: 0, cords: true, pack: true };
  }
  const down = CANOPY.harness + LIFT + RIM_Y - 0.04; // from the drift's height to the rim on the grass
  if (st.phase === 'land') { const u = smoother(st.t / C.landSec); return { show: true, sxz: 1 - 0.05 * u, sy: 1 - 0.1 * u, sink: down * u, slide: 0, cords: u < 0.6, pack: true }; }
  if (st.phase === 'wriggle') {
    const u = Math.min(1, st.t / C.wriggleSec), gone = smoother((u - 0.75) / 0.25);
    return { show: gone < 1, sxz: (0.95 + 0.1 * u) * (1 - gone), sy: (0.9 - 0.6 * smoother(u / 0.5)) * (1 - gone), sink: down, slide: 1.5 * smoother(u / 0.8), cords: false, pack: false };
  }
  return { ...none, pack: false };
}

/** One cat's canopy. @param {THREE.Object3D} scene @param {{ id: string, colours: readonly number[] }} chute @param {boolean} still no ripple */
export function createCanopy(scene, chute, still) {
  const root = new THREE.Group();
  root.name = `skychute:canopy-${chute.id}`;
  const pivot = new THREE.Group();
  pivot.position.y = CANOPY.harness;
  root.add(pivot);
  const geo = domeGeometry(chute.id, chute.colours);
  const base = Float32Array.from(geo.getAttribute('position').array);
  const domeMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const dome = new THREE.Mesh(geo, domeMat);
  dome.name = 'skychute:dome';
  pivot.add(dome);
  const ends = cordEnds();
  const cordGeo = new THREE.BufferGeometry();
  cordGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ends.length * 6), 3));
  const cordMat = new THREE.LineBasicMaterial({ color: 0x8a7f78, transparent: true, opacity: 0.85 });
  const cords = new THREE.LineSegments(cordGeo, cordMat);
  cords.name = 'skychute:cords';
  cords.frustumCulled = false;
  pivot.add(cords);
  // the pack and the harness, on her back (her front is -z)
  const kit = new THREE.Group();
  const packMat = new THREE.MeshLambertMaterial({ color: chute.colours[0] });
  const bandMat = new THREE.MeshLambertMaterial({ color: chute.colours[1] ?? 0xffffff });
  const strapMat = new THREE.MeshLambertMaterial({ color: 0x5b6b8c });
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.36), packMat);
  pack.position.set(0, CANOPY.packY, 0.08);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.12), bandMat);
  band.position.set(0, CANOPY.packY + 0.06, 0.08);
  const chest = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 4, 16), strapMat);
  chest.position.set(0, 0.45, -0.18);
  chest.scale.set(1, 0.95, 1);
  kit.add(pack, band, chest);
  root.add(kit);
  for (const m of [dome, cords, pack, band, chest]) m.userData.noCast = true;
  root.visible = false;
  scene.add(root);
  let fold = 1; // the drawn width, eased toward the shape's, so a fold and a reopen are a squeeze and a bloom, not a jump

  /** Ripple the cloth: a wave round the rim, stronger at the edge, bigger just after the pop. @param {number} t @param {number} amp */
  function ripple(t, amp) {
    const p = geo.getAttribute('position');
    const a = /** @type {Float32Array} */ (p.array);
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i], y = base[i + 1] - LIFT, z = base[i + 2];
      const w = 1 - Math.max(0, y) / (CANOPY.r * CANOPY.flat); // 0 at the crown, 1 at the rim
      const d = amp * w * w * Math.sin(Math.atan2(z, x) * 6 + t * 6.5 + w * 3);
      const l = Math.hypot(x, z) || 1;
      a[i] = x + (x / l) * d; a[i + 1] = base[i + 1] + d * 0.4; a[i + 2] = z + (z / l) * d;
    }
    p.needsUpdate = true;
  }

  return {
    root,
    chute,
    /** Draw it for one frame. @param {{ x: number, y: number, z: number, yaw: number, size: number, shape: ReturnType<typeof canopyShape>, lean: number, pitch: number, t: number, dt: number, worn: boolean, popAge: number }} f */
    draw(f) {
      root.visible = f.worn || f.shape.show;
      if (!root.visible) return;
      root.position.set(f.x, f.y, f.z);
      root.rotation.y = f.yaw;
      kit.visible = f.shape.pack;
      kit.scale.setScalar(f.size);
      dome.visible = f.shape.show;
      cords.visible = f.shape.cords;
      if (!f.shape.show) return;
      fold += (f.shape.sxz - fold) * Math.min(1, still ? 1 : f.dt * 7);
      const sy = f.shape.sy + (1 - fold) * 0.5 * (f.shape.sy > 0.9 ? 1 : 0);
      dome.scale.set(fold, sy, fold);
      dome.position.y = -f.shape.sink;
      pivot.rotation.set(f.shape.sink > 0 ? 0 : f.pitch, 0, f.shape.sink > 0 ? 0 : f.lean);
      pivot.position.set(0, CANOPY.harness, f.shape.slide);
      if (!still) ripple(f.t, f.shape.sink > 0 ? 0.03 : 0.05 + 0.18 * Math.max(0, 1 - f.popAge / 0.8));
      const cp = /** @type {Float32Array} */ (cordGeo.getAttribute('position').array);
      ends.forEach(([x, y, z], k) => { cp.set([0, 0.02, 0.06, x * fold, (y - LIFT - RIM_Y) * 1 + (LIFT + RIM_Y) * sy - f.shape.sink, z * fold], k * 6); });
      cordGeo.getAttribute('position').needsUpdate = true;
    },
    dispose() {
      scene.remove(root);
      geo.dispose(); cordGeo.dispose(); domeMat.dispose(); cordMat.dispose(); packMat.dispose(); bandMat.dispose(); strapMat.dispose();
      for (const m of [pack, band, chest]) m.geometry.dispose();
    },
  };
}

/** The shadow under one cat: small and faint high up, wider and darker as she comes down. On the island grass, or on the cloud sea over the gap. @param {THREE.Object3D} scene */
export function createShadow(scene) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x3a4660, transparent: true, opacity: 0, depthWrite: false });
  const inner = new THREE.MeshBasicMaterial({ color: 0x3a4660, transparent: true, opacity: 0, depthWrite: false });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), mat);
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2), inner);
  core.position.y = 0.005;
  disc.add(core);
  disc.name = 'skychute:shadow';
  disc.renderOrder = 1;
  disc.visible = false;
  disc.userData.noCast = true;
  scene.add(disc);
  return {
    disc,
    /** @param {number} x @param {number} z @param {number} h her height over the islands' grass @param {boolean} on */
    draw(x, z, h, on) {
      const ground = islandAt(x, z) ? 0.04 : SEA_Y + 0.7;
      const up = Math.max(0, h - ground);
      disc.visible = on && up > 0.3;
      if (!disc.visible) return;
      const k = 1 - Math.min(1, up / 46); // 1 near the grass
      disc.position.set(x, ground, z);
      disc.scale.setScalar(0.7 + 1.3 * k);
      mat.opacity = 0.08 + 0.17 * k;
      inner.opacity = 0.06 + 0.14 * k;
    },
    dispose() { scene.remove(disc); disc.geometry.dispose(); core.geometry.dispose(); mat.dispose(); inner.dispose(); },
  };
}
