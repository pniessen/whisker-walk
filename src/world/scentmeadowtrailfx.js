// Scent Meadow, how a smell is shown to a child who cannot smell (design section 4): paw prints along each trail (the cue language's own mark, ONE colour for all three; plain discs with ?cues=0) and
// motes, small white discs holding a shape (a leaf curl, three seeds, a little loaf) that rise from the trail and drift. Only what is within the nose's reach shows (revealRange: 7 m, 14 for a keen
// nose). One InstancedMesh per trail for the prints (a print out of reach is scaled to nothing), one Points per trail for the motes. Reduced motion: the motes stand still and the ripple is a steady
// brightening. No random number, no clock: time is summed dt, every number a hash of an index. Lazy: stage b only.
import * as THREE from 'three';
import { CUE, cuesOn } from '../cues.js';
import { pawDecal } from '../cuemarks.js';
import { hash01 } from './hashmath.js';
import * as T from './scentmeadowtrailplan.js';

const SHAPES = /** @type {const} */ ({ leaf: 0x3d5a24, seeds: 0x5a3a08, loaf: 0x8a4f22 });
/** A white soft disc holding a dark shape: a leaf with a curl, three seeds, a little loaf with its slits. */
function moteTexture(/** @type {'leaf' | 'seeds' | 'loaf'} */ kind) {
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const hex = '#' + SHAPES[kind].toString(16).padStart(6, '0');
  const grad = g.createRadialGradient(48, 48, 28, 48, 48, 47); grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(1, 'rgba(255,255,255,0.0)');
  g.fillStyle = grad; g.beginPath(); g.arc(48, 48, 47, 0, 7); g.fill();
  g.fillStyle = hex; g.strokeStyle = hex; g.lineCap = 'round';
  if (kind === 'leaf') { // a leaf, its tip curled over
    g.beginPath(); g.moveTo(26, 62); g.quadraticCurveTo(30, 28, 66, 30); g.quadraticCurveTo(68, 62, 26, 62); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 58); g.lineTo(58, 36); g.stroke();
    g.strokeStyle = hex; g.lineWidth = 5; g.beginPath(); g.arc(66, 30, 9, 0.4, 4.6); g.stroke();
  } else if (kind === 'seeds') { // three plump seeds
    for (const [x, y, a] of [[34, 56, -0.6], [56, 62, 0.3], [50, 34, 0.9]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 8, 14, 0, 0, 7); g.fill(); g.restore(); }
  } else { // a loaf with three slits
    g.beginPath(); g.moveTo(22, 62); g.quadraticCurveTo(20, 30, 48, 30); g.quadraticCurveTo(76, 30, 74, 62); g.closePath(); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3.5; for (const x of [36, 48, 60]) { g.beginPath(); g.moveTo(x - 3, 44); g.lineTo(x + 3, 34); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
/** @type {THREE.Object3D} */ let dummy = /** @type {never} */ (null); // (made on first use, inside the life's withLocalUuids: an Object3D at load would draw the walk's random stream)

/** @param {{ scene: THREE.Object3D, reducedMotion?: boolean, lite?: boolean }} o */
export function createTrailFx({ scene, reducedMotion = false, lite = false }) {
  const cues = cuesOn(), root = new THREE.Group(); root.name = 'scentmeadow:trailfx';
  dummy ??= new THREE.Object3D();
  const paw = cues ? pawDecal() : null, map = /** @type {THREE.Texture | null} */ (paw ? /** @type {THREE.MeshBasicMaterial} */ (paw.material).map : null);
  if (paw) /** @type {THREE.Material} */ (paw.material).dispose(); // (the shape stays: it is the shared paw texture)
  const geo = cues ? new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) : new THREE.CircleGeometry(0.16, 10).rotateX(-Math.PI / 2);
  const pmat = new THREE.MeshBasicMaterial({ color: CUE.trail, map: map ?? null, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const SIZE = cues ? 0.62 : 1.2;
  const motesPer = lite ? 0.35 : 0.55; // motes per metre of trail

  const rows = T.TRAILS.map((tr, k) => {
    const prints = T.printsOf(tr), mesh = new THREE.InstancedMesh(geo, pmat, prints.length);
    mesh.name = 'scentmeadow:prints-' + tr.id; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false; mesh.renderOrder = 2;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    root.add(mesh);
    const n = Math.max(6, Math.round(T.trailLength(tr) * motesPer)), tex = moteTexture(tr.mote);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const mm = new THREE.PointsMaterial({ size: 0.62, map: tex, vertexColors: true, transparent: true, depthWrite: false, fog: false, sizeAttenuation: true });
    const points = new THREE.Points(pg, mm); points.name = 'scentmeadow:motes-' + tr.id; points.frustumCulled = false; points.renderOrder = 3;
    Object.assign(points.userData, { noMerge: true, noCast: true, noContactShadow: true });
    root.add(points);
    const len = T.trailLength(tr);
    const seeds = Array.from({ length: n }, (_, i) => { // where each mote rises from: along the line, a little to one side, each at its own phase
      const s = ((i + 0.5) / n) * len, p = T.pointAt(tr, s), side = (hash01(i, k, 31) - 0.5) * 0.9;
      return { x: p.x + Math.cos(p.yaw) * side, z: p.z - Math.sin(p.yaw) * side, ph: hash01(i, k, 32), sp: 0.22 + hash01(i, k, 33) * 0.12, dx: (hash01(i, k, 34) - 0.5) * 0.5, dz: (hash01(i, k, 35) - 0.5) * 0.5 };
    });
    return { tr, prints, mesh, n, pos, col, pg, mm, tex, points, seeds, fade: 1, bright: 0, wave: -1, waveFrom: 0 };
  });
  scene.add(root);

  let clock = 0, dim = -1; // dim: the index of the trail she is on (the others' motes and prints are smaller and fainter while she follows), or -1
  const api = {
    root, rows,
    /** One frame: her place, how far her nose reaches, which trails are found (a found trail's prints and motes fade out). */
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number }} */ cat, /** @type {number} */ reach, /** @type {Record<string, boolean>} */ found, /** @type {number} */ on) {
      clock += dt > 0 ? Math.min(dt, 0.1) : 0; dim = on;
      for (let k = 0; k < rows.length; k++) {
        const r = rows[k], done = !!found[r.tr.id];
        r.fade = done ? Math.max(0, r.fade - dt / 3.5) : Math.min(1, r.fade + dt / 1.5);
        r.bright = Math.max(0, r.bright - dt / 2.2);
        const others = dim >= 0 && dim !== k, big = (others ? 0.72 : 1) * (1 + 0.3 * r.bright) * SIZE;
        for (let i = 0; i < r.prints.length; i++) {
          const p = r.prints[i], d = Math.hypot(p.x - cat.x, p.z - cat.z);
          let s = r.fade * (1 - sst((d - (reach - 1.6)) / 1.6)) * big; // inside the nose's reach, fading out over its last 1.6 m
          if (r.wave >= 0 && !reducedMotion) { const u = clock - r.wave - Math.max(0, i - r.waveFrom) * 0.085; if (u > 0 && u < 0.55 && i >= r.waveFrom) s *= 1 + 0.9 * Math.sin((u / 0.55) * Math.PI); }
          dummy.position.set(p.x, 0.07, p.z); dummy.rotation.set(0, p.yaw + Math.PI, 0); dummy.scale.setScalar(Math.max(0.0001, s)); dummy.updateMatrix();
          r.mesh.setMatrixAt(i, dummy.matrix);
        }
        r.mesh.instanceMatrix.needsUpdate = true; r.mesh.visible = r.fade > 0.01;
        let any = false;
        for (let i = 0; i < r.n; i++) {
          const m = r.seeds[i], u = reducedMotion ? m.ph : (m.ph + clock * m.sp) % 1, near = 1 - sst((Math.hypot(m.x - cat.x, m.z - cat.z) - (reach - 2)) / 2);
          const env = reducedMotion ? 0.85 : Math.sin(Math.PI * u), a = r.fade * near * (others ? 0.4 : 1) * Math.min(1, env * 1.6) * Math.min(1, 0.9 + r.bright);
          r.pos[i * 3] = m.x + m.dx * u; r.pos[i * 3 + 1] = 0.22 + u * 0.8; r.pos[i * 3 + 2] = m.z + m.dz * u;
          r.col[i * 4] = r.col[i * 4 + 1] = r.col[i * 4 + 2] = 1; r.col[i * 4 + 3] = a;
          if (a > 0.01) any = true;
        }
        r.points.visible = any;
        if (any) { r.pg.attributes.position.needsUpdate = true; r.pg.attributes.color.needsUpdate = true; }
      }
    },
    /** A ripple of prints runs on ahead from print `from` of trail `k`, and its motes brighten for a moment. */
    ripple(/** @type {number} */ k, /** @type {number} */ from) { const r = rows[k]; r.wave = clock; r.waveFrom = from; r.bright = 1; },
    dispose() {
      scene.remove(root);
      for (const r of rows) { r.mesh.dispose(); r.pg.dispose(); r.mm.dispose(); r.tex.dispose(); }
      geo.dispose(); pmat.dispose();
    },
  };
  return api;
}
