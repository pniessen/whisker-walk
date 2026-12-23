// HOP COURSE (job sets B3.3; spec section 4.2): a chalk mark; touching it puts five hoops over the place's own climbs and leaps, the next one glowing.
// She goes through them in order; a hoop on a perch counts when her paws are up there. Every hop is one an ordinary cat can make (at most 1.4 m up;
// test/errandhop.test.js). No clock. The hoops are the race's (hoopgeo.js), smaller. A lazy file (the errands chunk).
import { Group, Mesh } from 'three';
import { RING_LOOK, RING_RADIUS, candyHoopGeometry, thinHoopGeometry } from '../hoopgeo.js';
import { litMaterial } from '../render/materials.js';
import { createMarkErrand, flat } from './markerrand.js';
import { chalkMark } from './startmarks.js';
import { phrase } from '../clanphrases.js';

export const HOOP_R = 0.6; // metres: the hoop's radius
export const CROSS_R = 0.9; // horizontally this near a hoop's middle...
export const BELOW = 0.4; // ...with her paws no more than this under its foot
export const ABOVE = 1.1; // ...nor this far over it (a pounce's own arc passes)
export const LEASH = 25; // metres farther from the next hoop than when she set out for it: she has walked off

/** @typedef {import('./markerrand.js').MarkCtx & { hidden?: () => boolean }} HopCtx */

export function createHopErrand(/** @type {HopCtx} */ ctx) {
  const { scene, spot, ground, cat, hidden = () => false } = ctx;
  const course = spot.course ?? [];
  const thick = candyHoopGeometry();
  const thin = thinHoopGeometry();
  const group = new Group();
  group.name = 'errand:hoops';
  group.visible = false;
  const hoops = course.map((h, i) => {
    const mesh = new Mesh(/** @type {import('three').BufferGeometry} */ (thin), litMaterial(0xffffff, { vertexColors: true, transparent: true, emissive: 0x000000 }));
    const foot = ground.y(h.x, h.z) + (h.y ?? 0);
    mesh.scale.setScalar(HOOP_R / RING_RADIUS);
    mesh.position.set(h.x, foot + HOOP_R, h.z);
    const from = i ? course[i - 1] : spot;
    mesh.rotation.y = Math.atan2(h.x - from.x, h.z - from.z); // upright, facing the way she comes
    mesh.castShadow = false;
    mesh.userData.noCast = true;
    group.add(mesh);
    return { x: h.x, z: h.z, foot, mesh };
  });
  scene.add(group);

  let next = 0;
  let leg = -1;
  let legFrom = 0;
  function paint(/** @type {number} */ i, /** @type {'current'|'upcoming'|'passed'} */ as) {
    const look = RING_LOOK[as];
    const { mesh } = hoops[i];
    const mat = /** @type {import('three').MeshStandardMaterial} */ (mesh.material);
    mesh.geometry = as === 'current' ? thick : thin;
    mat.color.setHex(look.color);
    mat.emissive?.setHex(look.emissive);
    mat.opacity = look.opacity;
  }

  const chalk = chalkMark();
  if (course.length) chalk.rotation.y = Math.atan2(course[0].x - spot.x, course[0].z - spot.z); // (the hopscotch leads to the first hoop)

  const self = createMarkErrand(ctx, {
    kind: 'hop',
    mark: chalk,
    line: () => phrase('errand.hop.done'),
    begin() {
      if (hoops.length < 5 || hidden()) return false;
      next = 0;
      leg = -1;
      hoops.forEach((_, i) => paint(i, i === 0 ? 'current' : 'upcoming'));
      group.visible = true;
      return true;
    },
    run() {
      if (hidden()) return 'off'; // a job's step wants the hoops out of its way
      const h = hoops[next];
      const d = flat(cat.position, h);
      const up = cat.position.y - h.foot;
      if (d < CROSS_R && up > -BELOW && up < ABOVE) {
        paint(next, 'passed');
        next += 1;
        if (next >= hoops.length) return 'done';
        paint(next, 'current');
        return undefined;
      }
      if (leg !== next) { leg = next; legFrom = d; }
      else if (d > legFrom + LEASH) return 'off';
      return undefined;
    },
    reset() { group.visible = false; },
    cue: () => ({ to: hoops[next], n: next }),
    dispose() {
      thick.dispose();
      thin.dispose();
      for (const h of hoops) /** @type {import('three').Material} */ (h.mesh.material).dispose();
      scene.remove(group);
    },
  });
  // (the finished hoops stay, faded, until the rest is over: reset() takes them in)
  // the glowing hoop's perch, for the jump to aim at (climbing.js bestPerch); null on the ground
  const aim = () => (self.state === 'running' && (course[next]?.y ?? 0) > 0 ? course[next] : null);
  return Object.assign(self, { aim, group, hoops: hoops.map((h) => ({ x: h.x, z: h.z, foot: h.foot })), at: () => next });
}
