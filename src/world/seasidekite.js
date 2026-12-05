// SEA-2 (docs/beauty-backlog.md): a kite over the middle beach. The towels,
// buckets and spade the entry names were already there (seasidedecor.js,
// beachdress.js). The kite, its tail, string and peg are parts of the merged
// seasideSandwork mesh: no new mesh, draw, caster or collider, and no random
// draws. The wind is off the sea (+x), so it flies west of its peg.
//
// The sway is a vertex-shader patch on that mesh's own material, so only what
// stands above SWAY_FROM_Y near the kite moves. Low tier and reduced motion
// have no patch at all: the kite hangs still.
import * as THREE from 'three';

const f = (o) => Object.freeze(o);
export const KITE_PEG = f({ x: 15, z: 14.5 });
export const KITE_AT = f({ x: 12.4, y: 4.7, z: 14.5 });
const PEG_TOP = 0.2;
const SWAY_FROM_Y = 0.8; // the beach's tufts and castles are all lower

const RED = 0xe2433a, GOLD = 0xf7c93b, BLUE = 0x3d7cc9, STRING = 0xf4efe4, WOOD = 0x6c5a44;

// one flat triangle, wound both ways so it shows from either side
function leaf(a, b, c) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b].map(Number), 3));
  g.computeVertexNormals();
  return g;
}

/**
 * The kite's parts, made by the caller's own `part(geometry, colour)`.
 * @param {(g: import('three').BufferGeometry, hex: number) => import('three').BufferGeometry} part
 */
export function kiteParts(part) {
  const C = new THREE.Vector3(KITE_AT.x, KITE_AT.y, KITE_AT.z);
  // it faces back toward its peg and a little north, so it is not edge-on from the boardwalk
  const n = new THREE.Vector3(1, -0.25, 1).normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(n).normalize();
  const up = n.clone().cross(side).normalize();
  const at = (s, u) => C.clone().addScaledVector(side, s).addScaledVector(up, u).toArray();
  const top = at(0, 0.8), foot = at(0, -0.95), left = at(-0.68, 0.15), right = at(0.68, 0.15), mid = at(0, 0.15);
  const out = [
    part(leaf(top, left, mid), RED), part(leaf(top, mid, right), GOLD),
    part(leaf(mid, left, foot), GOLD), part(leaf(mid, foot, right), BLUE),
  ];
  // the tail: a thin ribbon trailing down and west, with a bow at each bend
  let from = new THREE.Vector3(...foot);
  for (let i = 0; i < 4; i++) {
    const to = new THREE.Vector3(from.x - 0.28, from.y - 0.34, from.z + (i % 2 ? -0.14 : 0.14));
    const w = [0, 0.03, 0];
    out.push(part(leaf(from.toArray(), to.toArray(), [from.x + w[0], from.y + w[1], from.z]), STRING));
    const bow = [RED, GOLD, BLUE, RED][i];
    for (const s of [-1, 1]) out.push(part(leaf(to.toArray(), [to.x + s * 0.16, to.y + 0.1, to.z - s * 0.08], [to.x + s * 0.16, to.y - 0.1, to.z - s * 0.08]), bow));
    from = to;
  }
  // the string, from the peg up to where the spars cross
  const peg = new THREE.Vector3(KITE_PEG.x, PEG_TOP, KITE_PEG.z);
  const run = C.clone().sub(peg);
  const string = new THREE.CylinderGeometry(0.009, 0.009, run.length(), 3, 1, true);
  string.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.clone().normalize()));
  string.translate(...peg.clone().addScaledVector(run, 0.5).toArray());
  out.push(part(string, STRING));
  out.push(part(new THREE.BoxGeometry(0.06, PEG_TOP, 0.06).translate(peg.x, PEG_TOP / 2, peg.z), WOOD));
  return out;
}

const SWAY = /* glsl */`
{
  float near = step(abs(position.x - ${(KITE_PEG.x - 2).toFixed(1)}), 3.0) * step(abs(position.z - ${KITE_PEG.z.toFixed(1)}), 1.5);
  float w = near * step(${SWAY_FROM_Y.toFixed(2)}, position.y) * clamp((position.y - ${PEG_TOP.toFixed(2)}) / ${(KITE_AT.y - PEG_TOP).toFixed(2)}, 0.0, 1.0);
  transformed += w * vec3(0.3 * sin(uKiteTime * 0.9), 0.26 * sin(uKiteTime * 1.7 + 1.0), 0.55 * sin(uKiteTime * 0.6 + 2.0));
}
`;

/**
 * Patch the sandwork mesh's material and hang the kite's clock on the sea
 * handle's update (as seasidesheen.js does with the wet sand's wave).
 * @param {import('three').Mesh} mesh the 'seasideSandwork' mesh
 * @param {{ update(dt?: number): void }} sea the createWater handle
 * @param {{ quality?: string | { name?: string }, reducedMotion?: boolean }} opts
 */
export function swayKite(mesh, sea, { quality = 'high', reducedMotion = false } = {}) {
  const low = (typeof quality === 'string' ? quality : quality?.name) === 'low';
  if (low || reducedMotion) return;
  const time = { value: 0 };
  const base = /** @type {import('three').MeshStandardMaterial} */ (mesh.material);
  const copy = base.clone.bind(base);
  /** @param {import('three').MeshStandardMaterial} mat */
  const patch = (mat) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uKiteTime = time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uKiteTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>${SWAY}`);
    };
    mat.customProgramCacheKey = () => 'seaside-kite';
    // dusk and rain put a clone on the mesh, and a plain clone drops the patch
    mat.clone = function clone() {
      const c = copy().copy(this);
      patch(c);
      return c;
    };
  };
  patch(base);
  mesh.userData.kiteTime = time;
  const update = sea.update.bind(sea);
  sea.update = (dt = 0) => {
    update(dt);
    time.value += dt;
  };
}
