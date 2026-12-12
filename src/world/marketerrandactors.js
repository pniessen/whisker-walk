import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { buildCat, catStyle } from '../cat/model.js';
import { animateCat } from '../cat/animator.js';
import { leanOnGround } from '../ground.js';
import { keepOutPoint } from '../keepout.js';
import { ERRAND } from './marketerrands.js';

// =============================================================================
// THE MARKET MISSIONS' MOVING PARTS, lifted out of world/marketerrandlive.js: the mouse's darts, the pigeons' flights and the
// hungry stray. Each is made by a small factory and holds its own state; marketerrandlive.js decides when they move.
// =============================================================================

/** @typedef {{ x: number, z: number }} Pt */
export const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
export const DART_S = 0.45; // seconds a mouse takes between two spots
const FLY_S = 1.3; // a pigeon's flight
const SHOW_R = 40; // the stray is drawn within this of her
const FOLLOW_SPEED = 2.4;
const CATCH_MAX = 5;
const CATCH_GAIN = 1.0;
const YAW = (/** @type {number} */ dx, /** @type {number} */ dz) => Math.atan2(dx, dz) + Math.PI; // the model faces -z
const STRAY_LOOK = Object.freeze({ ...catStyle('tabby'), base: 0x7d7468, belly: 0xd9d0bd, accent: 0x4f4840 });

/** The mouse's darts between its spots (`mouse` is null when there is no scene). */
export function createMouseActor(/** @type {THREE.Mesh | null} */ mouse, /** @type {(x: number, z: number) => number} */ y0, /** @type {boolean} */ visible) {
  let from = ERRAND.MOUSE_SPOTS[0];
  let to = ERRAND.MOUSE_SPOTS[0];
  let t = DART_S;
  const place = (/** @type {number} */ x, /** @type {number} */ z) => { if (mouse) mouse.position.set(x, y0(x, z), z); };
  if (mouse) {
    place(from.x, from.z);
    mouse.visible = visible;
  }
  return {
    /** where it is now */
    here: () => (mouse ? mouse.position : to),
    /** at rest, so it can be startled again */
    ready: () => t >= DART_S,
    /** dart to spot n, or (home) duck into the cheese */
    redirect(/** @type {number} */ n, /** @type {boolean} */ home) {
      from = { x: mouse ? mouse.position.x : to.x, z: mouse ? mouse.position.z : to.z };
      to = ERRAND.MOUSE_SPOTS[n];
      t = 0;
      if (home) { to = from; t = -DART_S; }
    },
    tick(/** @type {number} */ dt) {
      if (!mouse || !mouse.visible) return;
      if (t < 0) { // ducking into the cheese: it shrinks away
        t += dt;
        mouse.scale.setScalar(Math.max(0.01, -t / DART_S));
        if (t >= 0) { mouse.visible = false; t = DART_S; }
      } else if (t < DART_S) {
        t += dt;
        const k = Math.max(0, Math.min(1, t / DART_S));
        place(from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k);
        mouse.rotation.y = Math.atan2(to.x - from.x, to.z - from.z) + Math.PI;
      }
    },
  };
}

/** The pigeons on the tables and their flights (`pigeons` is empty or absent when there is no scene). */
export function createPigeonFlock(/** @type {THREE.Object3D[] | undefined} */ pigeons, /** @type {boolean} */ reducedMotion) {
  const flights = ERRAND.TABLES.map(() => ({ t: -1, dx: 0, dz: 0 }));
  return {
    /** the table i's pigeon is startled by a cat at `pos` (the caller steps the mission) */
    startle(/** @type {number} */ i, /** @type {Pt} */ pos, /** @type {number} */ bits, /** @type {boolean} */ free) {
      const f = flights[i];
      const tb = ERRAND.TABLES[i];
      if (!(f.t < 0 && !(bits & (1 << i)) && dist(pos, tb) <= ERRAND.PIGEON_R && free)) return false;
      const dx = tb.x - pos.x, dz = tb.z - pos.z, l = Math.hypot(dx, dz) || 1;
      f.t = 0; f.dx = dx / l; f.dz = dz / l;
      return true;
    },
    /** every table in turn: a pigeon the cat at `pos` startles is handed to onFlush(i) (bits and free are read afresh each time) */
    flushAll(/** @type {Pt} */ pos, /** @type {() => number} */ bits, /** @type {() => boolean} */ free, /** @type {(i: number) => void} */ onFlush) {
      for (let i = 0; i < ERRAND.TABLES.length; i++) if (this.startle(i, pos, bits(), free())) onFlush(i);
    },
    fly(/** @type {number} */ dt) {
      for (let i = 0; i < ERRAND.TABLES.length; i++) {
        const f = flights[i];
        const tb = ERRAND.TABLES[i];
        const p = pigeons?.[i];
        if (p && f.t >= 0) {
          f.t += dt;
          const k = Math.min(1, f.t / FLY_S);
          if (reducedMotion || k >= 1) { p.visible = false; f.t = -2; } else {
            p.position.set(tb.x + f.dx * 7 * k, ERRAND.TABLE_Y + 3.2 * Math.sin(k * Math.PI * 0.5) * k + 0.6 * k, tb.z + f.dz * 7 * k);
            p.rotation.y = Math.atan2(f.dx, f.dz);
          }
        }
      }
    },
  };
}

