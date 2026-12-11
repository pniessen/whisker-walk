import * as THREE from 'three';
import { litMaterial } from './render/materials.js';
import { nearestDry } from './world/water.js';
import { groundOf } from './ground.js';
import { cuesOn } from './cues.js';
import { pawDecal } from './cuemarks.js';

/** @typedef {{ x: number, z: number }} XZ */ /** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Box */
/** @typedef {{ pois: readonly XZ[], colliders?: readonly { x: number, z: number, r: number }[], waters?: Parameters<typeof nearestDry>[0], core?: Box | null, bounds?: Box | null }} ScentArea */
/** @typedef {{ id: string, x: number, z: number, revealed: boolean, dug: boolean, mound: THREE.Mesh }} Treat */
/** @typedef {{ steps?: number, life?: number, peak?: number, color?: number, rand?: () => number }} TrailOpts */

export function rollTreats(/** @type {() => number} */ rng, /** @type {readonly XZ[]} */ pois, count = 2) {
  return rollTreatsAt(rng, pois, count).map((t) => t.treat);
}

// rollTreats, with the POI each treat was scattered around (createScent's
// level pass sends a treat back to it). The same draws, in the same order.
function rollTreatsAt(/** @type {() => number} */ rng, /** @type {readonly XZ[]} */ pois, /** @type {number} */ count) {
  /** @type {{ poi: XZ, treat: { id: string, x: number, z: number } }[]} */ const picks = [];
  const used = new Set();
  while (picks.length < count && used.size < pois.length) {
    let i = Math.floor(rng() * pois.length);
    while (used.has(i)) i = (i + 1) % pois.length; // linear probe: rng may be constant
    used.add(i);
    const poi = pois[i];
    picks.push({
      poi,
      treat: {
        id: `treat-${picks.length}`,
        x: poi.x + (rng() - 0.5) * 8,
        z: poi.z + (rng() - 0.5) * 8,
      },
    });
  }
  return picks;
}

export function trailPoints(/** @type {XZ} */ from, /** @type {XZ} */ to, /** @type {() => number} */ rng, steps = 7) {
  /** @type {XZ[]} */ const pts = [];
  for (let i = 1; i <= steps; i++) {
    const k = i / (steps + 1);
    pts.push({
      x: from.x + (to.x - from.x) * k + (rng() - 0.5) * 1.6,
      z: from.z + (to.z - from.z) * k + (rng() - 0.5) * 1.6,
    });
  }
  return pts;
}

// How far clear of a waterline a buried treat has to end up. Reachability is
// not what sets this: once water is solid the cat is stopped 0.35 short of the
// edge and digAt's range is 1.2, so ANY dry treat is diggable. 0.6 is a
// cosmetic floor — it keeps the mound on visible sand rather than half in the
// surf, and leaves room for the dug-up fish that pops out of it.
const SHORE_MARGIN = 0.6;

// rollTreats scatters treats around POIs with no awareness of colliders,
// water or bounds — nudge any treat that landed in the water, inside a
// collider's push-out zone, or too near the world edge so it stays diggable.
//
// The water pass is v19. It is not cosmetic: rollTreats offsets a treat by up
// to +/-4 in x and z INDEPENDENTLY of the POI it picked, which is a radius of
// up to 5.66 — bigger than the gap between several POIs and the nearest
// waterline. Two areas would strand treats outright once water goes solid:
// roughly a third of the draws off the park's pond-shore POI land in the pond
// even after v19 moved that POI to the shore (the pond's radius is 7 and the
// scatter reaches 5.66), and the seaside's pier POI sits on a 3m deck in the
// middle of the sea, so most of its draws land in open water. nearestDry
// knows about the pier deck, so a treat rolled off that POI walks back onto
// the pier rather than being flung to the sand 11m west.
//
// Gorge part 2 (G7): then the level pass. The scatter can carry a treat off a
// ledge onto the floor below, or onto the rock beside a path; a treat whose
// ground is more than LEVEL_TOL from its POI's goes back to the POI's own
// spot, which is on reached ground. Flat ground: nothing.
/** @template {XZ} T @param {T} tr @param {ScentArea} area @param {XZ} poi @returns {T} */
function keepReachable(tr, area, poi) {
  const colliders = area.colliders ?? [];
  const waters = area.waters ?? [];
  // Bigger areas: the treats are shared (the walk's stream), so they are held
  // inside the frozen core, where a device without the strip holds them too.
  const bounds = area.core ?? area.bounds;
  // Three relaxation passes, the same shape spots.js's clearSpot uses: a push
  // out of the water can land inside a collider, a push out of a collider can
  // land back in the water, and the bounds clamp near a map edge can do
  // either. Every step below is idempotent, so a treat that was already fine
  // comes out of this untouched — which is what keeps the pre-v19 behaviour
  // of every area WITHOUT water exactly as it was.
  for (let pass = 0; pass < 3; pass++) {
    const dry = nearestDry(waters, tr.x, tr.z, SHORE_MARGIN);
    tr.x = dry.x;
    tr.z = dry.z;
    for (const c of colliders) {
      const dx = tr.x - c.x;
      const dz = tr.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r + 1.55) {
        const dist = c.r + 1.7;
        if (d > 0.0001) {
          tr.x = c.x + (dx / d) * dist;
          tr.z = c.z + (dz / d) * dist;
        } else {
          tr.x = c.x + dist;
          tr.z = c.z;
        }
      }
    }
    if (bounds) {
      tr.x = THREE.MathUtils.clamp(tr.x, bounds.minX + 1.5, bounds.maxX - 1.5);
      tr.z = THREE.MathUtils.clamp(tr.z, bounds.minZ + 1.5, bounds.maxZ - 1.5);
    }
  }
  const ground = groundOf(area);
  if (!ground.flat && !ground.sameLevel(tr.x, tr.z, poi.x, poi.z)) {
    tr.x = poi.x;
    tr.z = poi.z;
  }
  return tr;
}

