// The Market's cloth, chalk and wire: the things that must NOT be camera-facing sprites. A roller shutter and a rain canopy hang from
// their awning and the chalk picture lies on the cobbles, so each is real geometry (one mesh for a set, two triangles apiece) that
// follows a slot of its pooled Points (the Points' shader leaves those cells out: uSkip). The festive lights' wire is a line.
import * as THREE from 'three';

/** @typedef {{ j: number, yaw?: number, top?: number }} Slot  `j` the sprite slot; `yaw` the stall's front; `top` the shutter's roller */
/** @typedef {{ position: ArrayLike<number>, size: ArrayLike<number>, cell: ArrayLike<number>, alpha: ArrayLike<number> }} Slots */
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];

// kind 'shutter': from `top` down to the slot's bottom edge; 'canopy': a flap from the slot's top, `drop` m long as it is pulled;
// 'ground': flat on the cobbles at height `y`.
/** @param {THREE.Object3D} parent @param {THREE.Texture | null} tex @param {Slot[]} slots @param {'shutter' | 'canopy' | 'ground'} kind @param {{ cols: number, rows: number, drop?: number, y?: number }} o */
export function createFlats(parent, tex, slots, kind, o) {
  const n = slots.length;
  const pos = new Float32Array(n * 12); const uv = new Float32Array(n * 8); const col = new Float32Array(n * 16).fill(1);
  const index = [];
  for (let i = 0; i < n; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setIndex(index);
  const mat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = `marketFlats:${kind}`;
  mesh.frustumCulled = false;
  mesh.renderOrder = -1; // before the sprites: a bulb or a lantern in front of the cloth stays in front
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  parent.add(mesh);
  const vSpan = kind === 'canopy' ? 5.6 / 32 : 1; // the canopy's picture is the top strip of its cell
  return {
    mesh,
    /** @param {Slots} s @param {THREE.Vector3 | null | undefined} tone */
    update(s, tone) {
      if (tone) mat.color.setRGB(tone.x, tone.y, tone.z);
      for (let i = 0; i < n; i++) {
        const { j, yaw = 0, top = 0 } = slots[i];
        const a = s.alpha[j];
        const w = a > 0.004 ? s.size[j] : 0;
        const x = s.position[j * 3]; const cy = s.position[j * 3 + 1]; const z = s.position[j * 3 + 2];
        const rx = Math.cos(yaw) * w * 0.5; const rz = -Math.sin(yaw) * w * 0.5;
        const c = s.cell[j];
        for (let k = 0; k < 4; k++) {
          const [u, v] = CORNERS[k]; // u across, v down
          const at = (i * 4 + k) * 3;
          const side = u * 2 - 1;
          if (kind === 'ground') {
            pos[at] = x + side * w * 0.5; pos[at + 1] = o.y ?? 0.02; pos[at + 2] = z + (v - 0.5) * w * 0.78;
          } else {
            const high = kind === 'shutter' ? top : cy + w * 0.5;
            const low = kind === 'shutter' ? Math.min(top, cy - w * 0.5) : high - (o.drop ?? 0.5) * a;
            pos[at] = x + side * rx; pos[at + 1] = w ? (v ? low : high) : -50; pos[at + 2] = z + side * rz;
          }
          uv[(i * 4 + k) * 2] = ((c % o.cols) + 0.01 + u * 0.98) / o.cols;
          uv[(i * 4 + k) * 2 + 1] = 1 - (Math.floor(c / o.cols) + 0.005 + v * (vSpan - 0.01)) / o.rows;
          col[(i * 4 + k) * 4 + 3] = kind === 'canopy' ? Math.min(1, a * 4) : a;
        }
      }
      geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = geo.attributes.color.needsUpdate = true;
    },
    dispose() { parent.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}

/** The wire the festive lights hang on: one LineSegments through each run of points. @param {THREE.Object3D} parent @param {number[][][]} runs */
export function createWire(parent, runs) {
  const at = [];
  for (const run of runs) for (let i = 1; i < run.length; i++) at.push(...run[i - 1], ...run[i]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  const mat = new THREE.LineBasicMaterial({ color: 0x2c261f });
  const line = new THREE.LineSegments(geo, mat);
  line.name = 'marketWire';
  Object.assign(line.userData, { noCast: true, noContactShadow: true, noMerge: true });
  parent.add(line);
  return { line, dispose() { parent.remove(line); geo.dispose(); mat.dispose(); } };
}
