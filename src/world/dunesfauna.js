// DUNE OASIS: THE BIRDS AND INSECTS (beauty pass). Built from the shared nature kit (naturebirds.js, natureinsects.js): a great egret standing at the pool's open beach, a laughing dove
// walking the sand ahead of the arrival court, and two scarlet darter dragonflies hovering and darting over the reeds. All real oasis life: egrets and dragonflies come to any permanent water
// in the Sahara and Arabia, and the desert sparrow is the small brown-and-grey bird of date palms. Seeded and clock-driven (the walk's own second), no random number; nothing is solid, no collider,
// no light, no sound. They keep clear of the water, the palms, the tents and every collider (ok), and look up and flutter away if she comes close (the kit's own manners; nothing is chased or hurt).
// Two draw calls (the birds' one mesh, the insects' one mesh). LOW draws about half, LITE none; reduced motion holds one pleasant frame. Lazy stage only (duneslife.js calls it).
import { makeBirds } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import * as P from './dunesplan.js';
import { meshY } from './dunesground.js';

/** The great egret: all white, a long yellow beak, black legs; a little taller than the kit's wader. */
export const EGRET = Object.freeze({ size: 1.5, colours: [0xf6f5ef, 0xfbfaf5, 0xf6f5ef, 0xe9e7de], beakColour: 0xe3b72e, legColour: 0x25221f });
/** The laughing dove (the oasis palms' own pigeon): a soft pinkish-brown back, a pale pink breast, a grey-blue head, dark wing tips, small red legs. The kit's crow, small. */
export const DOVE = Object.freeze({ size: 1.4, colours: [0xb48b6a, 0xdcbba6, 0x9ea4b2, 0x3f4048], beakColour: 0x3a3436, legColour: 0xc4566a });
/** The scarlet darter dragonfly: [body, band, eye]. */
export const DARTER = Object.freeze([0xc42a1c, 0x7c1c14, 0x5a3a1e]);

/** The egret's spot on the pool's open north-west beach, the sparrows by the court's two palms, the dragonflies over the reeds. */
export function faunaPlaces() {
  const [ex, ez] = P.shore(3.98, 0.8);
  const reeds = P.reeds();
  return {
    birds: [
      { kind: 'wader', x: ex, z: ez, yaw: 1.2, look: EGRET },
      { kind: 'crow', x: -1.6, z: 27.4, yaw: 0.9, look: DOVE },
    ].map((b) => ({ ...b, y: meshY(b.x, b.z) })),
    insects: [reeds[3], reeds[14]].map((r, i) => ({ kind: /** @type {'dragonfly'} */ ('dragonfly'), x: r.x + (i ? 0.8 : -0.6), z: r.z + 0.5, y: 0.75 + i * 0.2, scale: 2.5, colours: [...DARTER] })),
    sites: reeds.filter((_, i) => i % 3 === 0).map((r) => [r.x, 0.5 + 0.3 * r.s, r.z]),
  };
}

/** The birds may stand where it is dry sand, off the palms, tents, rocks and other solid things, inside the walk. */
export function dryOpen() {
  const solid = P.dunesColliders();
  const B = P.DUNES_BOUNDS;
  return (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX + 4 && x < B.maxX - 4 && z > B.minZ + 4 && z < B.maxZ - 4 && !P.inPool(x, z, 0.5) && !solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.0);
}

/** @param {{ quality: 'high' | 'low' | 'lite', reducedMotion: boolean }} o */
export function createDunesFauna(o) {
  const at = faunaPlaces();
  const birds = makeBirds({ birds: at.birds, seed: 17, quality: o.quality, reducedMotion: o.reducedMotion, ground: meshY, ok: dryOpen(), name: 'dunes:birds' });
  const insects = makeInsects({ insects: at.insects, sites: at.sites, seed: 9, quality: o.quality, reducedMotion: o.reducedMotion, name: 'dunes:insects' });
  return {
    birds, insects,
    objects: [birds.object, insects.object],
    triangles: birds.info.triangles + insects.info.triangles,
    drawCalls: birds.info.drawCalls + insects.info.drawCalls,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) { if (o.reducedMotion) return; birds.update(t, cat); insects.update(t, cat); },
    dispose() { birds.dispose(); insects.dispose(); },
  };
}
