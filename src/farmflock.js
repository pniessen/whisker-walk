// Appletree Farm's hens and chicks (split out of farmsim.js, review F): the hens'
// flutter, and the four chicks that follow a calm cat in a line.
import { HEN, CHICK, clamp, dist, turnToward, inRect, clearance, pushOut, inWater, stepToward, heading, lineSpot } from './farmsimcore.js';

/** @typedef {{ x: number, z: number }} FlockPt */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} FlockRect */
/** @typedef {{ id: string, type: string, x: number, z: number, y: number, yaw: number, home: FlockPt, zone: FlockRect | null, mode: string, timer: number, target: FlockPt | null, flutter: { x0: number, z0: number, x1: number, z1: number, t: number } | null, walked: number, moving: boolean, stuck?: number }} Hen */
/** @typedef {{ id: string, type: string, hen: Hen, x: number, z: number, y: number, yaw: number, mode: string, following: boolean, order: number, tired: number, waitT: number, slot: { a: number, r: number, t: number }, placed: FlockPt | null, coop: { x0: number, z0: number, t: number } | null, hidden: boolean, scatter: { x0: number, z0: number, x1: number, z1: number, t: number } | null, walked: number, moving: boolean, wasFollowing?: boolean }} Chick */
/** @typedef {{ x: number, z: number, running?: boolean, perched?: boolean, inWater?: boolean, fx?: number, fz?: number }} FlockCat */
/** @typedef {{ A: { henRun: FlockRect, coopDoor: FlockPt, coop: FlockPt, yard: FlockPt }, rng: () => number, between: (a: number, b: number) => number, colliders: Parameters<typeof clearance>[0], bounds: FlockRect, waters: Parameters<typeof inWater>[0], events: { type: string, id: string }[], catTrail: Parameters<typeof lineSpot>[0] }} FlockDeps */