// Gorge part 1: mounds, trail decals and the dug-up fish sit on the area's
// ground (groundOf(area): y 0 on every shipped map).
export function createScent(/** @type {THREE.Scene} */ scene, /** @type {ScentArea} */ area, /** @type {() => number} */ rng) {
  const ground = groundOf(area);
  const treats = /** @type {Treat[]} */ (rollTreatsAt(rng, area.pois, 2).map(({ treat, poi }) => keepReachable({
    ...treat,
    revealed: false,
    dug: false,
  }, area, poi)));

  // subtle mounds, visible when close
  for (const tr of treats) {
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 8, 5),
      litMaterial(0x8a6a48)
    );
    mound.scale.y = 0.25;
    mound.position.set(tr.x, ground.y(tr.x, tr.z) + 0.02, tr.z);
    scene.add(mound);
    tr.mound = mound;
  }

  /** @type {{ mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>, life: number, peak: number }[]} */ const decals = [];

  // Lay one run of paw-print decals from `from` toward `to`. Extracted out of
  // sniff() so v18's Twitchy Nose (trailTo below) reuses the EXACT trail
  // rendering the buried-treasure sniff has always drawn, rather than
  // shipping a second look for the same idea.
  //
  // `peak` is carried per-decal instead of the hardcoded 0.85 update() used
  // to apply, so a fainter trail (Twitchy Nose's, which redraws every few
  // seconds and would otherwise stack into a solid yellow carpet) fades
  // through its own ceiling rather than everyone's.
  //
  // The jitter draws from the SAME `rng` sniff always used. For a room walk
  // that is the shared walkRng — but every world-gen draw off that stream
  // happens synchronously inside startWalk, so by the time any trail is laid
  // the stream is spent and perturbing it cannot desync a co-walker. (This
  // is exactly the property sniff() has relied on since it shipped; trailTo
  // does not weaken it, and deliberately does not introduce a bare
  // Math.random() alongside it either.)
  // `rand` is the wobble's source: the walk's stream unless a caller hands in
  // its own (the stand-still sniff, which must not draw from the stream).
  function layTrail(/** @type {XZ} */ from, /** @type {XZ} */ to, /** @type {TrailOpts} */ { steps = 7, life = 8, peak = 0.85, color = 0xf2e04e, rand = rng } = {}) {
    const cue = cuesOn(), yaw = Math.atan2(to.x - from.x, to.z - from.z); // ?cues=1: every trail is the one paw print in the one colour, whatever `color` asks
    for (const p of trailPoints(from, to, rand, steps)) {
      const decal = cue ? pawDecal(yaw, peak) : new THREE.Mesh(
        new THREE.CircleGeometry(0.14, 8),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: peak })
      );
      if (!cue) decal.rotation.x = -Math.PI / 2;
      decal.position.set(p.x, ground.y(p.x, p.z) + 0.03, p.z);
      scene.add(decal);
      decals.push({ mesh: decal, life, peak });
    }
  }

  // shared mutation for unearthing a treat, used by both digAt(pos) (proximity
  // check happens in the caller) and digById(id) (remote dig events arrive
  // with no position to check — the sender already validated proximity on
  // their own client)
  function unearth(/** @type {Treat} */ tr) {
    tr.dug = true;
    tr.mound.scale.y = 0.08;
    const fish = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 6),
      litMaterial(0x9ab8d0)
    );
    fish.scale.set(1.4, 0.7, 0.5);
    fish.position.set(tr.x, ground.y(tr.x, tr.z) + 0.4, tr.z);
    scene.add(fish);
    return tr;
  }

  return {
    treats,
    sniff(/** @type {XZ} */ pos, /** @type {number} */ range) {
      let best = /** @type {(typeof treats)[number] | null} */ (null);
      let bestD = range;
      for (const tr of treats) {
        if (tr.revealed || tr.dug) continue;
        const d = Math.hypot(tr.x - pos.x, tr.z - pos.z);
        if (d < bestD) {
          bestD = d;
          best = tr;
        }
      }
      if (!best) return null;
      best.revealed = true;
      layTrail(pos, best);
      return best;
    },
    // The stand-still sniff (game/autosniff.js): the cat sniffs by itself.
    // Two differences from sniff() above. It points at the nearest treasure
    // not yet dug up even if it was sniffed out before, so a child who lost
    // the trail gets it again. And its trail's wobble is a fixed pattern, not
    // a draw: standing still must never take a number from the walk's stream.
    standSniff(/** @type {XZ} */ pos, /** @type {number} */ range) {
      let best = /** @type {(typeof treats)[number] | null} */ (null);
      let bestD = range;
      for (const tr of treats) {
        if (tr.dug) continue;
        const d = Math.hypot(tr.x - pos.x, tr.z - pos.z);
        if (d < bestD) {
          bestD = d;
          best = tr;
        }
      }
      if (!best) return null;
      best.revealed = true;
      let i = 0;
      const wobble = () => {
        i += 1;
        const v = Math.sin(i * 12.9898) * 43758.5453;
        return v - Math.floor(v);
      };
      layTrail(pos, best, { rand: wobble });
      return best;
    },
    // v18 Twitchy Nose ('twitchy-nose') — lay a scent trail toward an
    // arbitrary point (the nearest uncollected collectible; see
    // game/interactions.js's updateSenses, the only caller).
    //
    // The trail is CLIPPED to maxDist rather than drawn all the way to the
    // target: a collectible 20m off would otherwise carpet the route with 7
    // decals spaced 2.5m apart, which reads as a road, not a scent. A short
    // run of prints leaving the cat's paws in the right direction is the
    // whole ability — the player still has to walk it.
    //
    // Returns the endpoint actually drawn to (handy for tests); null when
    // `to` is null or the cat is already standing on it.
    // `rand` (optional) is the wobble's own source, for a caller that must
    // not take a number from the walk's stream (the guided walk's trail).
    trailTo(/** @type {XZ} */ from, /** @type {XZ | null | undefined} */ to, /** @type {TrailOpts & { maxDist?: number }} */ { maxDist = 6, steps = 5, life = 4, peak = 0.55, color = 0xf2e04e, rand } = {}) {
      if (!to) return null;
      const dx = to.x - from.x;
      const dz = to.z - from.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.4) return null;
      const k = Math.min(1, maxDist / d);
      const end = { x: from.x + dx * k, z: from.z + dz * k };
      layTrail(from, end, rand ? { steps, life, peak, color, rand } : { steps, life, peak, color });
      return end;
    },
    nearestMound(/** @type {XZ} */ pos, /** @type {number} */ maxDist) {
      for (const tr of treats) {
        if (!tr.dug && Math.hypot(tr.x - pos.x, tr.z - pos.z) < maxDist
          && ground.sameLevel(pos.x, pos.z, tr.x, tr.z)) return tr; // R10: her own level
      }
      return null;
    },
    digAt(/** @type {XZ} */ pos) {
      for (const tr of treats) {
        if (tr.dug) continue;
        if (Math.hypot(tr.x - pos.x, tr.z - pos.z) <= 1.2 && ground.sameLevel(pos.x, pos.z, tr.x, tr.z)) {
          return unearth(tr);
        }
      }
      return null;
    },
    digById(/** @type {unknown} */ treatId) {
      const tr = treats.find((t) => t.id === treatId);
      if (!tr || tr.dug) return null;
      return unearth(tr);
    },
    update(/** @type {number} */ dt) {
      for (const d of [...decals]) {
        d.life -= dt;
        d.mesh.material.opacity = Math.min(d.peak, d.life / 3);
        if (d.life <= 0) {
          scene.remove(d.mesh);
          // Expired decals used to be dropped from the scene without being
          // disposed, so their geometry/material outlived the walk (endWalk's
          // scene traversal only reaches objects still IN the scene). One
          // sniff per walk made that nearly invisible; Twitchy Nose relays a
          // trail every few seconds, which would have turned a rounding error
          // into a real per-walk leak. Each decal owns its geometry and
          // material outright — nothing else references them.
          if (!d.mesh.userData.sharedGeometry) d.mesh.geometry.dispose(); // (a cue print's shape is shared)
          d.mesh.material.dispose();
          decals.splice(decals.indexOf(d), 1);
        }
      }
    },
  };
}
