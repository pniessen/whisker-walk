// The story's own small things, drawn plain (primitives and one lit material each; the host frees them when the walk ends): the brass key, a china chip and a button, the key hook on its post, the story raven,
// the speech bubbles with their icons (a clock, a key), the covers and moving hands for the tower's four dials, and the rainbow.
import * as THREE from 'three';

const mat = (/** @type {number} */ color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
const part = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ g) => {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = false;
  m.userData.noCast = true;
  g.add(m);
  return m;
};
const BRASS = 0xd2a93a, INK = 0x2b2f36, DIAL = 0xefece0;
const KEY_Y = 1.12, WING_Y = 0.2; // (offsets inside their own groups)

/** The brass key, lying flat, about 0.3 m long (a child must see it across the pebbles). */
export function brassKey() {
  const g = new THREE.Group();
  g.name = 'clockbend-story:key';
  part(new THREE.TorusGeometry(0.07, 0.022, 6, 12), BRASS, -0.15, 0.04, 0, g).rotation.x = Math.PI / 2;
  part(new THREE.BoxGeometry(0.28, 0.03, 0.03), BRASS, 0.02, 0.04, 0, g);
  part(new THREE.BoxGeometry(0.03, 0.03, 0.08), BRASS, 0.12, 0.04, 0.04, g);
  part(new THREE.BoxGeometry(0.03, 0.03, 0.06), BRASS, 0.17, 0.04, 0.03, g);
  g.scale.setScalar(1.8);
  return g;
}
/** A blue and white china chip: a small flat curved piece. */
export function chinaChip() {
  const g = new THREE.Group();
  g.name = 'clockbend-story:chip';
  part(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 7), 0xf3f4f6, 0, 0.02, 0, g);
  part(new THREE.CylinderGeometry(0.06, 0.06, 0.024, 7), 0x4a74b8, 0, 0.022, 0, g);
  g.scale.setScalar(1.6);
  return g;
}
/** A round button with four holes (dark dots). */
export function button() {
  const g = new THREE.Group();
  g.name = 'clockbend-story:button';
  part(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 12), 0xb8362a, 0, 0.02, 0, g);
  for (const [x, z] of [[-0.02, -0.02], [0.02, -0.02], [-0.02, 0.02], [0.02, 0.02]]) part(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 5), INK, x, 0.022, z, g);
  g.scale.setScalar(1.6);
  return g;
}
/** The key hook: an iron post with a hook at the top, a small brass plate. `hang()` shows the key on it. */
export function keyHook() {
  const g = new THREE.Group();
  g.name = 'clockbend-story:hook';
  part(new THREE.CylinderGeometry(0.07, 0.09, 1.3, 8), INK, 0, 0.65, 0, g);
  part(new THREE.SphereGeometry(0.13, 8, 6), INK, 0, 1.32, 0, g);
  part(new THREE.BoxGeometry(0.28, 0.2, 0.04), BRASS, 0, 1.0, 0.09, g);
  part(new THREE.TorusGeometry(0.06, 0.016, 6, 10, Math.PI * 1.4), INK, 0, 1.12, 0.13, g).rotation.z = Math.PI;
  const key = brassKey();
  key.scale.setScalar(0.9);
  key.rotation.z = Math.PI / 2;
  key.position.set(0, KEY_Y, 0.16);
  key.visible = false;
  g.add(key);
  return { group: g, hang() { key.visible = true; } };
}

/** The oldest raven, for its flight: a body, a head with a beak and two wings that `flap(k)` swings (k in radians). */
export function storyRaven() {
  const g = new THREE.Group();
  g.name = 'clockbend-story:raven';
  const body = part(new THREE.SphereGeometry(0.1, 8, 6), 0x1b1d24, 0, 0.16, 0, g);
  body.scale.set(0.9, 0.9, 1.5);
  part(new THREE.ConeGeometry(0.06, 0.2, 5), 0x14161c, 0, 0.14, -0.2, g).rotation.x = -Math.PI / 2;
  part(new THREE.SphereGeometry(0.06, 8, 6), 0x1b1d24, 0, 0.27, 0.12, g);
  part(new THREE.ConeGeometry(0.025, 0.1, 5), 0x0e0f13, 0, 0.26, 0.21, g).rotation.x = Math.PI / 2;
  /** @type {THREE.Object3D[]} */ const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(s * 0.08, WING_Y, 0);
    const blade = part(new THREE.BoxGeometry(0.3, 0.015, 0.16), 0x14161c, s * 0.15, 0, 0, w);
    blade.userData.noCast = true;
    g.add(w);
    wings.push(w);
  }
  g.scale.setScalar(1.5);
  return { group: g, flap(/** @type {number} */ k) { wings[0].rotation.z = k; wings[1].rotation.z = -k; } };
}