/** @param {FlockDeps} deps */
export function createFlock({ A, rng, between, colliders, bounds, waters, events, catTrail }) {
  /** @param {string} id @param {number} x @param {number} z @param {FlockRect | null} [zone] @returns {Hen} */
  function makeHen(id, x, z, zone = null) {
    return {
      id, type: 'hen', x, z, y: 0, yaw: rng() * Math.PI * 2, home: { x, z }, zone,
      mode: 'peck', timer: between(1, 5), target: null, flutter: null, walked: 0, moving: false,
    };
  }
  const run = A.henRun;
  const hens = [
    // the mother hen, on the grass outside the run's gateway
    makeHen('hen-1', A.coopDoor.x + 3.6, A.coopDoor.z - 0.6, { minX: run.maxX + 0.3, maxX: run.maxX + 5, minZ: run.minZ, maxZ: run.maxZ }),
    makeHen('hen-2', run.minX + 5, run.minZ + 1.6, run),
    makeHen('hen-3', run.maxX - 2, run.maxZ - 2, run),
    makeHen('hen-4', A.yard.x - 5.5, A.yard.z - 3.5),
    makeHen('hen-5', A.yard.x + 4.5, A.yard.z - 5.5),
  ];
  for (const h of hens) pushOut(h.home, colliders, 0.6);
  /** @param {FlockPt} p @param {number} [inset] */
  const inBounds = (p, inset = 0.5) => { p.x = clamp(p.x, bounds.minX + inset, bounds.maxX - inset); p.z = clamp(p.z, bounds.minZ + inset, bounds.maxZ - inset); return p; };

  /** @param {Hen} h @param {number} dt @param {FlockCat} cat */
  function stepHen(h, dt, cat) {
    h.moving = false;
    if (h.mode === 'flutter') {
      const f = /** @type {NonNullable<Hen['flutter']>} */ (h.flutter);
      f.t += dt / HEN.FLUTTER_TIME;
      const u = Math.min(1, f.t);
      h.x = f.x0 + (f.x1 - f.x0) * u;
      h.z = f.z0 + (f.z1 - f.z0) * u;
      h.y = 4 * HEN.FLUTTER_HOP * u * (1 - u);
      if (u >= 1) { h.y = 0; h.flutter = null; h.mode = 'peck'; h.timer = between(1, 3); }
      return;
    }
    const d = dist(cat, h);
    if (cat.running && !cat.perched && d < HEN.NOTICE) {
      // aside: away from the cat, and out of the line she is running along
      let ax = d > 1e-3 ? (h.x - cat.x) / d : 1;
      let az = d > 1e-3 ? (h.z - cat.z) / d : 0;
      const side = (cat.fx ?? 0) * az - (cat.fz ?? 0) * ax >= 0 ? 1 : -1;
      ax += -(cat.fz ?? 0) * side * 0.9;
      az += (cat.fx ?? 0) * side * 0.9;
      const n = Math.hypot(ax, az) || 1;
      const far = between(HEN.FLUTTER_MIN, HEN.FLUTTER_MAX);
      const to = inBounds(pushOut({ x: h.x + (ax / n) * far, z: h.z + (az / n) * far }, colliders, 0.35));
      // a hen of the run stays inside its wire
      if (h.zone === run) { to.x = clamp(to.x, run.minX + 0.3, run.maxX - 0.3); to.z = clamp(to.z, run.minZ + 0.3, run.maxZ - 0.3); pushOut(to, colliders, 0.35); }
      if (inWater(waters, to.x, to.z, 0.3)) { to.x = h.x; to.z = h.z; }
      h.flutter = { x0: h.x, z0: h.z, x1: to.x, z1: to.z, t: 0 };
      h.mode = 'flutter';
      h.yaw = heading(to.x - h.x, to.z - h.z);
      events.push({ type: 'cluck', id: h.id });
      return;
    }
    if (h.mode === 'peck') {
      h.timer -= dt;
      if (h.timer > 0) return;
      for (let i = 0; i < 8; i++) {
        const a = rng() * Math.PI * 2;
        const r = between(0.6, HEN.HOME_R);
        const p = { x: h.home.x + Math.sin(a) * r, z: h.home.z + Math.cos(a) * r };
        if (h.zone && !inRect(h.zone, p.x, p.z, 0.5)) continue;
        if (clearance(colliders, p.x, p.z) < 0.5 || inWater(waters, p.x, p.z, 0.5)) continue;
        h.target = p;
        h.mode = 'stroll';
        return;
      }
      h.timer = 1;
      return;
    }
    // stroll
    const goal = /** @type {FlockPt} */ (h.target);
    const before = { x: h.x, z: h.z };
    h.yaw = turnToward(h.yaw, heading(goal.x - h.x, goal.z - h.z), 5 * dt);
    const left = stepToward(h, goal.x, goal.z, HEN.STROLL * dt);
    pushOut(h, colliders, 0.35);
    h.walked += dist(before, h);
    h.moving = true;
    h.stuck = (h.stuck ?? 0) + dt;
    if (left < 0.08 || h.stuck > 14) { h.mode = 'peck'; h.timer = between(2, 6); h.stuck = 0; }
  }

  const coop = { x: A.coopDoor.x, z: A.coopDoor.z };
  // The coop's own doorway, at the top of the ramp (step 3: a chick hops in).
  const coopIn = { x: A.coop.x + (A.coopDoor.x - A.coop.x) * 0.45, z: A.coop.z + (A.coopDoor.z - A.coop.z) * 0.45, y: 0.5 };
  /** @param {number} i @param {Hen} hen @returns {Chick} */
  function makeChick(i, hen) {
    const a = (i / 4) * Math.PI * 2;
    return {
      id: `chick-${i + 1}`, type: 'chick', hen,
      x: hen.x + Math.sin(a) * 0.6, z: hen.z + Math.cos(a) * 0.6, y: 0, yaw: a,
      mode: 'home', following: false, order: -1, tired: 0, waitT: 0, slot: { a, r: 0.6, t: between(2, 5) },
      placed: null,   // step 3: { x, z } where a lost chick waits to be found
      coop: null,     // step 3: the hop up the ramp and in at the coop's door
      hidden: false,  // step 3: inside the coop
      scatter: null, walked: 0, moving: false,
    };
  }
  const chicks = [0, 1, 2, 3].map((i) => makeChick(i, hens[0]));
  const lineOrder = () => chicks.filter((c) => c.following).length;
  /** @param {Chick} c @returns {FlockPt & { home?: FlockPt }} */
  const chickHome = (c) => c.placed ?? c.hen;

  /** @param {Chick} c @param {number} tx @param {number} tz @param {number} speed @param {number} dt */
  function moveChick(c, tx, tz, speed, dt) {
    const before = { x: c.x, z: c.z };
    const left = stepToward(c, tx, tz, speed * dt);
    pushOut(c, colliders, 0.25);
    const moved = dist(before, c);
    if (moved > 1e-4) { c.yaw = turnToward(c.yaw, heading(c.x - before.x, c.z - before.z), 12 * dt); c.moving = true; c.walked += moved; }
    return left;
  }
  /** @param {Chick} c @param {number} dt @param {FlockCat} cat */
  function stepChick(c, dt, cat) {
    c.moving = false;
    if (c.hidden) return;
    if (c.coop) {
      // up the ramp and in at the door
      const h = c.coop;
      h.t += dt / CHICK.COOP_HOP;
      const u = Math.min(1, h.t);
      c.x = h.x0 + (coopIn.x - h.x0) * u;
      c.z = h.z0 + (coopIn.z - h.z0) * u;
      c.y = coopIn.y * u + 4 * 0.12 * u * (1 - u);
      c.yaw = heading(coopIn.x - h.x0, coopIn.z - h.z0);
      c.moving = true;
      if (u >= 1) { c.coop = null; c.hidden = true; c.y = 0; }
      return;
    }
    if (c.tired > 0) c.tired -= dt;
    const d = dist(cat, c);
    const calm = !cat.running && !cat.inWater && !cat.perched;
    if (c.mode === 'scatter') {
      const s = /** @type {NonNullable<Chick['scatter']>} */ (c.scatter);
      s.t += dt / CHICK.SCATTER_TIME;
      const u = Math.min(1, s.t);
      c.x = s.x0 + (s.x1 - s.x0) * u;
      c.z = s.z0 + (s.z1 - s.z0) * u;
      c.y = 4 * 0.12 * u * (1 - u);
      c.moving = true;
      if (u >= 1) { c.y = 0; c.scatter = null; c.mode = 'wait'; c.waitT = 0; }
      return;
    }
    if (cat.running && !cat.perched && d < CHICK.SCATTER_RANGE) {
      // a short dash away, then it stops and looks
      let ax = d > 1e-3 ? (c.x - cat.x) / d : Math.sin(c.yaw);
      let az = d > 1e-3 ? (c.z - cat.z) / d : Math.cos(c.yaw);
      // never driven off: a chick already a few steps from home dashes back toward it
      const mum = chickHome(c);
      const fromHome = dist(c, mum);
      if (fromHome > 3) { ax = (mum.x - c.x) / fromHome; az = (mum.z - c.z) / fromHome; }
      const to = inBounds(pushOut({ x: c.x + ax * CHICK.SCATTER_DIST, z: c.z + az * CHICK.SCATTER_DIST }, colliders, 0.25));
      if (inWater(waters, to.x, to.z, 0.2)) { to.x = c.x; to.z = c.z; }
      c.scatter = { x0: c.x, z0: c.z, x1: to.x, z1: to.z, t: 0 };
      c.mode = 'scatter';
      c.wasFollowing = c.following;
      c.following = false;
      c.yaw = heading(ax, az);
      events.push({ type: 'peep', id: c.id });
      return;
    }
    if (c.mode === 'wait') {
      // regroup: back into the line behind a calm cat, or home to the hen
      c.waitT += dt;
      if (calm && c.wasFollowing && d < CHICK.LOSE) { c.mode = 'follow'; c.order = lineOrder(); c.following = true; return; }
      if (c.waitT > 4 || !c.wasFollowing) { c.mode = 'home'; c.wasFollowing = false; }
      return;
    }
    if (c.mode === 'follow') {
      // never a runner, a swimmer or a cat up on something: it waits
      if (!calm) {
        if (cat.running) { c.following = false; c.wasFollowing = true; c.mode = 'wait'; c.waitT = 0; }
        return;
      }
      const home = chickHome(c);
      if (d > CHICK.LOSE || (!c.placed && dist(c, home.home ?? home) > CHICK.LEASH)) {
        c.following = false; c.mode = 'home'; c.tired = CHICK.TIRED;
        return;
      }
      const t = lineSpot(catTrail, cat, CHICK.FIRST + CHICK.GAP * Math.max(0, c.order), c);
      if (inWater(waters, t.x, t.z, 0.2)) return;
      if (Math.hypot(t.x - c.x, t.z - c.z) > 0.06) moveChick(c, t.x, t.z, CHICK.SPEED, dt);
      return;
    }
    // home: by the hen (or waiting where it was put), until a calm cat comes by
    if (calm && c.tired <= 0 && d < CHICK.NOTICE) {
      c.mode = 'follow'; c.order = lineOrder(); c.following = true;
      events.push({ type: 'chick-follow', id: c.id });
      return;
    }
    const home = chickHome(c);
    c.slot.t -= dt;
    if (c.slot.t <= 0) { c.slot = { a: rng() * Math.PI * 2, r: between(0.35, CHICK.HOME_R), t: between(2, 6) }; }
    const r = c.placed ? Math.min(0.3, c.slot.r) : c.slot.r;
    const tx = home.x + Math.sin(c.slot.a) * r;
    const tz = home.z + Math.cos(c.slot.a) * r;
    const far = Math.hypot(tx - c.x, tz - c.z);
    if (far > 0.12) moveChick(c, tx, tz, far > 2.5 ? CHICK.SPEED * 0.6 : CHICK.TODDLE, dt);
  }

  // ---- step 3's hooks (spread into the sim's API) ----
  const hooks = {
    // Chicks: put one somewhere to be found (it waits there and follows a calm
    // cat any distance); ask whether it has been walked to the coop; send it
    // back to its hen.
    /** @param {string} id @param {number} x @param {number} z */
    placeChick(id, x, z) {
      const c = chicks.find((k) => k.id === id);
      if (!c) return null;
      c.placed = { x, z };
      c.x = x; c.z = z; c.mode = 'home'; c.following = false; c.wasFollowing = false; c.tired = 0;
      return c;
    },
    /** @param {string} id */
    chickAtCoop(id) {
      const c = chicks.find((k) => k.id === id);
      return !!c && dist(c, coop) <= CHICK.COOP_R;
    },
    /** @param {string} id */
    homeChick(id) {
      const c = chicks.find((k) => k.id === id);
      if (!c) return;
      // out of the coop again, at the foot of the ramp
      if (c.hidden || c.coop) { c.x = coop.x; c.z = coop.z; c.y = 0; }
      c.hidden = false; c.coop = null;
      c.placed = null; c.following = false; c.wasFollowing = false; c.mode = 'home'; c.tired = CHICK.TIRED;
    },
    // Step 3: a chick at the coop hops up the ramp and in, and is out of sight
    // until homeChick. The line behind the cat closes up.
    /** @param {string} id */
    coopChick(id) {
      const c = chicks.find((k) => k.id === id);
      if (!c || c.hidden || c.coop) return false;
      for (const o of chicks) if (o !== c && o.following && o.order > c.order) o.order -= 1;
      c.following = false; c.wasFollowing = false; c.mode = 'home'; c.scatter = null; c.order = -1;
      c.coop = { x0: c.x, z0: c.z, t: 0 };
      return true;
    },
    coop,
    coopIn,
  };
  return { hens, chicks, stepHen, stepChick, hooks };
}
