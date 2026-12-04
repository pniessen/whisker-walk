// The Market story in the world: the boy and his boat, the lost-things basket, the wants on the stalls, the boards, the
// balcony and her things. index.js says what the state is; this puts it there. Nothing here saves.
import * as THREE from 'three';
import { stallById, fromStall } from '../../world/marketplan.js';
import { withLocalUuids } from '../../world/localuuids.js';
import { ITEMS, LABELS, KEY_IDS, FLAG, placeOf } from './rules.js';
import { BOARDS, BALCONY, BOY, BOAT, BASKET, SAIL, HOMES, KEY_Y, KEY_LX, WANT_LX, shelfAt } from './layout.js';
import { itemMesh, wantMesh, blockShelf, boatMesh, boatKey, mastFlag, basketMesh, boardMesh, leaningBoard, balconyMesh } from './props.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./rules.js').MarketState} MarketState */
/** @typedef {import('./props.js').WantKind} WantKind */
/** @typedef {{ kind: WantKind, stall: string, whole: boolean }} Look */

export const GUST_AFTER = 2.5, GUST_S = 3; // s: the boat sails, then the wind takes its flag
export const FLY_S = 0.9; // s: a thing the seller will not have, to the basket
const SAIL_W = 0.22; // rad/s round the fountain
const BASKET_Y = 0.09;
const WANT_SCALE = 1.35; // big enough to read from the ground on a phone
const FLAG_AT = Object.freeze({ x: BALCONY.x - 0.45, y: BALCONY.y + 0.07, z: BALCONY.front - 0.12 });

const stall = (/** @type {string} */ id) => /** @type {NonNullable<ReturnType<typeof stallById>>} */ (stallById(id));
const keyAt = (/** @type {number} */ i) => shelfAt('bric', KEY_LX[i], KEY_Y);

/** Where a want stands, and which of its two looks it has (null: not there). @param {MarketState} st @returns {Record<string, Look | null>} */
export function wantLooks(st) {
  const f = st.flags, ribbon = st.stage === 1 || st.stage === 2 || st.stage === 5, string = st.stage === 3 || st.stage === 4 || st.stage === 6;
  const fitted = (f & FLAG.FITTED) !== 0, lunchUp = fitted && !(f & FLAG.BOARD_CHEESE);
  return {
    toys: { kind: 'toys', stall: 'toys', whole: ribbon },
    flowers: { kind: 'flowers', stall: 'flowers', whole: st.stage === 2 || st.stage === 5 },
    vase: { kind: 'vase', stall: 'bric', whole: st.stage === 5 },
    stand: { kind: 'stand', stall: 'bric', whole: st.stage === 6 },
    apron: { kind: 'apron', stall: 'butcher', whole: string },
    block: fitted ? { kind: 'block', stall: 'butcher', whole: (f & FLAG.BOARD_BUTCHER) !== 0 } : null,
    plants: { kind: 'plants', stall: 'plants', whole: st.stage === 4 || st.stage === 6 },
    fruit: { kind: 'bear', stall: 'fruit', whole: false },
    cheese: lunchUp ? { kind: f & FLAG.LUNCH ? 'crumbs' : 'lunch', stall: 'cheese', whole: false } : null,
    keyboard: st.stage >= 5 && !fitted ? { kind: 'keyboard', stall: 'bric', whole: false } : null,
  };
}
const WANT_AT = { toys: [WANT_LX.toys, 0.6], flowers: [WANT_LX.flowers, 0.6], vase: [WANT_LX.vase, 0.72], stand: [WANT_LX.stand, 0.5], apron: [WANT_LX.apron, 0.74], block: [WANT_LX.block, 0.42], plants: [WANT_LX.plants, 0.45], fruit: [WANT_LX.fruit, 0.6], cheese: [WANT_LX.cheese, 0.62], keyboard: [0.5, KEY_Y] };

