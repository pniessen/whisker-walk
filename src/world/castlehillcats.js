// =============================================================================
// CASTLE HILL: THE CATS (castlehill-fix, 2026-12-23). Merlon and the two strays are the game's own cats (buildCat, the simple rig the strays
// elsewhere wear), not lumps: a marmalade tabby with a white bib and paws and green eyes, a black-and-white cat, and Merlon, an old grey with a
// white bib and one folded ear. One animator for all three (animateCat: breathing, the lids' blink, the tail's sway, the ears), plus what is theirs:
// the head turns to her as she comes near, and her hello is answered (the chin lifts, the head tips, the tail stands up). Where each one is comes from
// castlehilllifepose.js, as before; castlehilllife.js owns the names, the mews and the state. Nothing here is solid, casts or merges.
// =============================================================================

import { buildCat, catStyle } from '../cat/model.js';
import { animateCat } from '../cat/animator.js';
import { withLocalUuids } from './localuuids.js';

/** The three coats (model.js STYLE rows, built on the tabby's or the black cat's). */
export const CAT_COATS = Object.freeze({
  ginger: Object.freeze({ ...catStyle('tabby'), base: 0xd9863a, belly: 0xf6efe2, accent: 0xa4541e, stripes: true, headStripes: 'M', socks: true, bib: true, chin: true, eyeColor: 0x63a83c }),
  bw: Object.freeze({ ...catStyle('black'), base: 0x1e1e22, belly: 0xf4f2ec, accent: 0xf4f2ec, cow: true, socks: true, bib: true, chin: true, eyeColor: 0xd8b830 }),
  merlon: Object.freeze({ ...catStyle('tabby'), base: 0x8a8f96, belly: 0xf0ede6, accent: 0x6e737c, stripes: false, headStripes: false, bib: true, chin: true, scale: 1.1, fluffy: true, eyeColor: 0xc9b24a }),
});
/** How the cats move: the head's turn to her (rad, at most), the hello's length (s), how far away a cat stops being drawn (m). */
export const CAT_MOTION = Object.freeze({ turn: 0.75, hello: 1.6, far: 45 });

/** Bend the top of one ear forward and down (Merlon's folded ear): the geometry, because the animator owns the ear's rotation. */
function foldEar(/** @type {import('three').Mesh} */ ear) {
  const g = ear.geometry.clone(), p = g.attributes.position;
  g.computeBoundingBox();
  const box = /** @type {import('three').Box3} */ (g.boundingBox), hinge = box.min.y + (box.max.y - box.min.y) * 0.45, a = 1.25, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) - hinge, z = p.getZ(i);
    if (y > 0) p.setXYZ(i, p.getX(i), hinge + y * c - z * s, y * s + z * c);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  ear.geometry.dispose();
  ear.geometry = g;
}

/** Build the three cats under `parent` (Merlon first, then the strays in S.STRAYS order), named as the life names them. */
export function createCastleCats(/** @type {import('three').Object3D} */ parent, /** @type {{ merlon: string, strays: string[] }} */ names, still = false) {
  const cats = withLocalUuids('castlehill-cats', () => [['merlon', names.merlon], ...names.strays.map((n) => [n.endsWith(':bw') ? 'bw' : 'ginger', n])].map(([coat, name]) => {
    const c = buildCat(coat === 'bw' ? 'black' : 'tabby', undefined, { simple: true, style: CAT_COATS[/** @type {keyof typeof CAT_COATS} */ (coat)] });
    c.name = name;
    c.traverse((o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); });
    if (coat === 'merlon') foldEar(/** @type {import('three').Mesh} */ (c.userData.parts.earR));
    parent.add(c);
    return c;
  }));
  const hello = cats.map(() => -100);
  /**
   * One frame of one cat. `pose` is its castlehilllifepose output (x, y, z, yaw; asleep, walking, near, greet, look), `catAt` where she is, `T` the life's clock.
   * @param {number} i @param {Record<string, unknown>} pose @param {{ x: number, z: number } | undefined} catAt @param {number} T
   */
  function pose(i, pose, catAt, T) {
    const c = cats[i], num = (/** @type {string} */ k) => Number(pose[k] ?? 0);
    c.position.set(num('x'), num('y'), num('z')); c.rotation.y = num('yaw');
    c.visible = !catAt || Math.hypot(catAt.x - c.position.x, catAt.z - c.position.z) < CAT_MOTION.far;
    if (!c.visible) return;
    if (pose.greet && T - hello[i] > CAT_MOTION.hello * 2) hello[i] = T;
    const state = pose.asleep ? 'nap' : pose.walking ? 'follow' : 'requestPet';
    animateCat(c, state, T, pose.walking ? 0.6 : 0, still);
    if (pose.asleep) return;
    const head = c.userData.parts.head, look = pose.look === undefined ? (pose.near ? 1 : 0) : num('look');
    if (catAt && look > 0) { // the head turns the rest of the way to her (the body's yaw already does most of it)
      let d = Math.atan2(catAt.x - c.position.x, catAt.z - c.position.z) - c.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      head.rotation.y += Math.max(-CAT_MOTION.turn, Math.min(CAT_MOTION.turn, d)) * look;
    }
    const h = T - hello[i];
    if (h >= 0 && h < CAT_MOTION.hello) { // the answer to her hello: chin up, a tip of the head, the tail stands up
      const k = Math.sin((h / CAT_MOTION.hello) * Math.PI);
      head.rotation.x -= 0.3 * k; head.rotation.z += (i % 2 ? -0.25 : 0.25) * k;
      c.userData.parts.tail.rotation.x -= 0.6 * k;
    }
  }
  return {
    cats,
    pose,
    /** True while cat i is answering her hello (a test reads it). */
    greeting: (/** @type {number} */ i, /** @type {number} */ T) => T - hello[i] >= 0 && T - hello[i] < CAT_MOTION.hello,
    dispose() {
      for (const c of cats) { c.removeFromParent(); c.traverse((/** @type {import('three').Object3D} */ o) => { const m = /** @type {import('three').Mesh} */ (o); if (!m.isMesh) return; m.geometry.dispose(); for (const mt of Array.isArray(m.material) ? m.material : [m.material]) mt.dispose(); }); }
    },
  };
}
