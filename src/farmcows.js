// Appletree Farm's cows (split out of farmsim.js, review F): the three cows, their
// grazing and ambling, and the job cow's walk to the milking shed.
import { COW, wrap, clamp, dist, turnToward, inRect, pushOut, segClear, stepToward, heading, polyline } from './farmsimcore.js';

export function createCows({ A, rng, between, colliders, events }) {
  const pasture = A.pasture;
  function makeCow(id, x, z, yaw, look, scale = 1, mother = /** @type {{ x: number, z: number } | null} */ (null)) {
    const cow = {
      id, type: 'cow', look, scale, mother,
      x, z, y: 0, yaw,
      mode: 'graze', timer: between(2, 7), target: /** @type {{ x: number, z: number } | null} */ (null),
      walked: 0,          // metres walked, for the legs
      moving: false,
      headDown: true,
      lookAt: /** @type {{ x: number, z: number } | null} */ (null),
      ridden: false,
      mooCool: 0,
      follow: /** @type {{ line: ReturnType<typeof polyline>, s: number, arrived: boolean, back: boolean, see: unknown } | null} */ (null),       // { line, s, arrived } while she is the job cow at work
      perch: { x, z, y: Math.round(COW.BACK_Y * scale * 100) / 100, kind: 'prop', ride: id },
    };
    return cow;
  }
  const cows = [
    makeCow('cow-1', pasture.minX + 6, 4, 2.2, 'patches'),           // the job cow: black and white
    makeCow('cow-2', pasture.maxX - 5, -9, -0.6, 'brown'),
  ];
  cows.push(makeCow('cow-3', pasture.maxX - 2.5, -5.4, 0.4, 'calf', COW.CALF, cows[1]));
  const cowClear = (cow) => COW.CLEAR * cow.scale;

  function pickCowTarget(cow) {
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2;
      const d = between(3, 9);
      // a calf stays near its mother
      const from = cow.mother && dist(cow, cow.mother) > 4 ? cow.mother : cow;
      const tx = clamp(from.x + Math.sin(a) * d, pasture.minX + 0.4, pasture.maxX - 0.4);
      const tz = clamp(from.z + Math.cos(a) * d, pasture.minZ + 0.4, pasture.maxZ - 0.4);
      if (Math.hypot(tx - cow.x, tz - cow.z) < 1.5) continue;
      if (!segClear(colliders, cow.x, cow.z, tx, tz, cowClear(cow) + 0.1)) continue;
      const apart = COW.APART * Math.max(0.7, cow.scale);
      if (cows.some((o) => o !== cow && (Math.hypot(o.x - tx, o.z - tz) < apart || (o.target && Math.hypot(o.target.x - tx, o.target.z - tz) < apart)))) continue;
      return { x: tx, z: tz };
    }
    return null;
  }

  function stepCow(cow, dt, cat) {
    if (cow.mooCool > 0) cow.mooCool -= dt;
    cow.moving = false;
    if (cow.follow) { stepFollow(cow, dt, cat); return; }
    if (cow.mode === 'look') {
      cow.timer -= dt;
      cow.headDown = false;
      if (cow.timer <= 0) { cow.mode = 'graze'; cow.timer = between(2, 5); cow.lookAt = null; }
      return;
    }
    if (cow.mode === 'graze') {
      cow.headDown = true;
      cow.timer -= dt;
      if (cow.timer <= 0) {
        cow.target = pickCowTarget(cow);
        if (cow.target) cow.mode = 'amble';
        else cow.timer = between(1, 3);
      }
      return;
    }
    // amble: turn to the spot, then walk to it
    cow.headDown = false;
    const t = cow.target;
    const want = heading(t.x - cow.x, t.z - cow.z);
    cow.yaw = turnToward(cow.yaw, want, COW.TURN * dt);
    const blocked = cows.some((o) => o !== cow && dist(o, cow) < 1.5 * Math.max(cow.scale, o.scale) + 0.4
      && (o.x - cow.x) * Math.sin(cow.yaw) + (o.z - cow.z) * Math.cos(cow.yaw) > 0);
    if (Math.abs(wrap(want - cow.yaw)) < 0.35 && !blocked) {
      const before = { x: cow.x, z: cow.z };
      const left = stepToward(cow, t.x, t.z, COW.AMBLE * dt);
      cow.x = clamp(cow.x, pasture.minX, pasture.maxX);
      cow.z = clamp(cow.z, pasture.minZ, pasture.maxZ);
      pushOut(cow, colliders, cowClear(cow));
      cow.walked += dist(before, cow);
      cow.moving = true;
      if (left < 0.1) { cow.mode = 'graze'; cow.timer = cow.ridden ? between(1.5, 3.5) : between(4, 11); cow.target = null; }
    } else if (blocked) {
      cow.mode = 'graze'; cow.timer = between(2, 4); cow.target = null;
    }
  }

  // The job cow follows the cat along a line, never ahead of her, and waits
  // whenever the cat stops, turns back or wanders off. Nothing times it.
  function stepFollow(cow, dt, cat) {
    const f = cow.follow;
    cow.headDown = false;
    if (f.back) {
      // released: back along the line to the pasture, then grazing again
      f.s = Math.max(0, f.s - COW.FOLLOW_SPEED * dt);
      const p = f.line.at(f.s);
      cow.walked += Math.hypot(p.x - cow.x, p.z - cow.z);
      cow.x = p.x; cow.z = p.z;
      cow.yaw = turnToward(cow.yaw, wrap(p.yaw + Math.PI), 2.2 * dt);
      cow.moving = true;
      if (f.s <= 0) { cow.follow = null; cow.mode = 'graze'; cow.timer = between(2, 5); }
      return;
    }
    if (f.arrived) return;
    const sCat = f.line.project(cat.x, cat.z);
    const want = Math.min(f.line.length, sCat - COW.FOLLOW_GAP);
    const near = dist(cat, cow) <= f.see && !cow.ridden;
    if (near && want > f.s + 0.02) {
      f.s = Math.min(want, f.s + COW.FOLLOW_SPEED * dt);
      const p = f.line.at(f.s);
      cow.walked += Math.hypot(p.x - cow.x, p.z - cow.z);
      cow.x = p.x; cow.z = p.z;
      cow.yaw = turnToward(cow.yaw, p.yaw, 2.2 * dt);
      cow.moving = true;
    } else if (near && dist(cat, cow) > 0.5) {
      cow.lookAt = { x: cat.x, z: cat.z }; // waiting, watching the cat
    }
    if (f.s >= f.line.length - COW.FOLLOW_GAP - 0.5) {
      f.arrived = true;
      events.push({ type: 'cow-arrived', id: cow.id });
    }
  }

  // The way from the pasture to the milking shed's yard door: in through the
  // middle of the field to the gate, out of it, along the track between the
  // grain store and the milking shed, and round to the door.
  const cowRoute = Object.freeze([
    { x: A.pastureGate.x + 4.5, z: A.pastureGate.z },
    { x: A.pastureGate.x, z: A.pastureGate.z },
    { x: A.milkingShedDoor.x, z: A.pastureGate.z },
    { x: A.milkingShedDoor.x, z: A.milkingShedDoor.z },
  ]);
  const jobCow = cows[0];

  // ---- step 3's hooks (spread into the sim's API) ----
  const hooks = {
    // The job cow follows the cat to the milking shed. She walks only while
    // the cat is ahead of her and near; `cow.follow.arrived` (and a
    // 'cow-arrived' event) say she is at the door. Nothing times it.
    // `see` is how near the cat must be for her to come (step 3's job asks for
    // more than FOLLOW_SEE, so she sets off for a cat waiting at the gate).
    startCowFollow(cow = jobCow, route = cowRoute, { see = COW.FOLLOW_SEE } = /** @type {{ see?: number }} */ ({})) {
      if (cow.follow) return cow.follow;
      const points = [{ x: cow.x, z: cow.z }];
      // Across the field to the gate's approach: straight if nothing is in the
      // way (the trough, a tree), else round by a corner that is clear.
      const m = cowClear(cow);
      const clearVia = (v) => segClear(colliders, cow.x, cow.z, v.x, v.z, m) && segClear(colliders, v.x, v.z, route[0].x, route[0].z, m);
      if (!segClear(colliders, cow.x, cow.z, route[0].x, route[0].z, m)) {
        const via = [
          { x: route[0].x, z: cow.z }, { x: cow.x, z: route[0].z },
          { x: route[0].x + 4, z: cow.z }, { x: route[0].x + 8, z: cow.z }, { x: cow.x, z: route[0].z + 4 }, { x: cow.x, z: route[0].z - 4 },
        ].filter((v) => inRect(pasture, v.x, v.z)).find(clearVia);
        if (via) points.push(via);
      }
      points.push(...route);
      cow.follow = { line: polyline(points), s: 0, arrived: false, back: false, see };
      cow.mode = 'follow';
      cow.target = null;
      return cow.follow;
    },
    // Lets her go: she walks back the way she came and grazes again.
    stopCowFollow(cow = jobCow) {
      if (cow.follow) { cow.follow.back = true; cow.follow.arrived = false; }
    },
  };
  return { cows, cowRoute, stepCow, hooks };
}