/** @param {StoryHost} host */
export function createMarketScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`market-story:${key}`, fn));
  const items = () => host.session.carry?.items;
  const full = (/** @type {string} */ id) => `story-market-${id}`;
  const meshes = /** @type {Record<string, THREE.Mesh>} */ ({});
  const fixed = local('group', () => host.add(new THREE.Group()));
  fixed.name = 'marketStory';
  const free = (/** @type {THREE.Object3D} */ o) => {
    o.removeFromParent();
    o.traverse((m) => {
      const mesh = /** @type {THREE.Mesh} */ (m);
      mesh.geometry?.dispose();
      for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) mat?.dispose();
    });
  };

  // ---- the boy, his boat, the basket -------------------------------------
  const people = /** @type {typeof import('../../people/index.js').createPeopleKit | undefined} */ (host.walk.people);
  const kit = people ? local('boy', () => people()) : null;
  let boy = /** @type {NonNullable<typeof kit>['people'][number] | null} */ (null);
  let boyMode = '';
  const boyGroup = new THREE.Group();
  boyGroup.name = 'marketStory:boy';
  if (kit) {
    local('boy-figure', () => {
      const spot = kit.buildSpot({ x: BOY.x, z: BOY.z, kind: 'child', sex: 'm', hat: null, hairColor: 'brown', top: { kind: 'tshirt', color: 0x2f78d8 }, bottom: { kind: 'shorts', color: 0x37373f }, shoes: 0xf0a020 });
      if (spot.people.length > 1) for (const p of kit.people.splice(0, 1)) p.dispose(); // a child's grown-up
      boy = spot.people[spot.people.length - 1];
      boy.setDetail('far'); // the simple figure at every distance (the spec's triangles)
      boy.figure.rotation.y = Math.PI;
      boyGroup.add(boy.figure);
    });
    boyGroup.position.set(BOY.x, host.ground.y(BOY.x, BOY.z), BOY.z);
    boyGroup.rotation.y = BOY.yaw;
    boyGroup.traverse((m) => { m.castShadow = false; m.userData.noCast = true; });
    fixed.add(boyGroup);
  }
  function pose(/** @type {string} */ mode) {
    if (!kit || !boy || mode === boyMode) return;
    boyMode = mode;
    kit.pose(boy, { mode, t: 0 });
    kit.applyPose(boy, 0, 0);
  }

  const boat = local('boat', () => {
    const g = new THREE.Group();
    g.name = 'marketStory:boat';
    g.add(meshes.hull = boatMesh(), meshes.key = boatKey(), meshes.mast = mastFlag());
    return g;
  });
  fixed.add(boat);
  const basket = local('basket', basketMesh);
  basket.position.set(BASKET.x, host.ground.y(BASKET.x, BASKET.z), BASKET.z);
  fixed.add(basket, local('balcony', () => balconyMesh(BALCONY)));
  host.addCollider({ x: BOY.x, z: BOY.z, r: 0.3 });
  host.addCollider({ x: BASKET.x, z: BASKET.z, r: 0.3 });

  // ---- the boards ----------------------------------------------------------
  const up = new Set();
  const leaning = /** @type {Record<string, THREE.Mesh>} */ ({});
  for (const id of ['butcher', 'cheese']) {
    const s = stall(id);
    const p = fromStall(s, -s.hideSide * (s.w / 2 - 0.25), s.d / 2 + 0.2);
    const m = leaning[id] = local(`leaning:${id}`, leaningBoard);
    m.position.set(p.x, host.ground.y(p.x, p.z), p.z);
    m.rotation.y = Math.atan2(s.face.x, s.face.z);
    fixed.add(m);
  }
  function hang(/** @type {'butcher' | 'cheese'} */ id) {
    if (up.has(id)) return;
    up.add(id);
    const b = BOARDS[id];
    fixed.add(local(`board:${id}`, () => boardMesh(`board:${id}`, b.from, b.y, b.perches)));
    for (const p of b.perches) host.addPerch({ ...p, storyBoard: id });
    leaning[id].visible = false;
  }

  // ---- the wants -------------------------------------------------------------
  const wants = /** @type {Record<string, { key: string, group: THREE.Group, y: number } | undefined>} */ ({});
  function showWants(/** @type {MarketState} */ st) {
    for (const [name, look] of Object.entries(wantLooks(st))) {
      const key = look ? `${look.kind}:${look.whole}` : '';
      const was = wants[name];
      if ((was?.key ?? '') === key) continue;
      if (was) free(was.group);
      wants[name] = undefined;
      if (!look) continue;
      const [lx, y] = WANT_AT[/** @type {keyof typeof WANT_AT} */ (name)];
      const at = shelfAt(look.stall, lx, y);
      const group = local(`want:${key}`, () => {
        const g = new THREE.Group();
        g.add(wantMesh(look.kind, look.whole));
        if (look.kind === 'block') g.add(blockShelf());
        return g;
      });
      group.name = `marketStory:${name}`;
      if (look.kind !== 'keyboard') group.scale.setScalar(WANT_SCALE);
      group.position.set(at.x, host.ground.y(at.x, at.z) + at.y, at.z);
      group.rotation.y = at.yaw;
      wants[name] = { key, group, y: group.position.y };
      fixed.add(group);
    }
  }

  // ---- her things ------------------------------------------------------------
  const shown = /** @type {Record<string, string>} */ ({}); // item id → where it was last put
  const itemMeshes = /** @type {Record<string, THREE.Object3D>} */ ({});
  const meshOf = (/** @type {string} */ id) => (itemMeshes[id] ??= local(`item:${id}`, () => itemMesh(id)));
  const ensure = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z) =>
    host.addItem({ id, kind: 'toy', label: LABELS[/** @type {keyof typeof LABELS} */ (id)], mesh: meshOf(id), x, z });
  // set down for looking at only (the story's own prompt picks it up), at a height
  function rest(/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
    ensure(id, x, z);
    items()?.showAt(full(id), x, z);
    const m = meshOf(id);
    m.position.set(x, y, z);
    return m;
  }
  function put(/** @type {MarketState} */ st, /** @type {string} */ id, /** @type {string} */ where) {
    if (where === 'basket') rest(id, BASKET.x, host.ground.y(BASKET.x, BASKET.z) + BASKET_Y, BASKET.z).rotation.set(0, 0.6, 0);
    else if (where === 'mouth') {
      ensure(id, BASKET.x, BASKET.z);
      items()?.take(full(id));
    } else if (KEY_IDS.includes(id)) {
      const at = keyAt(KEY_IDS.indexOf(id));
      rest(id, at.x, host.ground.y(at.x, at.z) + KEY_Y + 0.02, at.z).rotation.set(0, at.yaw, -Math.PI / 2, 'YXZ');
    } else if (id === 'flag') rest(id, FLAG_AT.x, FLAG_AT.y, FLAG_AT.z);
    else {
      const p = HOMES[/** @type {keyof typeof HOMES} */ (id)];
      ensure(id, p.x, p.z); // lying on the cobbles: the walk's own "pick up" offers it
      items()?.placeAt(full(id), p.x, p.z);
    }
  }
  // Puts every thing where the state says, and the one she holds into her mouth.
  function sync(/** @type {MarketState} */ st) {
    for (const id of ITEMS) {
      const where = placeOf(st, id);
      if (where === 'gone') {
        if (shown[id]) host.removeItem(id);
        delete shown[id];
        continue;
      }
      if (shown[id] === where) continue;
      if (where === 'mouth' && host.holding() === id) { shown[id] = where; continue; }
      if (shown[id] === 'mouth' && host.holding() === id) host.removeItem(id);
      put(st, id, where);
      shown[id] = where;
    }
    if (st.mouth && host.holding() !== st.mouth && !host.session.carry?.mouth.held) host.hold(st.mouth);
    showWants(st);
    if (st.flags & FLAG.BOARD_BUTCHER) hang('butcher');
    if (st.flags & FLAG.BOARD_CHEESE) hang('cheese');
  }

  // ---- what moves -------------------------------------------------------------
  let angle = 0.6, gust = -1, jiggle = 0, flying = /** @type {{ id: string, from: THREE.Vector3, t: number } | null} */ (null), clock = 0;
  function moveBoat(/** @type {number} */ dt, /** @type {MarketState} */ st, /** @type {boolean} */ held) {
    const fitted = (st.flags & FLAG.FITTED) !== 0;
    meshes.key.visible = fitted;
    meshes.mast.visible = (st.flags & FLAG.HOME) !== 0 || (fitted && gust >= 0 && gust < GUST_AFTER);
    if (fitted) {
      if (!host.reducedMotion) angle += dt * SAIL_W;
      boat.position.set(Math.sin(angle) * SAIL.r, SAIL.y + (host.reducedMotion ? 0 : Math.sin(clock * 2.1) * 0.012), Math.cos(angle) * SAIL.r);
      boat.rotation.set(0, angle, 0);
      pose(st.flags & FLAG.HOME ? 'wave' : 'stand');
      return;
    }
    // held up, keyhole to her, or lying at his knees
    const fx = Math.sin(BOY.yaw), fz = Math.cos(BOY.yaw);
    if (held) boat.position.set(BOY.x + fx * 0.45, host.ground.y(BOY.x, BOY.z) + 0.72, BOY.z + fz * 0.45);
    else boat.position.set(BOAT.x, host.ground.y(BOAT.x, BOAT.z), BOAT.z);
    boat.rotation.set(0, BOY.yaw, jiggle > 0 ? Math.sin(jiggle * 40) * 0.14 : 0);
    pose(held ? 'stand' : 'kneel');
  }
  function moveFlag(/** @type {MarketState} */ st) {
    const m = itemMeshes.flag;
    if (!m || gust < 0 || shown.flag !== 'home') return;
    if (gust < GUST_AFTER) { m.visible = false; return; }
    const k = Math.min(1, (gust - GUST_AFTER) / GUST_S);
    m.visible = true;
    m.position.set(boat.position.x + (FLAG_AT.x - boat.position.x) * k, boat.position.y + 0.5 + (FLAG_AT.y - boat.position.y - 0.5) * k + Math.sin(Math.PI * k) * 1.6,
      boat.position.z + (FLAG_AT.z - boat.position.z) * k);
    m.rotation.set(0, k < 1 ? k * 14 : 0, k < 1 ? Math.sin(k * 22) * 0.5 : 0);
    if (st && k >= 1) gust = -1;
  }
  function moveFlying(/** @type {number} */ dt) {
    if (!flying) return;
    flying.t += dt;
    const m = itemMeshes[flying.id];
    const k = Math.min(1, flying.t / FLY_S);
    if (!m || shown[flying.id] !== 'basket' || k >= 1) {
      if (m && shown[flying.id] === 'basket') m.position.set(BASKET.x, host.ground.y(BASKET.x, BASKET.z) + BASKET_Y, BASKET.z);
      flying = null;
      return;
    }
    const { from } = flying;
    m.position.set(from.x + (BASKET.x - from.x) * k, from.y + (BASKET_Y - from.y) * k + Math.sin(Math.PI * k) * 2.2, from.z + (BASKET.z - from.z) * k);
  }

  pose('kneel');

  return {
    sync,
    wants,
    boat,
    /** the wind-up key has just gone in: the boat sails, and its flag follows the wind */
    sail() { gust = host.reducedMotion ? -1 : 0; },
    get flagFlying() { return gust >= 0; },
    /** a wrong key: the boat shakes */
    shake() { jiggle = host.reducedMotion ? 0 : 0.6; },
    /** a thing the seller will not have goes through the air to the basket */
    fly(/** @type {string} */ id, /** @type {string} */ from) {
      if (host.reducedMotion) return;
      const p = shelfAt(from, 0, 0.9);
      flying = { id, from: new THREE.Vector3(p.x, p.y, p.z), t: 0 };
    },
    /** a stallholder's broken thing, lifted and let droop (k 0..1..0) */
    lift(/** @type {string} */ name, /** @type {number} */ k) {
      const w = wants[name];
      if (!w) return;
      w.group.position.y = w.y + 0.22 * k;
      w.group.rotation.z = 0.25 * k;
    },
    update(/** @type {number} */ dt, /** @type {MarketState} */ st, /** @type {boolean} */ held) {
      clock += dt;
      if (gust >= 0) gust += dt;
      if (jiggle > 0) jiggle = Math.max(0, jiggle - dt);
      moveBoat(dt, st, held);
      moveFlag(st);
      moveFlying(dt);
      // what is broken moves: the apron flaps, the block rocks
      const apron = wants.apron, block = wants.block;
      if (apron && !host.reducedMotion) apron.group.rotation.x = apron.key.endsWith('true') ? 0 : -0.22 - 0.2 * Math.sin(clock * 3.1);
      if (block && !host.reducedMotion) block.group.children[0].rotation.z = block.key.endsWith('true') ? 0 : 0.11 * Math.sign(Math.sin(clock * 2.6));
    },
    dispose() {
      kit?.dispose(); // the boy's geometries and the people's material
    },
  };
}
