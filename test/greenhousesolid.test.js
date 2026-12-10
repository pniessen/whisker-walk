// The Greenhouse: solid things are solid (a playtest, 2026-12-07: "the cat could walk through a bunch of objects"). Every drawn thing a
// cat would expect to be solid has a collider that covers its drawn footprint (the cat is kept CAT_RADIUS further off, as everywhere),
// and the open ground still reaches the spawn, the arrivals, every job step, find spot, golden mouse, rest, seed spot and pot.
//
// KEPT WALK-THROUGH ON PURPOSE (flat or low, or a place the job or a find needs her to stand): the flagstones, paths and gravel; the
// catnip beds (she eats in them, the `eat` rests) and the kitchen bed (the sprouts are planted in it) with their 0.1-0.3 m boards; the
// flower borders, path beds, ferns and moss; the pond (its wading band is the rule there) with its bank stones, lily pads and reeds; the
// butterfly room's stream bed and the gaps between its hedge bushes (drawn gaps, 1.9 m wide); the cat's bed by the potting bench; the
// orchid shelf (a perch, on the wall); the hanging baskets and awnings (overhead); the rare, hash-chosen living things (gnome, mole hill).
import { describe, it, expect } from 'vitest';
import { stubCanvasDocument } from './helpers/canvas.js';
import { rowsIt } from './helpers/table.js';

stubCanvasDocument();

const W = await import('./helpers/greenhousewalk.js');
const P = await import('../src/world/greenhouseplan.js');
const R = await import('../src/world/greenhouserooms.js');
const L = await import('../src/world/greenhouseliving.js');
const D = await import('../src/jobs/places/greenhousedata.js');
const { teleEnds } = await import('../src/teleport.js');
const { CAT_RADIUS } = await import('../src/playermove.js');
const { PICK_R, TRAY_R, CAN_R, POT_R } = await import('../src/world/greenhouselife.js');

const { area } = W;
const solidAt = (x, z) => area.colliders.some((k) => Math.hypot(x - k.x, z - k.z) < k.r);
const blockedAt = (x, z) => !W.walkable(x, z);

