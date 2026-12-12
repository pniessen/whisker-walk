// The Market's shops, the live (docs/market-shops.md). ?shops=1 only; the lazy chunk marketstages.js fetches with the square's stages.
// addMarketShops(area, ctx, life, figure) (marketstagelife.js) → createMarketShops(area, ctx, { bell, figure }) → { update(dt, t, catPos, camera, session), dispose(), inside }. The keeper's figure
// (marketkeeper.js marketFigure) is handed in: an import here would split the square's chunks, and the Market's download has no room under its 150 kB.
//
// OUTSIDE: the three doorways (drawFront) stand in the north row from the start of the walk. A room is built the first time she comes
// near its door (BUILD_NEAR), and is drawn only while she is inside it. She walks onto the doormat and is put down inside.
// INSIDE: the walk's `bounds` and `colliders` are the room's (the record's two fields, swapped and put back; what other things took a
// copy of at the start, the strays', the clan's, keeps the square's). The follow camera, which the player places from her spot and cannot see
// walls, is shrunk along its own line to stay inside the room (camScale) and looks at her; so the walls are always seen from inside.
// The keeper greets her (turns, waves), the bell over the door swings, the nook warms while she is still in it, and the wool shop's balls roll
// where she pushes them. Nothing is saved, nothing is bought.
import * as THREE from 'three';
import { CAT_LOOK_Y } from '../cat/model.js';
import { SHOPS, FRONT_Z, IN_AT, OUT_AT, DOOR_COOL, BUILD_NEAR, doorAt, atExit, roomBounds, roomColliders, camScale, stepBall, BALL } from './marketshopsplan.js';
import { drawFront, drawRoom } from './marketshopsparts.js';

const GREET_S = 2.4;
const BELL_S = 3;
const NAP_STILL = 0.35; // m/s: slower than this she is resting
const ROOM_CAM = 0.8; // the street camera's distance, times this, indoors
const CAM_MIN_UP = 1.7; // m above her: the camera in a room is never lower, nor higher than
const CAM_MAX_UP = 2.5; // the walls (2.9 m)
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));

/** @typedef {{ id: string, name: string, door: { x: number }, room: { x: number, z: number } }} ShopLike */