/**
 * The hungry stray: the game's own cat model, made when she first comes near (or at once, if he follows).
 * opts: { scene, ground, area, reducedMotion, follower, y0, twoHere() (cat two, or null), onFollow() (he starts to follow) }
 */
export function createStray(/** @type {{ scene: THREE.Scene | null, ground: object | null, area: Parameters<typeof keepOutPoint>[0] | null, reducedMotion: boolean, follower: boolean, y0: (x: number, z: number) => number, twoHere: () => Pt | null, onFollow: () => void }} */ opts) {
  const { scene, ground, area, reducedMotion, follower, y0, twoHere, onFollow } = opts;
  let stray = /** @type {THREE.Object3D | null} */ (null);
  const mood = follower ? 'follow' : 'sit'; // sit -> (fed) eat; follow
  let eatLeft = 0;
  let pickedUp = false; // the fish head's carryable has been made
  const pos = { x: ERRAND.STRAY_SPOT.x, z: ERRAND.STRAY_SPOT.z };
  function make(/** @type {Pt | null} */ from) {
    if (stray || !scene) return;
    stray = withLocalUuids('market-errand-stray', () => {
      const c = buildCat('tabby', undefined, { style: STRAY_LOOK });
      c.name = 'marketStray';
      c.traverse((/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.userData.errand = true; });
      return c;
    });
    if (follower && from) { pos.x = from.x; pos.z = from.z + 2.5; }
    /** @type {THREE.Object3D} */ (stray).position.set(pos.x, y0(pos.x, pos.z), pos.z);
    scene.add(/** @type {THREE.Object3D} */ (stray));
  }
  return {
    pos,
    /** fed: he eats for a while */
    eat() { eatLeft = 3; },
    step(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Pt} */ catOne) {
      const t2 = twoHere();
      const catPos = t2 && dist(t2, pos) < dist(catOne, pos) ? t2 : catOne;
      if (!stray) { if (follower || dist(catPos, pos) <= SHOW_R) make(catPos); if (!stray) return; }
      const d = dist(catPos, pos);
      stray.visible = d <= SHOW_R;
      if (!stray.visible) return;
      if (mood === 'follow') {
        const gap = d - ERRAND.FOLLOW_GAP;
        let moving = false;
        let speed = FOLLOW_SPEED;
        if (gap > 0.05) {
          speed = Math.min(CATCH_MAX, FOLLOW_SPEED + CATCH_GAIN * gap);
          const k = Math.min(gap, speed * dt) / d;
          const q = area ? keepOutPoint(area, pos.x + (catPos.x - pos.x) * k, pos.z + (catPos.z - pos.z) * k, true) : { x: pos.x + (catPos.x - pos.x) * k, z: pos.z + (catPos.z - pos.z) * k };
          pos.x = q.x; pos.z = q.z;
          stray.rotation.y = YAW(catPos.x - pos.x, catPos.z - pos.z);
          moving = true;
          onFollow();
        }
        animateCat(stray, moving ? 'follow' : 'requestPet', t, moving ? speed : 0, reducedMotion);
      } else {
        if (d < 6) stray.rotation.y = YAW(catPos.x - pos.x, catPos.z - pos.z);
        if (eatLeft > 0) eatLeft -= dt;
        animateCat(stray, 'requestPet', t, 0, reducedMotion);
      }
      stray.position.set(pos.x, y0(pos.x, pos.z), pos.z);
      if (ground) leanOnGround(stray, ground);
    },
    /** the fish head's carryable is made the first time it is wanted */
    fishHead(/** @type {{ carry?: { items?: { addHidden?: (o: object) => void, placeAt?: (id: string, x: number, z: number) => void } } } | null} */ session) {
      const items = session?.carry?.items;
      if (!items || pickedUp) return items ?? null;
      pickedUp = true;
      items.addHidden?.({ id: ERRAND.FISH_HEAD_ID, kind: 'fishhead', x: ERRAND.FISH_HEAD_SPOT.x, z: ERRAND.FISH_HEAD_SPOT.z });
      return items;
    },
    dispose() {
      if (!stray) return;
      stray.removeFromParent();
      stray.traverse((o) => { o.geometry?.dispose(); for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) m.dispose(); });
      stray = null;
    },
  };
}
