// =============================================================================
// THE REEF, THE TWO MOUNTS ON A WALK (milestone R12). The Sea Scooter and the yellow Diving Saucer wait on their racks beside the Sunken Boat. Walk up and press
// the action button: "Hop on". She sits on the mount (the walk's sit pose, swimming: no new cat triangles) and the stick steers it with world/reefride.js (R11,
// the pure sim); the kick button rises (let go and it settles to its own cruising height); the action button again, anywhere, is "Hop off", onto free ground
// beside it. Nothing here reads or writes the save but one journal count (the first ride of a walk on each mount, as a seal's page counts a sighting).
//
// HOW IT HOOKS IN (the Moon's way, moonroverlive.js): the walk gives an area life no player and no stick, so on its first frame the life swaps the walk's
// `session.fair` (NO_FAIR in the Reef) for a copy with its own update (after the player), late (after the cat is posed), jump, pawKind and groundSpot, puts the
// walk's `session.perched` on the seat record (pose 'requestPet', speedFactor 0 by the perch, `perchHold` every frame so a pushed stick does not take her off,
// `swim: true` so game/avatar.js draws the swim pose), sets the player's perchY to the seat's height (which also turns the Reef's float off: player.js), and
// carries the camera in the late step.
//
// NEVER STUCK: the sim cannot leave a mount in a collider, a keepOut rectangle (the Sealab's footprint, the galleon's) or out of the bounds, and "Hop off" is one
// press, anywhere, onto free ground (dismountSpot). A walk that ends while she rides sets her down the same way (dispose, and groundSpot for the saved walk).
// Parked, each mount is a small collider in the live list (a cat walks round it); while she rides it, it is none.
// CO-WALK: the seat field of the walk's state carries `session.fair.riding = { id: 'reef-scooter' | 'reef-saucer' }` (src/remotecats.js liftForState): a partner
// sees her lifted to the mount's height and moving as a swimmer does; the Reef has no seatById, so the mount is not drawn on the partner's side (later).
// Reduced motion: the propeller, the bob and the bubble trail are still. The lower rungs draw no bubble trail. Draws no random number and reads no clock.
// =============================================================================

import { phrase } from '../clanphrases.js';
import { RIDES, RIDE, createRide, stepRide, dismountSpot } from './reefride.js';
import { RACKS, RACK_IDS as RACK_KEYS, REST, rideKeepOut } from './reefrideplan.js';
import './reefridewords.js';
import { createRideLeap, createCameraHandback } from '../game/rideleap.js';

export const SEAT_FRAME = Object.freeze({ camOut: 0.4, camUp: 0.45, camEase: 2.4, lead: 1.2 });
export const TRAIL = Object.freeze({ max: 16, low: 8, every: 0.1, ttl: 1.2, size: 0.16 });
const LOOK_Y = 0.54;
/** @typedef {keyof typeof RACKS} Id */
/** @typedef {ReturnType<typeof createRide>} Sim */
/** @typedef {{ perched?: unknown, perchHold?: unknown, leaping?: boolean, idleTime?: number, fair?: { riding?: object | null } | null, cat?: import('three').Object3D }} Session */
/** @typedef {{ perchY?: number, floatY?: number, inputActive?: boolean, kickHeld?: boolean, clearFloat?: () => void, inputDirection: () => { x: number, z: number } }} RidePlayer */
const RACK_IDS = /** @type {Id[]} */ (RACK_KEYS);

/** Where the seat of a mount is, over the ground plan. @param {Sim} sim @param {{ x: number, z: number }} out */
function seatWorld(sim, out) {
  const s = RIDES[/** @type {Id} */ (sim.kind)].seatsAt[0];
  const c = Math.cos(sim.yaw);
  const n = Math.sin(sim.yaw);
  out.x = sim.x + s.x * c + s.z * n;
  out.z = sim.z - s.x * n + s.z * c;
  return out;
}

