// What Hop course, Sniff out, Stalk and Brave it put in the world: the start marks, the trail's prints, the hidden thing, the glint or floating thing she
// is brave enough to reach, and the dark that closes in. A lazy file (the errands chunk). Each returns an Object3D for the scene; none casts a shadow.
import { BoxGeometry, CircleGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, OctahedronGeometry, PlaneGeometry, RingGeometry, ShaderMaterial, SphereGeometry, TorusGeometry } from 'three';
import { litMaterial } from '../render/materials.js';
import { cuesOn } from '../cues.js';
import { pawDecal } from '../cuemarks.js';

const quiet = (/** @type {import('three').Object3D} */ o) => { o.traverse((m) => { m.castShadow = false; m.userData.noCast = true; }); return o; };
const part = (/** @type {import('three').BufferGeometry} */ geo, /** @type {import('three').Material} */ mat, x = 0, y = 0, z = 0) => {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
};
const lit = (/** @type {number} */ colour, extra = {}) => litMaterial(colour, extra);
const onFloor = (/** @type {Mesh} */ m) => { m.rotation.x = -Math.PI / 2; m.userData.contactDecal = true; return m; };
const decal = (/** @type {number} */ colour, /** @type {number} */ opacity) => new MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false });

export const CHALK = 0xf6f1e2;
export const SCENT = 0x18e0e8; // bright turquoise: not the quest's violet, nor the collectibles' pink, nor the sniff's yellow

/** The chalk mark of a Hop course: a ring on the ground with three little arrows going up. */
export function chalkMark() {
  const g = new Group();
  g.add(onFloor(part(new RingGeometry(0.42, 0.52, 24), decal(CHALK, 0.9), 0, 0.045, 0)));
  for (let i = 0; i < 3; i++) {
    const a = onFloor(part(new CircleGeometry(0.1, 3), decal(CHALK, 0.9), 0, 0.046 + i * 0.001, 0.2 - i * 0.18));
    a.rotation.z = Math.PI / 2;
    g.add(a);
  }
  g.name = 'errand:mark:hop';
  return quiet(g);
}

/** A faint scent: a smudge and three pale motes over it. */
export function scentMark() {
  const g = new Group();
  g.add(onFloor(part(new CircleGeometry(0.45, 18), decal(SCENT, 0.6), 0, 0.045, 0)));
  const mote = new SphereGeometry(0.08, 8, 6);
  const mat = lit(SCENT, { emissive: 0x0a6a70 });
  for (const [x, y, z] of [[0.1, 0.28, 0], [-0.14, 0.45, 0.06], [0.04, 0.64, -0.08]]) g.add(part(mote, mat, x, y, z));
  g.name = 'errand:mark:sniff';
  return quiet(g);
}

/** A patch of long grass. */
export function grassMark() {
  const g = new Group();
  const blade = new ConeGeometry(0.045, 0.45, 4);
  const mats = [lit(0x7fae4a), lit(0xa8c25c)];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 0.08 + (i % 5) * 0.08;
    const b = part(blade, mats[i % 2], Math.cos(a) * r, 0.2 + (i % 3) * 0.03, Math.sin(a) * r);
    b.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    g.add(b);
  }
  g.name = 'errand:mark:stalk';
  return quiet(g);
}

/** Brave it's start: a warm orange ring with a paw in it. */
export function pawMark() {
  const g = new Group();
  const mat = decal(0xf08a30, 0.9);
  g.add(onFloor(part(new RingGeometry(0.42, 0.52, 24), mat, 0, 0.045, 0)));
  g.add(onFloor(part(new CircleGeometry(0.13, 10), mat, 0, 0.046, 0.07)));
  for (const [x, z] of [[-0.18, -0.06], [-0.07, -0.18], [0.07, -0.18], [0.18, -0.06]]) g.add(onFloor(part(new CircleGeometry(0.05, 8), mat, x, 0.047, z)));
  g.name = 'errand:mark:brave';
  return quiet(g);
}

/** One print of a scent trail (they share a shape and a colour). */
export function trailPrints() {
  // ?cues=1: the one paw print; make(yaw) turns it the way the trail leads
  if (cuesOn()) {
    const made = /** @type {Mesh[]} */ ([]);
    return { make(yaw = 0) { const m = pawDecal(yaw); m.name = 'errand:print'; made.push(m); return m; }, dispose() { for (const m of made.splice(0)) /** @type {import('three').Material} */ (m.material).dispose(); } };
  }
  const geo = new CircleGeometry(0.16, 10);
  const mat = decal(SCENT, 0.95);
  return {
    make(/** @type {number} */ _yaw = 0) { const m = onFloor(new Mesh(geo, mat)); m.name = 'errand:print'; return quiet(m); },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

/** What a scent trail ends at: a fish head, or a lost toy. */
export function hiddenThing(/** @type {number} */ n) {
  const g = new Group();
  if (n % 2 === 0) {
    const body = part(new SphereGeometry(0.11, 8, 6), lit(0x9ab8d0), 0, 0.08, 0);
    body.scale.set(1.4, 0.7, 0.6);
    const tail = part(new ConeGeometry(0.08, 0.12, 3), lit(0x7a98b0), -0.19, 0.08, 0);
    tail.rotation.z = -Math.PI / 2;
    g.add(body, tail, part(new SphereGeometry(0.018, 5, 4), lit(0x22180f), 0.08, 0.11, 0.06));
  } else {
    g.add(part(new SphereGeometry(0.12, 10, 8), lit(0xe0584f), 0, 0.12, 0));
    const band = part(new TorusGeometry(0.12, 0.016, 5, 16), lit(0xfdf6ec), 0, 0.12, 0);
    band.rotation.x = Math.PI / 2;
    g.add(band);
  }
  g.name = 'errand:hidden';
  return quiet(g);
}

/** A bright glint to reach for. */
export function glint() {
  const g = new Group();
  g.add(part(new OctahedronGeometry(0.14), lit(0xffe27a, { emissive: 0xa07a10 }), 0, 0.35, 0));
  g.name = 'errand:glint';
  return quiet(g);
}

/** A thing floating on the water. */
export function floater() {
  const g = new Group();
  const ring = part(new TorusGeometry(0.16, 0.06, 8, 18), lit(0xe0584f), 0, 0.02, 0);
  ring.rotation.x = Math.PI / 2;
  g.add(ring, part(new BoxGeometry(0.03, 0.26, 0.03), lit(0xfdf6ec), 0, 0.15, 0), part(new BoxGeometry(0.14, 0.09, 0.015), lit(0xf2c14e), 0.07, 0.23, 0));
  g.name = 'errand:floater';
  return quiet(g);
}

// The dark: a soft shade over the edges of the view that closes in, clear round the middle where she is (a ball in the world showed its own hard edge).
// One triangle pair over the whole screen, drawn last; `shade.value` is how dark the edges get (0..1), and she can always see.
export function shroud() {
  const shade = { value: 0 };
  const mat = new ShaderMaterial({
    uniforms: { shade },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform float shade; varying vec2 vAt; void main() { float r = length((vAt - vec2(0.0, -0.15)) * vec2(1.0, 1.15)); gl_FragColor = vec4(0.02, 0.015, 0.04, shade * mix(0.35, 1.0, smoothstep(0.2, 0.95, r))); }',
    transparent: true, depthTest: false, depthWrite: false,
  });
  const m = new Mesh(new PlaneGeometry(2, 2), mat);
  m.renderOrder = 999;
  m.frustumCulled = false;
  m.name = 'errand:dark';
  m.visible = false;
  quiet(m);
  return { mesh: m, shade };
}