/** @param {{ scene?: THREE.Scene | null, people?: unknown, lodNear?: (() => number) | undefined, ground?: { y?: (x: number, z: number) => number } | null }} ctx @param {{ bell?: (level: number) => void, figure?: typeof import('../marketkeeper.js').marketFigure }} [hooks] */
export function createMarketShops(/** @type {Record<string, unknown>} */ area, ctx, hooks = {}) {
  const scene = ctx.scene ?? null;
  if (!scene) return null;
  const fronts = SHOPS.map((s) => { const f = drawFront(s); scene.add(f); return f; });
  /** @typedef {{ shop: (typeof SHOPS)[number], group: THREE.Object3D, parts: ReturnType<typeof drawRoom>['parts'], keeper: ReturnType<typeof import('../marketkeeper.js').marketFigure> | null, armRest: number, balls: { x: number, z: number, vx: number, vz: number }[] }} Room */
  /** @type {Map<string, Room>} */
  const rooms = new Map();
  const outside = { bounds: area.bounds, colliders: area.colliders };
  const s = { inside: /** @type {(typeof SHOPS)[number] | null} */ (null), cool: 0, greet: 99, bell: 99, nap: 0, last: { x: 0, z: 0, set: false }, speed: 0, off: new THREE.Vector3(0, 2, 5), disposed: false };

  function build(/** @type {(typeof SHOPS)[number]} */ shop) {
    const had = rooms.get(shop.id);
    if (had) return had;
    const { group, parts } = drawRoom(shop);
    group.position.set(shop.room.x, 0, shop.room.z);
    /** @type {Room['keeper']} */ let keeper = null;
    if (typeof ctx.people === 'function' && hooks.figure) {
      keeper = hooks.figure({ x: shop.keeper.x, y: 0, z: shop.keeper.z, yaw: 0, people: ctx.people, lodNear: ctx.lodNear, trade: shop.trade });
      group.add(keeper.group);
    }
    scene?.add(group);
    /** @type {Room} */
    const r = { shop, group, parts, keeper, armRest: keeper ? keeper.arm.rotation.z : 0, balls: shop.balls.map((b) => ({ x: shop.room.x + b.x, z: shop.room.z + b.z, vx: 0, vz: 0 })) };
    rooms.set(shop.id, r);
    return r;
  }

  /** @param {{ x: number, y: number, z: number }} cat */
  function enter(/** @type {(typeof SHOPS)[number]} */ shop, cat) {
    const r = build(shop);
    r.group.visible = true;
    outside.bounds = area.bounds; outside.colliders = area.colliders;
    area.bounds = roomBounds(shop);
    area.colliders = roomColliders(shop);
    const lx = Math.max(-0.4, Math.min(0.4, cat.x - shop.door.x));
    place(cat, shop.room.x + lx, shop.room.z + IN_AT.z);
    s.inside = shop; s.cool = DOOR_COOL; s.greet = 0; s.bell = 0; s.nap = 0;
    hooks.bell?.(0.6);
  }
  /** @param {{ x: number, y: number, z: number }} cat */
  function leave(cat) {
    const shop = /** @type {(typeof SHOPS)[number]} */ (s.inside);
    area.bounds = outside.bounds;
    area.colliders = outside.colliders;
    const r = rooms.get(shop.id);
    if (r) r.group.visible = false;
    place(cat, shop.door.x + Math.max(-0.4, Math.min(0.4, cat.x - shop.room.x)), OUT_AT.z);
    s.inside = null; s.cool = DOOR_COOL; s.bell = 0;
    hooks.bell?.(0.5);
  }
  const place = (/** @type {{ x: number, y: number, z: number }} */ cat, /** @type {number} */ x, /** @type {number} */ z) => {
    cat.x = x; cat.z = z;
    cat.y = ctx.ground?.y?.(x, z) ?? 0;
    s.last.set = false;
  };

  return {
    get inside() { return s.inside?.id ?? null; },
    get rooms() { return rooms; },
    fronts,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y: number, z: number } | null} */ catPos, /** @type {THREE.Camera | null} */ camera, /** @type {{ perched?: unknown } | null} */ session) {
      if (s.disposed || !catPos) return;
      s.cool -= dt;
      if (s.last.set && dt > 0) s.speed = Math.hypot(catPos.x - s.last.x, catPos.z - s.last.z) / dt;
      s.last.x = catPos.x; s.last.z = catPos.z; s.last.set = true;
      const was = s.inside;
      if (!s.inside) {
        if (camera) s.off.copy(camera.position).sub(/** @type {THREE.Vector3} */ (catPos));
        for (const shop of SHOPS) if (!rooms.has(shop.id) && Math.hypot(catPos.x - shop.door.x, catPos.z - FRONT_Z) < BUILD_NEAR) build(shop);
        const door = s.cool <= 0 && !session?.perched && catPos.y < 0.25 ? doorAt(catPos.x, catPos.z) : null;
        if (door) enter(door, catPos);
      } else if (s.cool <= 0 && !session?.perched && atExit(s.inside, catPos.x, catPos.z)) leave(catPos);
      const shop = s.inside;
      if (!shop) { if (was && camera) camera.position.copy(/** @type {THREE.Vector3} */ (catPos)).add(s.off); return; }
      const r = /** @type {NonNullable<ReturnType<typeof rooms.get>>} */ (rooms.get(shop.id));
      if (!was && camera) camera.position.copy(/** @type {THREE.Vector3} */ (catPos)).add(s.off); // her first frame in: the offset she had outside
      live(r, dt, t, catPos);
      if (camera) { // held inside: the player's own offset, shrunk along its line, looking at her
        s.off.copy(camera.position).sub(/** @type {THREE.Vector3} */ (catPos));
        s.off.multiplyScalar(ROOM_CAM); // a cosy room: the camera a little nearer than the street's
        const k = camScale(shop, catPos, s.off);
        camera.position.set(catPos.x + s.off.x * k, catPos.y + Math.min(CAM_MAX_UP, Math.max(CAM_MIN_UP, s.off.y * k)), catPos.z + s.off.z * k); // pulled in along its line, but kept high enough to see the room
        camera.lookAt(catPos.x, catPos.y + CAT_LOOK_Y, catPos.z);
      }
    },
    dispose() {
      if (s.disposed) return;
      if (s.inside) { area.bounds = outside.bounds; area.colliders = outside.colliders; s.inside = null; }
      s.disposed = true;
      for (const f of fronts) free(f);
      for (const r of rooms.values()) { r.keeper?.dispose(); free(r.group); }
      rooms.clear();
    },
  };

  function live(/** @type {NonNullable<ReturnType<typeof rooms.get>>} */ r, /** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y: number, z: number }} */ cat) {
    const { shop, parts, keeper } = r;
    s.greet += dt; s.bell += dt;
    // the bell over the door swings and settles
    parts.bell.rotation.z = s.bell < BELL_S ? Math.sin(s.bell * 14) * 0.45 * Math.exp(-s.bell * 1.8) : 0;
    // the keeper turns to her and waves a hello
    if (keeper) {
      const kx = shop.room.x + shop.keeper.x, kz = shop.room.z + shop.keeper.z;
      const want = Math.max(-0.7, Math.min(0.7, Math.atan2(cat.x - kx, cat.z - kz)));
      keeper.group.rotation.y += (want - keeper.group.rotation.y) * Math.min(1, dt * 3);
      const wave = s.greet < GREET_S ? Math.sin(Math.min(1, s.greet * 3) * Math.PI / 2) * (1 - clamp01((s.greet - GREET_S + 0.6) / 0.6)) : 0;
      keeper.arm.rotation.z = r.armRest + wave * (0.55 + 0.25 * Math.sin(t * 9));
      keeper.detail(Math.hypot(cat.x - kx, cat.z - kz));
    }
    // the nook warms while she is still in it
    const near = Math.hypot(cat.x - (shop.room.x + shop.nap.x), cat.z - (shop.room.z + shop.nap.z)) < shop.nap.r;
    s.nap = near && s.speed < NAP_STILL ? s.nap + dt : Math.max(0, s.nap - dt * 2);
    const warm = clamp01((s.nap - 0.8) / 1.6);
    /** @type {THREE.MeshBasicMaterial} */ (parts.napGlow.material).opacity = 0.34 * warm;
    if (parts.ovenGlow) /** @type {THREE.MeshStandardMaterial} */ (parts.ovenGlow.material).emissiveIntensity = 1.1 + 0.5 * warm + 0.12 * Math.sin(t * 7);
    // the wool rolls
    r.balls.forEach((b, i) => {
      stepBall(shop, b, dt, { x: cat.x, z: cat.z, speed: s.speed });
      const m = parts.balls[i];
      m.position.set(b.x - shop.room.x, BALL.r, b.z - shop.room.z);
      m.rotation.x += (b.vz * dt) / BALL.r;
      m.rotation.z -= (b.vx * dt) / BALL.r;
    });
  }
}

/** Adds the shops to the square's life (?shops=1): their update runs after the square's, and puts the camera right once she is inside.
 * @param {Record<string, unknown>} area @param {Parameters<typeof createMarketShops>[1]} ctx @param {ReturnType<typeof import('./marketlife.js').createMarketLife>} life
 * @param {typeof import('../marketkeeper.js').marketFigure} figure */
export function addMarketShops(area, ctx, life, figure) {
  const shops = createMarketShops(area, ctx, { bell: (level) => life.sound?.bell(level), figure });
  if (!shops) return;
  const { update, dispose } = life;
  life.update = (dt, t, catPos, camera, session) => { update(dt, t, catPos, camera, session); shops.update(dt, t, catPos ?? null, camera ?? null, session ?? null); };
  life.dispose = () => { shops.dispose(); dispose(); };
}

/** @param {THREE.Object3D} o */
function free(o) {
  o.removeFromParent();
  o.traverse((m) => {
    const mesh = /** @type {THREE.Mesh} */ (m);
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    for (const mt of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) mt?.dispose();
  });
}
