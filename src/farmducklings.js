// Appletree Farm's ducklings (split out of farmsim.js, review F): they follow the
// pond's first duck, or a swimming cat, in a line.
import { DUCKLING, dist, turnToward, inRect, inWater, stepToward, heading, createTrail, lineSpot } from './farmsimcore.js';

export function createDucklings({ A, waters, events, catTrail }) {
  const pond = A.pond;
  const decks = (waters[0]?.decks ?? []);
  const duckTrail = createTrail(0.15, 60);
  const ducklings = [0, 1, 2, 3].map((i) => ({
    id: `duckling-${i + 1}`, type: 'duckling', x: pond.x - 2 + i * 0.4, z: pond.z + 1 - i * 0.3, y: 0, yaw: 0, moving: false, walked: 0,
  }));
  let ducklingsWithCat = false;
  let paddle = 0;
  function stepDucklings(dt, cat, env) {
    const inPond = Math.hypot(cat.x - pond.x, cat.z - pond.z) < pond.r;
    const nearest = Math.min(...ducklings.map((k) => dist(cat, k)));
    const was = ducklingsWithCat;
    ducklingsWithCat = !!cat.inWater && inPond && (was || nearest < DUCKLING.NOTICE);
    if (ducklingsWithCat && !was) events.push({ type: 'ducklings-follow' });
    // the leader: the cat, or the first duck, or (no ducks) a slow circle
    let lead = env?.ducks?.[0] ?? null;
    if (!lead) { paddle += dt * 0.3; lead = { x: pond.x + Math.cos(paddle) * 2.5, z: pond.z + Math.sin(paddle) * 2.5 }; }
    duckTrail.push(lead.x, lead.z);
    const trail = ducklingsWithCat ? catTrail : duckTrail;
    const head = ducklingsWithCat ? cat : lead;
    ducklings.forEach((k, i) => {
      const t = lineSpot(trail, head, DUCKLING.FIRST + DUCKLING.GAP * i, k);
      const before = { x: k.x, z: k.z };
      if (Math.hypot(t.x - k.x, t.z - k.z) > 0.05) stepToward(k, t.x, t.z, DUCKLING.SPEED * dt);
      // on the water, off the jetty
      const dx = k.x - pond.x;
      const dz = k.z - pond.z;
      const r = Math.hypot(dx, dz);
      const max = pond.r - 0.6;
      if (r > max) { k.x = pond.x + (dx / r) * max; k.z = pond.z + (dz / r) * max; }
      for (const dk of decks) {
        if (inRect(dk, k.x, k.z, -0.3)) k.z = k.z < (dk.minZ + dk.maxZ) / 2 ? dk.minZ - 0.3 : dk.maxZ + 0.3;
      }
      const moved = dist(before, k);
      k.moving = moved > 1e-4;
      if (k.moving) { k.yaw = turnToward(k.yaw, heading(k.x - before.x, k.z - before.z), 6 * dt); k.walked += moved; }
    });
  }
  return { ducklings, stepDucklings, withCat: () => ducklingsWithCat };
}