// the drawn footprints: [id, shape]. circle: { x, z, r }; box: { x, z, w, d } (axis-aligned, centred); a segment run is a thin box.
const circle = (x, z, r) => ({ x, z, r });
const box = (x, z, w, d) => ({ x, z, w, d });
const seg = (x0, z0, x1, z1, t) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: Math.abs(x1 - x0) + (z0 === z1 ? 0 : t), d: Math.abs(z1 - z0) + (x0 === x1 ? 0 : t), t });
const SOLIDS = [];
const add = (id, shape) => SOLIDS.push([id, shape]);
const H = P.PALM_HOUSE;
// the glass houses' walls (the frame at the plinth; the doors are gaps)
for (const [name, h, doors] of [['palm', H, P.PALM_DOORS], ...R.ROOMS.map((r) => [r.id, r.house, r.doors])]) {
  const half = h.doorW / 2;
  const zc = (h.z0 + h.z1) / 2;
  const door = (side) => doors.find((d) => d.side === side);
  for (const [side, z] of [['north', h.z0], ['south', h.z1]]) {
    const d = door(side);
    const runs = d ? [[h.x0, d.x - half], [d.x + half, h.x1]] : [[h.x0, h.x1]];
    runs.forEach(([a, b], i) => add(`${name} ${side} wall ${i}`, box((a + b) / 2, z, b - a, 0.2)));
  }
  for (const [side, x] of [['west', h.x0], ['east', h.x1]]) {
    const d = door(side);
    const runs = d ? [[h.z0, d.z - half], [d.z + half, h.z1]] : [[h.z0, h.z1]];
    runs.forEach(([a, b], i) => add(`${name} ${side} wall ${i}`, box(x, (a + b) / 2, 0.2, b - a)));
  }
  void zc;
}
P.PALM_SPOTS.forEach(([x, z], i) => add(`palm ${i}`, circle(x, z, 0.34)));
add('fern island ring', circle(P.ISLAND.x, P.ISLAND.z, P.ISLAND.r));
P.BANANA_SPOTS.forEach(([x, z], i) => add(`banana ${i}`, circle(x, z, 0.24)));
P.TREE_FERN_SPOTS.forEach(([x, z], i) => add(`tree fern ${i}`, circle(x, z, 0.22)));
P.BIRD_SPOTS.forEach(([x, z], i) => add(`bird-of-paradise ${i}`, circle(x, z, 0.4)));
P.MONSTERA_SPOTS.forEach(([x, z], i) => add(`monstera ${i}`, circle(x, z, 0.45)));
P.HIBISCUS_SPOTS.forEach(([x, z], i) => add(`hall hibiscus ${i}`, circle(x, z, 0.4)));
for (const b of [...P.ORCHID_BENCHES, ...R.ORCHID_BENCHES2]) add(`orchid bench ${b.x}`, box(b.x, b.z, b.w, b.d));
R.ORCHID_HIBISCUS.forEach((h, i) => add(`orchid-room hibiscus ${i}`, circle(h.x, h.z, 0.35)));
add('fountain basin', circle(P.FOUNTAIN.x, P.FOUNTAIN.z, 2.65));
add('potting bench', box(P.POTTING.x, P.POTTING.z, P.POTTING.w, P.POTTING.d));
add("the can's hook post", circle(P.HOOK_POST.x, P.HOOK_POST.z, 0.06));
P.ALL_POT_SPOTS.forEach((p, i) => add(`garden pot ${i}`, circle(p.x, p.z, 0.31)));
P.COURT_LAMPS.forEach((l, i) => add(`court lamp ${i}`, circle(l.x, l.z, 0.07)));
add('signpost', circle(P.SIGNPOST.x, P.SIGNPOST.z, 0.08));
for (const s of [-1, 1]) add(`return arch pillar ${s}`, box(P.RETURN_ARCH.x, P.RETURN_ARCH.z + s * P.RETURN_ARCH.pillarGap, 0.5, 0.5));
for (const b of [P.COURT_BENCH, P.SUNNY_BENCH, P.POND_BENCH, R.BUTTERFLY_BENCH]) add(`bench ${b.x},${b.z}`, box(b.x, b.z, b.w, b.d));
P.HEDGES.forEach((h, i) => add(`hedge ${i}`, seg(h[0], h[1], h[2], h[3], 0.8)));
add('potting shed', box(P.SHED.x, P.SHED.z, P.SHED.w, P.SHED.d));
add('rain barrel', circle(P.RAIN_BARREL.x, P.RAIN_BARREL.z, 0.45));
P.POT_STACKS.forEach((s, i) => add(`pot stack ${i}`, circle(s.x, s.z, 0.37)));
P.COLD_FRAMES.forEach((f, i) => add(`cold frame ${i}`, box(f.x, f.z, f.w, f.d)));
add('willow log', box(P.LOG.x, P.LOG.z, P.LOG.r * 2, P.LOG.length));
P.BEAN_POLES.forEach(([x, z], i) => add(`bean pole ${i}`, circle(x, z, 0.2)));
P.TREE_SPOTS.forEach(([x, z, h], i) => add(`tree ${i}`, circle(x, z, h >= 9 ? 0.39 : 0.26)));
R.CACTUS_CLUSTERS.forEach((k, i) => add(`cactus cluster ${i}`, circle(k.x, k.z, 0.84)));
R.CACTUS_LOW_WALLS.forEach((w, i) => add(`cactus low wall ${i}`, box((w[0] + w[2]) / 2, w[1], w[2] - w[0] + 0.5, 0.5)));
R.BUTTERFLY_HEDGE.forEach((h, i) => add(`butterfly hedge bush ${i}`, circle(h.x, h.z, 0.45)));
R.BUTTERFLY_SHRUBS.forEach((h, i) => add(`butterfly shrub ${i}`, circle(h.x, h.z, 0.5)));
add('scarecrow', circle(L.SCARECROW.x, L.SCARECROW.z, 0.25));
add('birdhouse pole', circle(L.BIRDHOUSE.x, L.BIRDHOUSE.z, 0.1));
add('pinwheel pole', circle(L.PINWHEEL.x, L.PINWHEEL.z, 0.08));

