// The six finds of Appletree Farm (farmjobs.js): the loft cats, the owl, the eggs, the apples, the
// ducklings and the scarecrow's hat. Pure numbers, like farmjobs.js.
import { pushOut, inRect, clearance } from './farmsim.js';
import { JOB } from './farmjobids.js';
import { dist, inWater } from './farmjobutil.js';

// createFarmFinds(ctx) -> the finds' state and steps. ctx: { A, area, sim, rng, events }.
export function createFarmFinds({ A, area, sim, rng, events }) {
  const colliders = area.colliders ?? [];
  const bounds = area.bounds;
  const waters = area.waters ?? [];
  const loftY = A.hayloft.y - 0.4;
  const at = { loftcats: false, eggs: false, owl: false, apples: null, ducklings: false };
  const at2 = { eggs: false }; // cat two's own edge (couch play)
  const owl = { peek: 0 };
  const loft = { visitor: false };
  const scarecrow = { worn: false, found: false };
  const apples = []; // { x, y, z, vy, vx, vz, down }
  const find = (id) => events.push({ type: 'find', id });
  const edge = (id, now) => { if (now && !at[id]) find(id); at[id] = now; };
  function dropApples(tree) {
    const n = rng() < 0.5 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const r = 0.9 + rng() * 0.7;
      const spot = pushOut({ x: tree.x + Math.sin(a) * r, z: tree.z + Math.cos(a) * r }, colliders, 0.3);
      const apple = { x: spot.x, z: spot.z, y: 1.9 + rng() * 0.5, vy: -i * 1.5, vx: 0, vz: 0, down: false };
      if (apples.length >= JOB.APPLES_MAX) apples.shift(); // the oldest windfall goes: never a pile
      apples.push(apple);
    }
    events.push({ type: 'apple-drop', n });
  }
  function stepApples(dt, cat) {
    for (const a of apples) {
      if (!a.down) {
        a.vy -= 9.8 * dt;
        a.y += a.vy * dt;
        if (a.y <= JOB.APPLE_R) { a.y = JOB.APPLE_R; a.down = true; events.push({ type: 'apple-thud' }); }
        continue;
      }
      const d = dist(cat, a);
      if (!cat.perched && !cat.inWater && d < JOB.APPLE_BAT && Math.hypot(a.vx, a.vz) < 0.4) {
        const nx = d > 1e-3 ? (a.x - cat.x) / d : cat.fx ?? 0;
        const nz = d > 1e-3 ? (a.z - cat.z) / d : cat.fz ?? 1;
        a.vx = nx * JOB.APPLE_ROLL; a.vz = nz * JOB.APPLE_ROLL;
        events.push({ type: 'apple-bat' });
      }
      const v = Math.hypot(a.vx, a.vz);
      if (v < 0.02) { a.vx = 0; a.vz = 0; continue; }
      const next = { x: a.x + a.vx * dt, z: a.z + a.vz * dt };
      // it stops at anything solid, at the edge of the farm and at the water
      if (!inRect(bounds, next.x, next.z, 0.3) || clearance(colliders, next.x, next.z) < JOB.APPLE_R || inWater(waters, next.x, next.z, 0.2)) {
        a.vx = 0; a.vz = 0;
        continue;
      }
      a.x = next.x; a.z = next.z;
      a.spin = (a.spin ?? 0) + (v * dt) / JOB.APPLE_R;
      const slow = Math.max(0, v - 2.2 * dt) / v;
      a.vx *= slow; a.vz *= slow;
    }
  }
  function stepFinds(dt, cat) {
    const up = (cat.y ?? 0) >= loftY;
    loft.visitor = up && dist(cat, A.hayloftNest) < JOB.LOFT_R + 1;
    edge('loftcats', up && dist(cat, A.hayloftNest) < JOB.LOFT_R);
    const dOwl = dist(cat, A.rafters);
    const facing = dOwl > 1e-3 && (((A.rafters.x - cat.x) * (cat.fx ?? 0) + (A.rafters.z - cat.z) * (cat.fz ?? 0)) / dOwl) > 0.5;
    edge('owl', up && dOwl < JOB.OWL_R && facing);
    edge('eggs', !cat.perched && dist(cat, A.tractorNest) < JOB.EGGS_R);
    const tree = cat.perched && (cat.y ?? 0) > 1 ? A.appleTrees.find((t) => dist(cat, t) < JOB.TREE_R) ?? null : null;
    if (tree && tree !== at.apples) { dropApples(tree); find('apples'); }
    at.apples = tree;
    edge('ducklings', !!sim.ducklingsWithCat);
    if (owl.peek > 0) owl.peek = Math.max(0, owl.peek - dt);
    stepApples(dt, cat);
  }
  return { loftY, at2, owl, loft, scarecrow, apples, find, stepFinds };
}