/** Put the cat on the seat of the mount she rides: the walk's seat record, her perchY and where she is drawn.
 * @param {{ x: number, z: number, y: number, yaw: number }} rec @param {Sim} sim @param {(x: number, z: number) => number} floorY @param {import('three').Object3D} cat @param {RidePlayer} player @param {Session} session */
function seatCat(rec, sim, floorY, cat, player, session) {
  const seat = RIDES[/** @type {Id} */ (sim.kind)].seatsAt[0];
  seatWorld(sim, rec); // rec.x, rec.z
  const y = sim.y + seat.y;
  rec.y = Math.max(0.05, y - floorY(rec.x, rec.z)); // never 0: perchY 0 would turn the float and the collider push back on
  rec.yaw = sim.yaw + Math.PI;
  session.perched = rec;
  session.perchHold = rec;
  player.perchY = rec.y;
  cat.position.set(rec.x, floorY(rec.x, rec.z) + rec.y, rec.z);
  cat.rotation.y = sim.yaw + Math.PI;
  session.idleTime = 0;
}

/** The two mounts themselves: their sims, the parked colliders, and where each one is drawn. Parks both at once.
 * @param {{ scene: import('three').Scene, reefY: (x: number, z: number) => number, colliders: object[], reducedMotion: boolean }} o */
function createMounts({ scene, reefY, colliders, reducedMotion }) {
  /** @param {string} n */
  const get = (n) => scene.getObjectByName(n) ?? null;
  const bodies = /** @type {Record<Id, import('three').Object3D | null>} */ ({});
  const prop = get('ride:scooter:prop');
  const legs = get('ride:saucer:legs'); // the saucer's landing gear: telescoped up into the hull while she rides, down when it is parked
  let gear = 1; // 1 down, 0 folded: a short smooth motion (about a third of a second each way), kept under reduced motion too (it is a change of state, not a decoration)
  const sims = /** @type {Record<Id, Sim>} */ ({});
  const parkCol = /** @type {Record<Id, { x: number, z: number, r: number, ride: Id }>} */ ({});
  for (const id of RACK_IDS) {
    const r = RACKS[id];
    bodies[id] = get(`ride:${id}`);
    sims[id] = createRide(id, r.x, r.z, r.yaw, reefY(r.x, r.z));
    sims[id].y = reefY(r.x, r.z) + REST[id];
    parkCol[id] = { x: r.x, z: r.z, r: r.park, ride: id };
  }
  /** @param {Id} id @param {boolean} on */
  const setParked = (id, on) => {
    const i = colliders.indexOf(parkCol[id]);
    if (on) {
      parkCol[id].x = sims[id].x;
      parkCol[id].z = sims[id].z;
      if (i < 0 && Object.isExtensible(colliders)) colliders.push(parkCol[id]);
    } else if (i >= 0) colliders.splice(i, 1);
  };
  for (const id of RACK_IDS) setParked(id, true);

  /** @param {number} dt @param {number} t @param {Id | null} ridden the mount she is on */
  function place(dt, t, ridden) {
    for (const id of RACK_IDS) {
      const sim = sims[id];
      const g = bodies[id];
      if (ridden !== id) {
        // parked: eases down to its resting height over the seabed there
        const want = reefY(sim.x, sim.z) + REST[id];
        const k = reducedMotion ? 1 : Math.min(1, dt * 3);
        sim.y += (want - sim.y) * k;
        sim.speed = 0;
      }
      if (!g) continue;
      const bob = !reducedMotion && ridden === id ? 0.04 * Math.sin(t * 2.2) : 0;
      g.position.set(sim.x, sim.y + bob, sim.z);
      g.rotation.y = sim.yaw;
    }
    gear += ((ridden === 'saucer' ? 0 : 1) - gear) * Math.min(1, Math.max(0, dt) * 5);
    if (Math.abs(gear - (ridden === 'saucer' ? 0 : 1)) < 0.002) gear = ridden === 'saucer' ? 0 : 1;
    if (legs) legs.scale.y = 0.02 + 0.98 * gear * gear * (3 - 2 * gear);
    if (prop && !reducedMotion) prop.rotation.z += (ridden === 'scooter' ? 9 + sims.scooter.speed * 3 : 0.6) * dt;
  }

  return { sims, setParked, place };
}