// the points of a footprint: its middle and a grid across it (circles: rings), a little inside the drawn edge
function points(s) {
  const out = [[s.x, s.z]];
  if (s.r !== undefined) {
    for (const f of [0.5, 0.97]) for (let i = 0; i < 12; i++) out.push([s.x + Math.cos(i * 0.5236) * s.r * f, s.z + Math.sin(i * 0.5236) * s.r * f]);
  } else {
    const nu = Math.max(2, Math.ceil(s.w / 0.4)), nv = Math.max(2, Math.ceil(s.d / 0.4));
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) out.push([s.x + (i / nu - 0.5) * s.w * 0.98, s.z + (j / nv - 0.5) * s.d * 0.98]);
  }
  return out;
}

describe('the solid list covers the Greenhouse', () => {
  it('names every kind of thing, tall plants and pots and posts included', () => {
    const kinds = new Set(SOLIDS.map(([id]) => id.replace(/[ ,\d.-]+$/g, '').replace(/ \d+/g, '')));
    for (const k of ['tree fern', 'monstera', 'garden pot', 'bean pole', 'scarecrow', 'birdhouse pole', 'pinwheel pole', 'the can\'s hook post']) expect([...kinds].some((x) => x.startsWith(k)), k).toBe(true);
    expect(SOLIDS.length).toBeGreaterThan(100);
  });
  // (a sliver inside the shed's closed walls, between its wall circles and its fill, is walkable but no cat can reach it: only reachable ground counts)
  rowsIt('every solid thing: no point of its drawn footprint can be stood on (a collider covers it, the cat kept off it)', SOLIDS, (id, s) => {
    // a round thing is covered by a collider circle itself; a square one (a bench, a wall) by the circles AND the cat's own radius round them
    const bad = points(s).filter(([x, z]) => (!blockedAt(x, z) && W.reachable(x, z, 0.26)) || (s.r !== undefined && !solidAt(x, z)));
    expect({ id, bad }).toEqual({ id, bad: [] });
  });
  it('and the cat is kept off a solid by her radius: she cannot stand within it of a drawn edge', () => {
    for (const [, s] of SOLIDS.filter(([id]) => /garden pot|monstera|tree fern|scarecrow/.test(id))) {
      const r = s.r;
      expect(W.walkable(s.x + r + CAT_RADIUS * 0.5, s.z)).toBe(false);
    }
  });
  it('the living posts stand where greenhouseliving.js draws them', () => {
    expect(P.LIVING_POSTS.scarecrow).toEqual({ x: L.SCARECROW.x, z: L.SCARECROW.z });
    expect(P.LIVING_POSTS.birdhouse).toEqual({ x: L.BIRDHOUSE.x, z: L.BIRDHOUSE.z });
    expect(P.LIVING_POSTS.pinwheel).toEqual({ x: L.PINWHEEL.x, z: L.PINWHEEL.z });
  });
});