/** A speech bubble with a picture in it: 'clock' or 'key'. Faces whoever `faceTowards` is given. */
export function bubble(/** @type {'clock' | 'key'} */ icon) {
  const g = new THREE.Group();
  g.name = `clockbend-story:bubble-${icon}`;
  const disc = part(new THREE.SphereGeometry(0.32, 12, 8), 0xffffff, 0, 0, 0, g);
  disc.scale.set(1, 1, 0.25);
  const pic = new THREE.Group();
  pic.position.z = 0.1;
  g.add(pic);
  if (icon === 'clock') {
    part(new THREE.TorusGeometry(0.17, 0.025, 6, 16), INK, 0, 0, 0, pic);
    part(new THREE.BoxGeometry(0.025, 0.14, 0.02), INK, 0, 0.06, 0.01, pic);
    part(new THREE.BoxGeometry(0.1, 0.025, 0.02), INK, 0.04, 0, 0.01, pic);
  } else {
    part(new THREE.TorusGeometry(0.06, 0.02, 6, 12), BRASS, -0.1, 0, 0, pic);
    part(new THREE.BoxGeometry(0.2, 0.03, 0.02), BRASS, 0.04, 0, 0, pic);
    part(new THREE.BoxGeometry(0.03, 0.07, 0.02), BRASS, 0.1, -0.04, 0, pic);
  }
  g.scale.setScalar(1.5);
  return g;
}

/** Covers and hands for the tower's four dials, drawn a hand's breadth in front of the stage's own (which stand still at three). `set(minute, hour)` turns them. */
export function towerHands(/** @type {{ x: number, z: number }} */ at, /** @type {number} */ faceY, /** @type {number} */ side) {
  const root = new THREE.Group();
  root.name = 'clockbend-story:hands';
  const off = side / 2 + 0.32;
  /** @type {{ minute: THREE.Object3D, hour: THREE.Object3D }[]} */ const faces = [];
  for (let k = 0; k < 4; k++) {
    const yaw = (k * Math.PI) / 2, f = new THREE.Group();
    f.position.set(at.x + Math.sin(yaw) * (off + 0.06), faceY, at.z + Math.cos(yaw) * (off + 0.06));
    f.rotation.y = yaw;
    part(new THREE.CircleGeometry(1.22, 18), DIAL, 0, 0, 0, f);
    const hour = new THREE.Group(), minute = new THREE.Group();
    hour.position.z = 0.012; minute.position.z = 0.024;
    part(new THREE.BoxGeometry(0.12, 0.62, 0.02), INK, 0, 0.31, 0, hour);
    part(new THREE.BoxGeometry(0.08, 1.0, 0.02), INK, 0, 0.5, 0, minute);
    part(new THREE.CircleGeometry(0.1, 10), INK, 0, 0, 0.034, f);
    f.add(hour, minute);
    root.add(f);
    faces.push({ minute, hour });
  }
  return { group: root, set(/** @type {number} */ minute, /** @type {number} */ hour) { for (const f of faces) { f.minute.rotation.z = -minute; f.hour.rotation.z = -hour; } } };
}

/** A rainbow: seven thin bands, an arch standing in the x-y plane (facing +z), centred at `at` on the ground. `show(k)` fades it in (0..1). */
export function rainbow(/** @type {{ x: number, z: number }} */ at, /** @type {number} */ radius) {
  const g = new THREE.Group();
  g.name = 'clockbend-story:rainbow';
  /** @type {THREE.MeshBasicMaterial[]} */ const mats = [];
  [0xe85a5a, 0xf29a4a, 0xf2d24e, 0x7cc46a, 0x5aa8e0, 0x6a6ad0, 0xa56ac8].forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radius - i * 0.34, 0.17, 4, 36, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    m.userData.noCast = true;
    m.castShadow = false;
    mats.push(m.material);
    g.add(m);
  });
  g.position.x = at.x;
  g.position.z = at.z;
  return { group: g, show(/** @type {number} */ k) { for (const m of mats) m.opacity = 0.5 * k; g.visible = k > 0; } };
}