/** The bubble trail: a few tiny pale blobs (small meshes sharing one geometry and one material; none when `max` is 0).
 * @param {typeof import('three')} THREE @param {import('three').Scene} scene @param {number} max */
function createTrail(THREE, scene, max) {
  const pool = /** @type {{ age: number, mesh: import('three').Mesh }[]} */ ([]);
  if (max > 0) {
    const geo = new THREE.SphereGeometry(0.5, 6, 4);
    const mat = new THREE.MeshBasicMaterial({ color: 0xcfefff });
    for (let i = 0; i < max; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.name = 'ride:bubble';
      m.visible = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.frustumCulled = false;
      m.userData.noMerge = true;
      m.userData.noCast = true;
      m.userData.noContactShadow = true;
      scene.add(m);
      pool.push({ age: TRAIL.ttl, mesh: m });
    }
  }
  let puffClock = 0;
  let puffNext = 0;
  return {
    /** @param {number} dt @param {Sim | null} sim the ridden mount's */
    step(dt, sim) {
      if (!pool.length) return;
      puffClock += dt;
      if (sim && sim.speed > 1.2 && puffClock >= puffNext) {
        puffNext = puffClock + TRAIL.every;
        const slot = pool.reduce((best, p, i) => (p.age > pool[best].age ? i : best), 0);
        const p = pool[slot];
        const back = sim.kind === 'saucer' ? 1.5 : 1.0;
        p.age = 0;
        p.mesh.position.set(sim.x - Math.sin(sim.yaw) * back, sim.y - 0.1, sim.z - Math.cos(sim.yaw) * back);
      }
      for (const p of pool) {
        p.age += dt;
        const u = p.age / TRAIL.ttl;
        p.mesh.visible = u < 1;
        if (u < 1) {
          p.mesh.position.y += 0.5 * dt;
          p.mesh.scale.setScalar(TRAIL.size * (1 - u * 0.6) * (0.4 + 0.6 * Math.min(1, u * 6)));
        }
      }
    },
    dispose() {
      for (const p of pool) scene.remove(p.mesh);
      if (pool.length) { pool[0].mesh.geometry.dispose(); /** @type {import('three').Material} */ (pool[0].mesh.material).dispose(); }
    },
  };
}

/** The ride's camera: carried with the cat, framed a little wider, and given back gently once she is off. @param {(x: number, z: number) => number} floorY */
function createRideCamera(floorY) {
  let camera = /** @type {import('three').Camera | null} */ (null);
  let camW = 0;
  const handback = createCameraHandback(); // the ride's framing, given back gently once she is off

  /** @param {{ x: number, y: number, z: number }} c @param {Sim} sim */
  function applyCamera(c, sim) {
    if (!camera || !c) return;
    const vx = camera.position.x - c.x;
    const vy = camera.position.y - c.y;
    const vz = camera.position.z - c.z;
    const out = 1 + SEAT_FRAME.camOut * camW;
    camera.position.set(c.x + vx * out, c.y + vy * out + SEAT_FRAME.camUp * camW, c.z + vz * out);
    const floor = floorY(camera.position.x, camera.position.z) + 0.7;
    if (camera.position.y < floor) camera.position.y = floor;
    const lead = SEAT_FRAME.lead * camW * Math.min(1, sim.speed / RIDES[/** @type {Id} */ (sim.kind)].maxSpeed);
    camera.lookAt(c.x + Math.sin(sim.yaw) * lead, c.y + LOOK_Y, c.z + Math.cos(sim.yaw) * lead);
  }

  return {
    get w() { return camW; },
    /** @param {import('three').Camera | null | undefined} cam */
    use(cam) { camera = cam ?? camera; },
    /** A frame of riding. @param {number} dt @param {import('three').Object3D} cat @param {{ x: number, y: number, z: number }} before where the cat was @param {Sim} sim */
    follow(dt, cat, before, sim) {
      if (!camera) return;
      camera.position.set(camera.position.x + cat.position.x - before.x, camera.position.y + cat.position.y - before.y, camera.position.z + cat.position.z - before.z);
      camW += (1 - camW) * Math.min(1, dt * SEAT_FRAME.camEase);
      applyCamera(cat.position, sim);
      handback.keep(camera, cat.position, camW);
    },
    /** A frame after she is off. @param {number} dt @param {import('three').Object3D} cat */
    release(dt, cat) {
      if (!(camW > 0)) return;
      camW = Math.max(0, camW - dt * SEAT_FRAME.camEase * (camW + 0.3));
      if (camW < 0.004) camW = 0;
      handback.ease(camera, cat.position, camW);
    },
  };
}