describe('solid does not mean stuck: the open ground still reaches everything', () => {
  const reach = (p, slack = 0.5) => W.reachable(p.x, p.z, slack);
  it('the spawn and every arrival (the Park arch, the Jungle ring) are open and reached', () => {
    expect(W.walkable(P.GREENHOUSE_SPAWN.x, P.GREENHOUSE_SPAWN.z)).toBe(true);
    for (const e of teleEnds('greenhouse')) {
      expect(W.walkable(e.arrive.x, e.arrive.z), `${e.id} arrival`).toBe(true);
      expect(reach(e.arrive, 0.3), `${e.id} arrival reached`).toBe(true);
      expect(reach(e, 2.5), `${e.id} gate reached`).toBe(true);
    }
  });
  it('every job step, retry and delivery spot is reachable on foot', () => {
    for (const p of [D.SPAWN, D.ROOF_RETRY, D.LISTEN_WHERE, D.GARDENER_FROM, D.GARDENER_WAIT, D.GARDENER_END, D.GARDENER_DOOR, D.FOLLOW_RETRY, D.HAT_AT, D.FOLLOW_WHERE, ...D.GARDENER_VIA, ...D.GARDENER_BACK]) {
      expect(reach(p, 1), `${p.x},${p.z}`).toBe(true);
    }
    // the roof climb: the pot stack, the barrel and the roof are each a hop off ground that is open and reached
    for (const s of D.STAIRS) expect(W.hopsTo(s), `stair ${s.x},${s.z}`).toBeLessThan(Infinity);
    expect(W.hopsTo(D.ROOF)).toBeLessThanOrEqual(3);
  });
  it('every find, scenic, rest, hide, point of interest, collectible and golden mouse is open ground, reached on foot (a perch by hops)', () => {
    for (const k of area.collectibles) { expect(W.walkable(k.x, k.z), k.id).toBe(true); expect(reach(k), k.id).toBe(true); }
    for (const s of area.scenics) expect(reach(s, 1.5), s.id).toBe(true);
    for (const r of P.GREENHOUSE_RESTS) expect(reach(r, 0.8), r.id).toBe(true);
    for (const h of P.GREENHOUSE_HIDES) expect(reach(h, 0.8), `hide ${h.x}`).toBe(true);
    for (const p of area.pois) expect(reach(p, 1.5), `poi ${p.x},${p.z}`).toBe(true);
    for (const g of P.GREENHOUSE_GOLD) expect(g.y > 0 ? W.hopsTo(g) < Infinity : reach(g), g.id).toBe(true);
    for (const t of area.tippables) expect(reach(t, 1), `tippable ${t.kind}`).toBe(true);
    for (const b of area.boxes) expect(reach(b, 1.2), 'box').toBe(true);
  });
  it('every find zone has open reached ground inside its ring (the standing-still ones and the rests)', () => {
    for (const [name, zones] of Object.entries(P.GREENHOUSE_FIND_ZONES)) {
      for (const z of zones) {
        const ok = [...Array(48).keys()].some((i) => {
          const a = (i / 48) * Math.PI * 2;
          return [0.5, 0.75, 1].some((f) => {
            const rr = (z.rMin ?? 0) + ((z.r - (z.rMin ?? 0)) * f);
            const x = z.x + Math.cos(a) * rr;
            const zz = z.z + Math.sin(a) * rr;
            return W.walkable(x, zz) && W.reachable(x, zz, 0.3);
          });
        });
        expect(ok, `find zone ${name} ${z.x},${z.z}`).toBe(true);
      }
    }
  });
  it('every packet spot (all five sets), the can, the tray and every pot can be used from open ground', () => {
    for (const set of [...P.SEED_SPOT_SETS, ...P.ROOM_SEED_SPOT_SETS]) for (const s of set) { expect(W.walkable(s.x, s.z), `seed ${s.x},${s.z}`).toBe(true); expect(reach(s, 0.3), `seed ${s.x},${s.z} reached`).toBe(true); }
    const near = (p, r) => [...Array(32).keys()].some((i) => { const a = (i / 32) * Math.PI * 2; const x = p.x + Math.cos(a) * (r - 0.3); const z = p.z + Math.sin(a) * (r - 0.3); return W.walkable(x, z) && W.reachable(x, z, 0.3); });
    expect(near(P.POTTING.tray, TRAY_R), 'tray').toBe(true);
    expect(near(P.POTTING.canHome, CAN_R), 'can').toBe(true);
    P.ALL_POT_SPOTS.forEach((p, i) => expect(near(p, POT_R), `pot ${i}`).toBe(true));
    for (const k of area.collectibles) expect(PICK_R).toBeGreaterThan(0.5); // (the pick radius is wider than a cat)
  });
  it('the doors are still gaps: each glass house can be walked into and out of', () => {
    for (const [h, doors] of [[H, P.PALM_DOORS], ...R.ROOMS.map((r) => [r.house, r.doors])]) {
      for (const d of doors) {
        const along = d.side === 'north' || d.side === 'south' ? [1, 0] : [0, 1];
        const out = d.side === 'north' ? [0, -1] : d.side === 'south' ? [0, 1] : d.side === 'west' ? [-1, 0] : [1, 0];
        for (const k of [-1, 0, 1]) for (const o of [-1.2, 1.2]) {
          const x = d.x + along[0] * k + out[0] * o, z = d.z + along[1] * k + out[1] * o;
          expect(W.walkable(x, z) && W.reachable(x, z, 0.3), `${d.side} door ${k},${o} of ${h.x0}`).toBe(true);
        }
      }
    }
  });
  it('every room is reached: a cell in each room and in the far corners of the lawn', () => {
    for (const p of [{ x: -25, z: -9 }, { x: 25, z: -9 }, { x: 0, z: -26 }, { x: 0, z: -9 + 3 }, { x: 35, z: 30 }, { x: -35, z: 30 }, { x: -35, z: -30 }, { x: 35, z: -30 }]) expect(reach(p, 1.2), `${p.x},${p.z}`).toBe(true);
  });
});
