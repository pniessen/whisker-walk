// Appletree Farm's two goats (split out of farmsim.js, review F): hopping between
// the stand and the rock, the hello and the head-butt.
import { GOAT, clamp, dist, turnToward, inRect, clearance, pushOut, inWater, stepToward, heading } from './farmsimcore.js';

export function createGoats(/** @type {import('./types/farmgoats.js').GoatContext} */ { A, rng, between, colliders, events, setNudge }) {
  const paddock = A.goatPaddock;
  /** @type {import('./types/farmgoats.js').GoatHopSpot[]} */ const hopSpots = [
    { name: 'stand', x: A.goatStand.x, z: A.goatStand.z, y: A.goatStand.y },
    { name: 'rock', x: A.goatRock.x, z: A.goatRock.z, y: A.goatRock.y },
  ];
  function makeGoat(/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ look) {
    return {
      id, type: 'farmgoat', look,
      x, z, y: 0, yaw: rng() * Math.PI * 2,
      mode: 'idle', timer: between(1, 4), plan: [], spot: null, goal: null,
      hop: null, walked: 0, moving: false, head: 0, // head: 0 up, 1 lowered to butt
      greetT: 0, buttT: 0, butted: false, copyIn: -1,
      carry: null,   // step 3: the thing in its mouth (the farmer's hat)
      script: null,  // step 3: a function (goat, dt, cat) that takes over from stepGoat
    };
  }
  /** @type {import('./types/farmgoats.js').Goat[]} */ const goats = [makeGoat('goat-1', paddock.maxX - 4.5, paddock.minZ + 10.5, 'white'), makeGoat('goat-2', paddock.minX + 4, paddock.maxZ - 3.5, 'tan')];

  /** @param {import('./types/farmgoats.js').Goat} g @param {import('./types/farmgoats.js').GoatTarget} to @param {number} [height] */
  const startHop = (g, to, height) => {
    g.hop = { x0: g.x, y0: g.y, z0: g.z, x1: to.x, y1: to.y ?? 0, z1: to.z, t: 0, h: height ?? 0.4 + Math.max(0, (to.y ?? 0) - g.y) * 0.25 };
    if (Math.hypot(to.x - g.x, to.z - g.z) > 0.05) g.yaw = heading(to.x - g.x, to.z - g.z);
  };
  // A ground spot 1.5 m from a hop spot (or from where the goat stands), toward (tx, tz).
  function groundToward(/** @type {{ x: number, z: number }} */ from, /** @type {number} */ tx, /** @type {number} */ tz) {
    const d = Math.hypot(tx - from.x, tz - from.z) || 1;
    const p = { x: from.x + ((tx - from.x) / d) * 1.5, z: from.z + ((tz - from.z) / d) * 1.5, y: 0 };
    pushOut(p, colliders, 0.4);
    p.x = clamp(p.x, paddock.minX, paddock.maxX);
    p.z = clamp(p.z, paddock.minZ, paddock.maxZ);
    return p;
  }
  function planGoat(/** @type {import('./types/farmgoats.js').Goat} */ g, /** @type {import('./types/farmgoats.js').GoatCat} */ cat) {
    const options = hopSpots.filter((s) => s !== g.spot
      && !goats.some((o) => o !== g && (o.spot === s || o.goal === s))
      && !(cat.perched && Math.hypot(cat.x - s.x, cat.z - s.z) < 1.4));
    const toSpot = options.length && rng() < 0.6 ? options[Math.floor(rng() * options.length)] : null;
    g.plan = [];
    g.goal = null;
    if (toSpot) {
      g.goal = toSpot;
      const across = Math.hypot(toSpot.x - g.x, toSpot.z - g.z);
      if (across <= 2.3) { g.plan.push({ kind: 'hop', to: toSpot, spot: toSpot }); return; }
      if (g.y > 0.05) g.plan.push({ kind: 'hop', to: groundToward(g, toSpot.x, toSpot.z) });
      const stand = groundToward(toSpot, g.x, g.z);
      g.plan.push({ kind: 'walk', to: stand }, { kind: 'hop', to: toSpot, spot: toSpot });
      return;
    }
    for (let i = 0; i < 10; i++) {
      const p = { x: between(paddock.minX + 0.5, paddock.maxX - 0.5), z: between(paddock.minZ + 0.5, paddock.maxZ - 0.5), y: 0 };
      if (clearance(colliders, p.x, p.z) < 0.6 || Math.hypot(p.x - g.x, p.z - g.z) < 2) continue;
      if (g.y > 0.05) g.plan.push({ kind: 'hop', to: groundToward(g, p.x, p.z) });
      g.plan.push({ kind: 'walk', to: p });
      return;
    }
  }
  function walkGoat(/** @type {import('./types/farmgoats.js').Goat} */ g, /** @type {{ x: number, z: number }} */ to, /** @type {number} */ speed, /** @type {number} */ dt) {
    const before = { x: g.x, z: g.z };
    g.yaw = turnToward(g.yaw, heading(to.x - g.x, to.z - g.z), 6 * dt);
    const left = stepToward(g, to.x, to.z, speed * dt);
    pushOut(g, colliders, 0.4);
    // a goat stays in its paddock: it never walks through the fence
    g.x = clamp(g.x, paddock.minX, paddock.maxX);
    g.z = clamp(g.z, paddock.minZ, paddock.maxZ);
    g.walked += dist(before, g);
    g.moving = true;
    return left;
  }
  /** @type {import('./types/farmgoats.js').Goat | null} */ let greeter = null; // one goat at a time says hello
  let helloRest = 3;  // and the two of them share one rest between hellos
  function stepGoat(/** @type {import('./types/farmgoats.js').Goat} */ g, /** @type {number} */ dt, /** @type {import('./types/farmgoats.js').GoatCat} */ cat) {
    g.moving = false;
    if (g.script) { g.script(g, dt, cat); return; }
    // a hop in the air finishes before anything else
    if (g.hop) {
      const h = g.hop;
      h.t += dt / GOAT.HOP_TIME;
      const u = Math.min(1, h.t);
      g.x = h.x0 + (h.x1 - h.x0) * u;
      g.z = h.z0 + (h.z1 - h.z0) * u;
      g.y = h.y0 + (h.y1 - h.y0) * u + 4 * h.h * u * (1 - u);
      if (u >= 1) { g.y = h.y1; g.hop = null; }
      return;
    }
    // she jumped: so does the goat, a moment later
    if (g.copyIn >= 0) {
      g.copyIn -= dt;
      if (g.copyIn < 0) { startHop(g, { x: g.x, y: g.y, z: g.z }, GOAT.COPY_HEIGHT); events.push({ type: 'goat-copy', id: g.id }); return; }
    } else if (cat.jumping && g.mode !== 'butt' && dist(cat, g) < GOAT.COPY_RANGE && !g.copied) {
      g.copyIn = GOAT.COPY_DELAY;
    }
    g.copied = !!cat.jumping; // one hop for each jump of hers

    const catOnGround = !cat.perched && !cat.inWater;
    if (g.mode === 'butt') {
      g.buttT += dt;
      g.head = Math.sin(Math.min(1, g.buttT / GOAT.BUTT_TIME) * Math.PI);
      g.yaw = turnToward(g.yaw, heading(cat.x - g.x, cat.z - g.z), 5 * dt);
      if (!g.butted && g.buttT >= GOAT.BUTT_TIME * 0.45) {
        g.butted = true;
        const d = dist(cat, g);
        if (catOnGround && d < GOAT.BUTT_REACH + 0.5 && d > 1e-3) {
          setNudge({ dx: ((cat.x - g.x) / d) * GOAT.NUDGE, dz: ((cat.z - g.z) / d) * GOAT.NUDGE });
          events.push({ type: 'goat-butt', id: g.id });
        }
      }
      if (g.buttT >= GOAT.BUTT_TIME) {
        g.mode = 'idle'; g.timer = between(1.5, 3); g.head = 0; helloRest = GOAT.GREET_REST;
        if (greeter === g) greeter = null;
        startHop(g, { x: g.x, y: g.y, z: g.z }, 0.3); // a happy skip
      }
      return;
    }
    if (g.mode === 'greet') {
      g.greetT += dt;
      const d = dist(cat, g);
      if (!catOnGround || d > GOAT.GREET_LOST || g.greetT > 9 || !inRect(paddock, cat.x, cat.z, -3)) {
        g.mode = 'idle'; g.timer = between(1, 3); helloRest = 6;
        if (greeter === g) greeter = null;
        return;
      }
      if (d <= GOAT.BUTT_REACH) { g.mode = 'butt'; g.buttT = 0; g.butted = false; return; }
      walkGoat(g, cat, GOAT.TROT, dt);
      return;
    }
    // idle or walking: a cat in the paddock gets a hello
    if (catOnGround && helloRest <= 0 && (greeter === null || greeter === g) && g.copyIn < 0
      && dist(cat, g) < GOAT.GREET_RANGE && inRect(paddock, cat.x, cat.z, -1)) {
      greeter = g;
      g.plan = [];
      g.goal = null;
      g.spot = null;
      g.mode = 'greet';
      g.greetT = 0;
      if (g.y > 0.05) startHop(g, groundToward(g, cat.x, cat.z));
      return;
    }
    if (g.mode === 'idle') {
      g.timer -= dt;
      if (g.timer <= 0) { planGoat(g, cat); g.mode = g.plan.length ? 'go' : 'idle'; g.timer = between(1, 3); g.stuck = 0; }
      return;
    }
    // 'go': work through the plan
    const leg = g.plan[0];
    if (!leg) { g.mode = 'idle'; g.timer = g.spot ? between(3, 7) : between(2, 5); g.goal = null; return; }
    if (leg.kind === 'hop') {
      // not onto a spot the cat has just taken
      if (leg.spot && cat.perched && Math.hypot(cat.x - leg.spot.x, cat.z - leg.spot.z) < 1.4) { g.plan = []; return; }
      startHop(g, leg.to);
      g.spot = leg.spot ?? null;
      g.plan.shift();
      return;
    }
    g.spot = null;
    g.stuck = (g.stuck ?? 0) + dt;
    if (walkGoat(g, leg.to, GOAT.WALK, dt) < 0.12 || g.stuck > 12) { g.plan.shift(); g.stuck = 0; }
  }

  // ---- step 3's hooks (spread into the sim's API) ----
  const hooks = {
    // Step 3: asks a goat to stop what it is doing and stand on the grass
    // (the goat with the hat, when its job is taken on). True once it is on
    // the ground and free; until then it finishes its hop or its head-butt.
    callGoat(/** @type {import('./types/farmgoats.js').Goat} */ g, /** @type {{ x: number, z: number } | null} */ toward = null) {
      if (g.hop || g.mode === 'butt') return false;
      if (greeter === g) greeter = null;
      g.plan = []; g.goal = null; g.mode = 'idle'; g.timer = 999; g.copyIn = -1;
      if (g.y > 0.05) {
        const t = toward ?? { x: (paddock.minX + paddock.maxX) / 2, z: (paddock.minZ + paddock.maxZ) / 2 };
        startHop(g, groundToward(g, t.x, t.z));
        g.spot = null;
        return false;
      }
      g.spot = null;
      return true;
    },
  };
  return { goats, stepGoat, hooks, tickHello(/** @type {number} */ step) { if (helloRest > 0 && greeter === null) helloRest -= step; } };
}
