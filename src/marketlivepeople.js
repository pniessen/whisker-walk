// The Market Square's life: the stallholders made and placed, and the stall
// records the rest of the life reads. Split out of marketlive.js's
// createMarketLive (engineering review F); the behaviour is the same.
import * as THREE from 'three';
import { STALL_TIMES, stallOffsets } from './marketrules.js';
import { STALLS, TREAT_STALLS, fromStall, toStall, stallById } from './world/marketplan.js';
import { createBubbleTexture, buildBroom } from './world/marketparts.js';
import { withLocalUuids } from './world/localuuids.js';
import { treatItemId } from './marketnone.js';
import { MARKET_LOOK } from './marketliveshow.js';

const HAND = Object.freeze({ x: 0, y: -0.5, z: 0 }); // a figure with no `hand`: half a metre down the arm

/**
 * Makes the figures, bubbles and brooms, and the stall records. Throws (leaving nothing behind) if the area lacks a spot.
 */
export function buildPeople(E, o) {
  const { scene, area, gy } = E;
  const { seed, figure, people, lodNear } = o;
  const offsets = stallOffsets(seed);
  const spots = area.keepers ?? {};

  const keepers = {};
  const groups = [];
  const made = {};      // per stall with a stallholder: { k, yaw, rest, phi, bubble, base }
  const treatRows = []; // the guarded stalls: made[id] and its StallLive and offset
  const serveRows = []; // the serve-only stalls: made[id]
  const owned = { figures: /** @type {ReturnType<typeof figure>[]} */ ([]), brooms: /** @type {THREE.Object3D[]} */ ([]), bubbles: /** @type {THREE.Sprite[]} */ ([]), material: /** @type {THREE.SpriteMaterial | null} */ (null), texture: /** @type {THREE.DataTexture | null} */ (null) };

  // Every stall with a stallholder needs its spot, and every guarded one its
  // roof top (the bubble's height): checked before anything is added.
  for (const s of STALLS) {
    if (!s.keeper) continue;
    if (!spots[s.id]) throw new Error(`createMarketLive: the area has no keeper spot for the '${s.id}' stall`);
    if (TREAT_STALLS.includes(s.id) && !Number.isFinite(spots[s.id].roof)) {
      throw new Error(`createMarketLive: the area's keeper spot for the '${s.id}' stall has no roof height`);
    }
  }

  try {
    withLocalUuids('market-live', makePeople);
  } catch (err) {
    freeAll(); // a figure that throws half way leaves nothing behind
    throw err;
  }

  function makePeople() {
    const texture = createBubbleTexture();
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    owned.texture = texture;
    owned.material = material;
    STALLS.forEach((s, i) => {
      if (!s.keeper) return;
      const spot = spots[s.id];
      const k = figure({ x: spot.x, y: gy(spot.x, spot.z), z: spot.z, yaw: spot.yaw, people, trade: s.id, ...(lodNear ? { lodNear } : {}) });
      owned.figures.push(k);
      k.group.position.set(spot.x, gy(spot.x, spot.z), spot.z);
      k.group.rotation.y = spot.yaw;
      k.group.name = `marketKeeper:${s.id}`;
      k.group.userData.keeper = s.id;
      scene.add(k.group);
      groups.push(k.group);
      // the arm's rest, and each stallholder's sway on a beat of its own
      const row = { k, yaw: spot.yaw, rest: k.arm.rotation.z, phi: i * 1.37, bubble: /** @type {THREE.Sprite | null} */ (null), base: 0 };
      made[s.id] = row;
      spot.live = { person: k.person, group: k.group, row }; // beauty pass 10: a read-only handle for the square's life (world/marketrhythm.js waves with the free left arm)
      if (!TREAT_STALLS.includes(s.id)) {
        keepers[s.id] = { group: k.group, arm: k.arm, bubble: null, broom: null };
        serveRows.push(row);
        return;
      }
      // the broom, in the hand, hidden until a shoo (Task 12 swings it)
      const broom = buildBroom();
      owned.brooms.push(broom);
      broom.name = `marketBroom:${s.id}`;
      const hand = k.hand ?? HAND;
      broom.position.set(hand.x, hand.y, hand.z);
      broom.visible = false;
      k.arm.add(broom);
      // the bubble: a little in front of the stallholder, above the stall's
      // roof and sign (a cat's camera looks up past the sign's top edge to
      // it), or over the stallholder's crown if that were higher
      const bubble = new THREE.Sprite(material);
      bubble.name = `marketBubble:${s.id}`;
      bubble.scale.set(MARKET_LOOK.BUBBLE_W, MARKET_LOOK.BUBBLE_W, 1);
      bubble.renderOrder = MARKET_LOOK.BUBBLE_ORDER;
      const kl = toStall(s, spot.x, spot.z);
      const at = fromStall(s, kl.lx, kl.lz + MARKET_LOOK.BUBBLE_FORWARD);
      const feet = k.group.position.y;
      const roof = gy(at.x, at.z) + spot.roof;
      const base = Math.max(roof, feet + k.headY) + MARKET_LOOK.BUBBLE_UP;
      bubble.position.set(at.x, base, at.z);
      bubble.visible = false;
      bubble.userData.noCast = true;
      owned.bubbles.push(bubble);
      scene.add(bubble);
      row.bubble = bubble;
      row.base = base;
      keepers[s.id] = { group: k.group, arm: k.arm, bubble, broom };
    });
  }

  // takes out and frees everything made so far (dispose, and a failed creation)
  function freeAll() {
    for (const broom of owned.brooms) {
      broom.removeFromParent();
      broom.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
    }
    for (const id of Object.keys(spots)) if (spots[id]) delete spots[id].live;
    for (const k of owned.figures) { k.group.removeFromParent(); k.dispose(); }
    for (const b of owned.bubbles) b.removeFromParent();
    owned.material?.dispose();
    owned.texture?.dispose();
    owned.brooms.length = 0;
    owned.figures.length = 0;
    owned.bubbles.length = 0;
    groups.length = 0;
  }

  const stalls = [];
  const rowById = {}; // guarded stall id → its row (the café has none)
  for (const id of TREAT_STALLS) {
    const st = {
      id, itemId: treatItemId(id), phase: 'serve', watching: true, bubble: false, cooing: null,
      shooT: 0, treatOut: true, refillT: 0, facing: 0,
      look: { phase: 'serve', k: 0, watching: true, bubble: false, facing: 0, cooing: false },
    };
    stalls.push(st);
    if (!made[id]) continue;
    const row = {
      ...made[id], st, offset: offsets[id], serveS: STALL_TIMES[id].serve, plan: stallById(id), i: treatRows.length,
      // the sneak's own state (Task 12), all reused frame to frame
      coo: { who: null, t: 0 }, cooRec: null, graceT: 0, graceWho: null, restT: 0, backT: 0,
      shownYaw: made[id].yaw, held: made[id].yaw, chasing: false, armR: 0,
    };
    treatRows.push(row);
    if (spots[id]?.live) spots[id].live.row = row; // beauty pass 11: the square's life reads this row's st (bubble, cooing, shoo) so a stallholder who is busy with her does not also wave
    rowById[id] = row;
  }
  stalls.push({
    id: 'cafe', itemId: treatItemId('cafe'), phase: null, watching: false, bubble: false, cooing: null,
    shooT: 0, treatOut: true, refillT: 0, facing: 0, look: null,
  });
  const stallLive = {};
  for (const st of stalls) stallLive[st.id] = st;
  const plans = {};
  for (const st of stalls) plans[st.id] = stallById(st.id);

  // the broom's length, grip to the tip of its head (its own drawing's lowest point)
  for (const r of treatRows) {
    let low = 0;
    keepers[r.st.id].broom.traverse((m) => {
      if (!m.isMesh) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      low = Math.min(low, m.position.y + m.geometry.boundingBox.min.y);
    });
    r.broomLen = -low;
  }
  return { keepers, groups, owned, serveRows, treatRows, rowById, stalls, stallLive, plans, freeAll };
}