/** The nearest mount whose rack reach she is inside, or null. @param {{ x: number, z: number }} at @param {Record<Id, Sim>} sims */
function nearestMount(at, sims) {
  let best = /** @type {Id | null} */ (null);
  let bestD = Infinity;
  for (const id of RACK_IDS) {
    const d = Math.hypot(at.x - sims[id].x, at.z - sims[id].z);
    if (d < RACKS[id].reach && d < bestD) { best = id; bestD = d; }
  }
  return best;
}

// createRideLive(ctx) -> { promptAt, interact, update, hooks, install, state, dispose }
// ctx: { THREE, scene, reefY, ground, colliders (the walk's live list), keepOut (extra rectangles), player, reducedMotion, tier, say, progression, bounds }
/** @param {{ THREE: typeof import('three'), scene: import('three').Scene, reefY: (x: number, z: number) => number, ground?: unknown, colliders?: object[], keepOut?: { minX: number, maxX: number, minZ: number, maxZ: number }[], player?: RidePlayer | null, reducedMotion?: boolean, tier?: { name?: string, rung?: number, shadows?: boolean }, say?: (s: string) => void, progression?: { recordSighting?: (page: string) => void }, bounds?: object }} ctx */
export function createRideLive(ctx) {
  const { THREE, scene, reefY, reducedMotion = false, player: ctxPlayer = null } = ctx;
  const ground = ctx.ground;
  const colliders = ctx.colliders ?? [];
  const lowTier = !!ctx.tier && (ctx.tier.name === 'low' || (ctx.tier.rung ?? 0) >= 3);
  const lite = ctx.tier?.shadows === false;
  const trailMax = reducedMotion || lite ? 0 : lowTier ? TRAIL.low : TRAIL.max;
  const env = { colliders, keepOut: rideKeepOut(ctx.keepOut ?? []), bounds: ctx.bounds, ground, groundY: reefY };
  const mounts = createMounts({ scene, reefY, colliders, reducedMotion });
  const { sims, setParked } = mounts;
  const trail = createTrail(THREE, scene, trailMax); // none on the lite rung or under reduced motion

  let riding = /** @type {{ id: Id } | null} */ (null); // { id } while she is on a mount
  let hookSession = /** @type {{ cat?: import('three').Object3D, fair?: object | null, perched?: unknown, perchHold?: unknown } | null} */ (null);
  let hookOrig = /** @type {Session['fair']} */ (null);
  let installed = false;
  let want = /** @type {{ kind: string, id?: Id, line: string } | null} */ (null); // what the action button would do now: { kind: 'on' | 'off', id }
  let wantOn = /** @type {Id | null | undefined} */ (null);
  let wantOff = false;
  const rideCam = createRideCamera(reefY);
  let clock = 0;
  const told = /** @type {Record<string, boolean>} */ ({}); // the soft first line and the journal count, once a walk per mount
  const seatRec = { x: 0, z: 0, y: 0.9, yaw: 0, pose: 'requestPet', swim: true, reefRide: true, ride: false };
  const stickZero = { x: 0, z: 0, lift: 0 };
  const stick = { x: 0, z: 0, lift: 0 };
  const before = { x: 0, y: 0, z: 0 };

  /** @param {number} x @param {number} z */
  const gy = (x, z) => reefY(x, z);

  const leap = createRideLeap({ floor: gy, reducedMotion });
  const aim = { x: 0, y: 0, z: 0 };
  let mounting = /** @type {string | null} */ (null); // the mount she is in the air toward

  // ---- the walk's hooks (session.fair) ---------------------------------------------------------------------------------------
  /** @param {Session | null} session */
  function blocked(session) {
    if (session?.perched || session?.leaping) return true;
    if ((ctxPlayer?.floatY ?? 0) > 1.6) return true; // she climbs on from the sand, not from high over it
    return false;
  }

  /** @param {Id} id @param {import('three').Object3D} cat @param {RidePlayer} player @param {Session} session */
  function board(id, cat, player, session) {
    const sim = sims[id];
    mounting = id;
    setParked(id, false);
    sim.speed = 0;
    sim.hold = RIDES[id].seatY;
    player.clearFloat?.();
    // she leaps on (game/rideleap.js); the mount answers the stick once she has landed
    const to = () => { seatWorld(sim, aim); aim.y = sim.y + RIDES[id].seatsAt[0].y; return aim; };
    leap.begin({ cat, player, session }, { to, abort: () => { mounting = null; setParked(id, true); }, land: () => {
      mounting = null;
      riding = { id };
      if (session.fair) session.fair.riding = { id: RACKS[id].seatId, rideId: 'reef' };
      seatCat(seatRec, sim, gy, cat, player, session);
      if (!told[id]) {
        told[id] = true;
        try { ctx.progression?.recordSighting?.(RACKS[id].page); } catch { /* a stand-in save */ }
        ctx.say?.(id === 'saucer' ? phrase('reef.ride.tip.saucer') : phrase('reef.ride.tip.scooter'));
      }
    } });
  }

  /** @param {import('three').Object3D} cat @param {RidePlayer} player @param {Session} session */
  function getOut(cat, player, session) {
    const id = /** @type {{ id: Id }} */ (riding).id;
    const sim = sims[id];
    const to = dismountSpot(sim, env, null);
    riding = null;
    sim.speed = 0;
    session.perched = null;
    session.perchHold = null;
    if (session.fair) session.fair.riding = null;
    cat.rotation.set(0, sim.yaw + Math.PI, 0);
    const down = { x: to.x, y: gy(to.x, to.z), z: to.z };
    leap.begin({ cat, player, session }, { to: () => down }, true); // and a jump down, the same way
    player.clearFloat?.();
    setParked(id, true);
  }

  /** @param {number} dt @param {import('three').Object3D} cat @param {RidePlayer} player @param {Session} session */
  function drive(dt, cat, player, session) {
    const id = /** @type {{ id: Id }} */ (riding).id;
    const sim = sims[id];
    before.x = cat.position.x; before.y = cat.position.y; before.z = cat.position.z;
    const active = !!player.inputActive;
    let ix = 0;
    let iz = 0;
    if (active) { const d = player.inputDirection(); ix = d.x; iz = d.z; }
    stick.x = ix;
    stick.z = iz;
    // kick rises; let go and it settles to its own cruising height (the sim never takes it lower than the seabed's clearance)
    stick.lift = player.kickHeld ? 1 : sim.hold > RIDES[id].seatY + 0.05 ? -0.7 : 0;
    stepRide(sim, active || stick.lift ? stick : stickZero, dt, env);
    seatCat(seatRec, sim, gy, cat, player, session);
    rideCam.follow(dt, cat, before, sim);
  }

  const hooks = {
    /** @param {number} dt @param {number} t @param {{ cat: import('three').Object3D, player: RidePlayer, session: Session }} w */
    update(dt, t, { cat, player, session }) {
      if (!installed) return;
      leap.step(dt);
      if (wantOn && !riding && !leap.on) { const id = wantOn; wantOn = null; if (!blocked(session)) board(id, cat, player, session); }
      if (wantOff && riding) { wantOff = false; getOut(cat, player, session); }
      wantOn = null;
      wantOff = false;
      if (riding) drive(dt, cat, player, session);
      else rideCam.release(dt, cat);
    },
    /** @param {number} dt @param {number} t @param {{ session: Session }} w */
    late(dt, t, { session }) {
      if (!riding) return;
      if (session.perched !== seatRec) session.perched = seatRec;
      session.perchHold = seatRec;
    },
    jump() { return leap.on; },
    pawKind() { return riding || leap.on ? 'none' : null; },
    canBoard() { return false; },
    groundSpot() {
      if (leap.on) { const at = leap.spot; return { x: at.x, z: at.z }; }
      if (!riding) return null;
      const to = dismountSpot(sims[riding.id], env, null);
      return { x: to.x, z: to.z };
    },
    dispose() {},
  };

  /** @param {Session} session */
  function install(session) {
    if (installed || !session) return;
    hookSession = session;
    hookOrig = session.fair;
    session.fair = { ...(hookOrig ?? {}), ...hooks, riding: null };
    installed = true;
  }

  /** @param {{ x: number, z: number } | null | undefined} catPos */
  function decide(catPos) {
    if (!catPos) return null;
    if (riding) return { kind: 'off', line: phrase('reef.ride.off') };
    if (leap.on || blocked(hookSession)) return null;
    const best = nearestMount(catPos, sims);
    return best ? { kind: 'on', id: best, line: best === 'saucer' ? phrase('reef.ride.saucer') : phrase('reef.ride.scooter') } : null;
  }

  const api = {
    sims,
    get riding() { return !!riding; },
    get ridingId() { return riding ? riding.id : null; },
    get state() { return { riding: riding ? riding.id : null, camW: rideCam.w, x: riding ? sims[riding.id].x : 0, z: riding ? sims[riding.id].z : 0, speed: riding ? sims[riding.id].speed : 0 }; },
    hooks,
    install,
    /** @param {{ x: number, z: number } | null | undefined} catPos */
    promptAt(catPos) {
      want = decide(catPos);
      return want ? want.line : null;
    },
    interact() {
      const w = want;
      want = null;
      if (!w) return null;
      if (w.kind === 'on') wantOn = w.id;
      else wantOff = true;
      return w.kind;
    },
    /** @param {number} dt @param {number} t @param {unknown} catPos @param {import('three').Camera | null | undefined} cam @param {Session} [session] */
    update(dt, t, catPos, cam, session) {
      const step = dt > 0 ? dt : 0;
      clock += step;
      rideCam.use(cam);
      if (session) install(session);
      mounts.place(step, clock, riding ? riding.id : null);
      trail.step(step, riding ? sims[riding.id] : null);
    },
    dispose() {
      // a walk that ends while she rides: set her down on free ground, the gauge running again, the walk's own fair back
      const s = hookSession;
      if (riding && s?.cat && ctxPlayer) getOut(s.cat, ctxPlayer, s);
      leap.finish(); // no walk is left to land her in
      for (const id of RACK_IDS) setParked(id, false);
      if (s && installed) {
        if (s.perched === seatRec) { s.perched = null; s.perchHold = null; }
        if (s.fair && s.fair !== hookOrig) s.fair = hookOrig;
      }
      installed = false;
      trail.dispose();
    },
  };
  return api;
}
