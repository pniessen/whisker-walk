#!/usr/bin/env node
// Bakes a lively plan's clusters onto anchors (docs/lively.md): `node scripts/livelyplace.mjs <world> [--dry]`.
// It builds the world, takes its trunks, rocks, posts and walls (the colliders of 0.25 to 3 m) and the plan's stacks as anchors, and gives each a spot
// a cluster may take (src/world/lively/anchor.js). It keeps about two thirds of the old clusters' count, each made of the family's one large, two middle and
// some small pieces, at least 7 m apart, nearest first to where the old ones stood. A spot is refused when a piece is off the map, in water, on or by a path,
// in a collider, by the spawn, a prompt, a find, an animal or a scenic, on a slope, or when it cuts her walk off from ground she reached before.
// Then it trims small pieces until the plan's triangles are under `--tris N` (or the world's ceiling below), and rewrites the plan's `clusters: [` block.
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const WORLDS = {
  hollow: { stages: ['hollowstages', 'loadHollowStages'], plan: 'hollowplan', water: null, ceiling: 5776, was: 12 },
  bonebrook: { stages: ['bonebrookstages', 'loadBonebrookStages'], plan: 'bonebrookplan', water: 'brook', ceiling: 5720, was: 12 },
  bamboo: { stages: ['bamboostages', 'loadBambooStages'], plan: 'bamboomistplan', water: 'inWater', ceiling: 7416, was: 16 },
  cenote: { stages: ['cenotestages', 'loadCenoteStages'], plan: 'cenotepuebloplan', water: 'inWater', ceiling: 8540, was: 19 },
  fjord: { stages: ['fjordstages', 'loadFjordStages'], plan: 'fjordharbourplan', water: 'inWater', ceiling: 6300, was: 12 },
  canallock: { stages: ['canallockstages', 'loadCanallockStages'], plan: 'canallockplan', water: 'inWater', ceiling: 2280, was: 10 },
  chimneyvale: { stages: ['chimneyvalestages', 'loadChimneyvaleStages'], plan: 'chimneyvaleplan', water: null, ceiling: 4396, was: 12 },
  lakefen: { stages: ['lakefenstages', 'loadLakefenStages'], plan: 'lakefenplan', water: 'waters', ceiling: 3240, was: 12 },
  polder: { stages: ['polderstages', 'loadPolderStages'], plan: 'polderplan', water: 'inWater', ceiling: 3692, was: 12 },
  dunes: { stages: ['dunesstages', 'loadDunesStages'], plan: 'dunesplan', water: 'inPool', ceiling: 5900, was: 14 },
  savanna: { stages: ['savannastages', 'loadSavannaStages'], plan: 'savannaplan', water: 'hole', ceiling: 5804, was: 14 },
  canyon: { stages: ['canyonstages', 'loadCanyonStages'], plan: 'canyonplan', water: null, ceiling: 4424, was: 12, min: 8, gap: 3 },
  sunreed: { stages: ['sunreedstages', 'loadSunreedStages'], plan: 'sunreedplan', water: 'inWater', ceiling: 4696, was: 12, min: 8 },
  souk: { stages: ['soukstages', 'loadSoukStages'], plan: 'marrakechsoukplan', water: 'inWater', ceiling: 9850, was: 12 },
  piratecove: { stages: ['piratecovestages', 'loadPiratecoveStages'], plan: 'piratecoveplan', water: 'inWater', ceiling: 4244, was: 8 },
  castlehill: { stages: ['castlehillstages', 'loadCastlehillStages'], plan: 'castlehillplan', water: 'inWater', ceiling: 5484, was: 10 },
  railwayhalt: { stages: ['railwayhaltstages', 'loadRailwayhaltStages'], plan: 'railwayhaltplan', water: 'inWater', ceiling: 4932, was: 10 },
  clockbend: { stages: ['clockbendstages', 'loadClockbendStages'], plan: 'clockbendplan', water: 'inWater', ceiling: 5000, was: 15 },
  nightmarket: { stages: ['nightmarketstages', 'loadNightmarketStages'], plan: 'nightmarketplan', water: 'inWater', ceiling: 6304, was: 13 },
  floatingmarket: { stages: ['floatingmarketstages', 'loadFloatingmarketStages'], plan: 'floatingmarketplan', water: 'inWater', ceiling: 9188, was: 14 },
  paris: { stages: ['parisstages', 'loadParisStages'], plan: 'parisplan', water: 'inWater', ceiling: 8932, was: 13 },
  greatwall: { stages: ['greatwallstages', 'loadGreatwallStages'], plan: 'greatwallplan', water: null, ceiling: 4376, was: 12 },
  alpine: { stages: ['alpinestages', 'loadAlpineStages'], plan: 'alpinevillageplan', water: 'inWater', ceiling: 6726, was: 14 },
  aurora: { stages: ['aurorastages', 'loadAuroraStages'], plan: 'auroraplan', water: null, ceiling: 4688, was: 12 },
  hillpath: { stages: ['hillpathstages', 'loadHillpathStages'], plan: 'hillpathplan', water: 'inWater', ceiling: 4636, was: 8 },
  silverleaf: { stages: ['silverleafstages', 'loadSilverleafStages'], plan: 'silverleafplan', water: 'inWater', ceiling: 5436, was: 13 },
  redwoodfog: { stages: ['redwoodfogstages', 'loadRedwoodfogStages'], plan: 'redwoodfogplan', water: 'inWater', ceiling: 2950, was: 8 },
  tumbleford: { stages: ['tumblefordstages', 'loadTumblefordStages'], plan: 'tumblefordplan', water: 'inWater', ceiling: 4700, was: 8 },
  templegarden: { stages: ['templegardenstages', 'loadTemplegardenStages'], plan: 'templegardenplan', water: 'inWater', ceiling: 4130, was: 8 },
  himalayantrail: { stages: ['himalayantrailstages', 'loadHimalayantrailStages'], plan: 'himalayantrailplan', water: 'inWater', ceiling: 2650, was: 8 },
  redrockdesert: { stages: ['redrockdesertstages', 'loadRedrockdesertStages'], plan: 'redrockdesertplan', water: 'inWater', ceiling: 5500, was: 9, drop: ['jar', 'pot'] },
  scentmeadow: { stages: ['scentmeadowstages', 'loadScentmeadowStages'], plan: 'scentmeadowplan', water: null, ceiling: 5500, was: 10, drop: ['logs', 'snag'] },
  scottishhighlands: { stages: ['scottishhighlandsstages', 'loadScottishhighlandsStages'], plan: 'scottishhighlandsplan', water: 'inWater', ceiling: 5500, was: 11, drop: ['logs', 'snag', 'mushrooms', 'cones', 'fern', 'stick'] },
  steppe: { stages: ['steppestages', 'loadSteppeStages'], plan: 'steppeplan', water: 'inWater', ceiling: 7000, was: 24, drop: ['logs', 'snag', 'mushrooms', 'cones', 'fern', 'stick'] },
  arches: { stages: ['archesstages', 'loadArchesStages'], plan: 'archesplan', water: 'inWater', ceiling: 6000, was: 12 },
  kettle: { stages: ['kettlestages', 'loadKettleStages'], plan: 'kettleplan', water: 'inWater', ceiling: 3410, was: 13 },
  kettlequay: { stages: ['kettlequaystages', 'loadKettlequayStages'], plan: 'istanbulcatsplan', water: 'inWater', ceiling: 6000, was: 13 },
  lavender: { stages: ['lavenderstages', 'loadLavenderStages'], plan: 'lavendervalleyplan', water: 'inWater', ceiling: 6000, was: 12 },
  granite: { stages: ['granitestages', 'loadGraniteStages'], plan: 'graniteplan', water: 'granite', ceiling: 2617, was: 10 },
  terraces: { stages: ['terracesstages', 'loadTerracesStages'], plan: 'terracesplan', water: 'terraces', ceiling: 3276, was: 13 },
  wattle: { stages: ['wattlestages', 'loadWattleStages'], plan: 'wattleplan', water: 'inWater', ceiling: 3116, was: 15 },
  windisle: { stages: ['windislestages', 'loadWindisleStages'], plan: 'windisleplan', water: 'inWater', ceiling: 2228, was: 12 },
  tidepoolcove: { stages: ['tidepoolcovestages', 'loadTidepoolcoveStages'], plan: 'tidepoolcoveplan', water: 'inWater', ceiling: 6628, was: 12, gap: 2 },
  mangroveboardwalk: { stages: ['mangroveboardwalkstages', 'loadMangroveboardwalkStages'], plan: 'mangroveboardwalkplan', water: 'inWater', ceiling: 5996, was: 12 },
  tinytown: { stages: ['tinytownstages', 'loadTinytownStages'], plan: 'tinytownplan', water: 'inWater', ceiling: 5932, was: 12 },
  starobservatory: { stages: ['starobservatorystages', 'loadStarobservatoryStages'], plan: 'starobservatoryplan', water: 'inWater', ceiling: 3608, was: 8 },
};
const id =process.argv[2], dry = process.argv.includes('--dry');
const w = WORLDS[id];
if (!w) { console.error(`usage: node scripts/livelyplace.mjs <${Object.keys(WORLDS).join('|')}> [--dry] [--tris N]`); process.exit(2); }
const mi = process.argv.indexOf('--min'), minPieces = mi > 0 ? Number(process.argv[mi + 1]) : 3;
const ti = process.argv.indexOf('--tris'), ceiling = ti > 0 ? Number(process.argv[ti + 1]) : w.ceiling;

const ctx = () => new Proxy({}, { get: (_t, k) => k === 'getImageData' ? (_x, _y, ww, h) => ({ data: new Uint8ClampedArray(ww * h * 4) }) : (k === 'createLinearGradient' || k === 'createRadialGradient') ? () => ({ addColorStop() {} }) : () => {} });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: ctx, style: {} }) };
const vite = await createServer({ mode: 'test', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });

const CAT_R = 0.35, STEP = 0.5, GAP = w.gap ?? 7, NEAR_STACK = 2;
const tris = (meshes) => meshes.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
const r2 = (v) => Math.round(v * 100) / 100;

try {
  const THREE = await vite.ssrLoadModule('three');
  const load = (p) => vite.ssrLoadModule(p);
  await (await load(`/src/world/${w.stages[0]}.js`))[w.stages[1]]();
  const scene = new THREE.Scene();
  const worldMod = await load(`/src/world/${id}.js`), area = worldMod.build(scene);
  const tidePois = id === 'tidepoolcove' ? [0, 0.5, 1].flatMap((level) => worldMod.build(new THREE.Scene(), { tide: { level } }).pois) : []; // the pois move with the tide
  const { PLAN } = await load(`/src/world/lively/plans/${id}.js`);
  const wp = await load(`/src/world/${w.plan}.js`);
  const { clusterColliders } = await load('/src/world/lively/plan.js');
  const { drawPlan, STACKS } = await load('/src/world/lively/draw.js');
  const { familyOf, familyPiece } = await load('/src/world/lively/families.js');
  const { SOLID_R } = await load('/src/world/lively/pieces.js');
  const { anchorSpots, composeCluster } = await load('/src/world/lively/anchor.js');

  const inSlab = (x, z, m) => wp.SLABS.some((k) => x > k.x0 + m && x < k.x1 - m && z > k.z0 + m && z < k.z1 - m);
  const stairGap = (x, z) => Math.min(...wp.STAIRS.map((k) => Math.max(Math.abs(x - k.x0) - k.w / 2, Math.min(k.z0, k.z1) - z, z - Math.max(k.z0, k.z1))));
  const fenIn = w.water === 'waters' ? (await load('/src/world/water.js')).inWater : null; // lakefen's water is a list of shapes, not one function
  const inWaterOf = fenIn ? (x, z) => fenIn(wp.lakefenWaters(), x, z) : wp.inWater;
  const water = w.water === 'brook' ? (x, z) => wp.brookGap(x, z) < 0.4
    : w.water === 'granite' ? (x, z) => wp.riverGap(x, z) < 0.3 || Math.hypot(x - wp.POOL.x, z - wp.POOL.z) < wp.POOL.r // the shallow river and the falls pool
    : w.water === 'terraces' ? (x, z) => !inSlab(x, z, 1.8) || Math.hypot(x - wp.POOL.x, z - wp.POOL.z) < wp.POOL.r + 0.5 || (x > wp.GAP.x0 - 1 && x < wp.GAP.x1 + 1 && z > wp.GAP.z0 - 1 && z < wp.GAP.z1 + 1) // the terraces' edges, the pool and the pit are not ground to dress
    : w.water === 'hole' ? (x, z) => Math.hypot(x - wp.HOLE.cx, z - wp.HOLE.cz) < wp.HOLE.r
    : w.water === 'waters' || w.water === 'inWater' ? inWaterOf : w.water ? wp[w.water] : () => false;
  // The Great Wall has no path function: its walks are the deck, the Gate's stair and the three tower stairs (bands, measured edge to edge).
  const band = (x, z, cx, bw, z0, z1) => Math.max(Math.abs(x - cx) - bw / 2, z0 - z, z - z1);
  const deckGap = (x, z) => Math.min(Math.abs(z - wp.DECK.z) - wp.DECK.w / 2, band(x, z, wp.GATE.x, wp.GATE.w, wp.GATE.zHead, wp.GATE.zFoot), ...wp.TOWER_XS.map((cx) => band(x, z, cx, wp.TOWER.stairW, wp.TOWER.zFoot, wp.TOWER.platZ1))); // a deck with stairs and towers
  // dunes: the slide's runs; savanna: the trail (a trail is about 2 m wide); canyon: anywhere off the walkable floor counts as "path" (refused)
  const pathGap = wp.pathGap ?? (wp.DECK ? deckGap : wp.STAIRS && wp.SLABS ? stairGap // the Wall's walks; the terraces have no paths, only the four flights of stairs
    : id === 'dunes' ? (await load('/src/world/dunesboardplan.js')).runDist
    : id === 'savanna' ? (x, z) => wp.trailDistance(x, z) - 1.5 : (x, z) => (wp.canWalk(x, z) ? 99 : -1));
  const gy = (x, z) => area.ground?.y?.(x, z) ?? 0;
  const B = area.bounds;
  const stacks = PLAN.stacks ?? [];
  const old = PLAN.clusters ?? [];
  const mineOld = clusterColliders(PLAN);
  const isStack = (c) => stacks.some((s) => s.x === c.x && s.z === c.z);
  const theirs = area.colliders.filter((c) => c.r != null && !isStack(c) && !mineOld.some((k) => k.x === c.x && k.z === c.z));
  const kept = old.filter((cl) => cl.y != null); // a cluster up on a roof stays where its plan put it
  const ni = process.argv.indexOf('--n');
  const N = ni > 0 ? Number(process.argv[ni + 1]) : w.few != null ? w.few - kept.length : Math.max(w.min ?? 8, Math.round(((w.was ?? old.length) * 2) / 3)) - kept.length; // `--n` sets the count by hand (a world whose area budget cannot hold the usual one) // `was`: the count before the first bake, so a re-bake does not cut again

  // The things a cluster keeps its distance from, each [x, z, gap].
  const avoid = [
    ...[...(area.pois ?? []), ...tidePois].map((p) => [p.x, p.z, 0.6]),
    [area.spawn.x, area.spawn.z, 4],
    ...[...(PLAN.tips ?? []), ...(PLAN.boxes ?? []), ...(PLAN.yarn ?? []), ...(PLAN.playthings ?? [])].map((p) => [p.x, p.z, 2.5]),
    ...(PLAN.finds ?? []).filter((f) => !f.on).map((f) => [f.x, f.z, 1.5]),
    ...[...(PLAN.animals ?? []), ...(PLAN.strayHomes ?? []), ...(PLAN.moments ?? []).map((m) => m.from)].map((p) => [p.x, p.z, 1.2]),
    ...(PLAN.scenics ?? []).map((s) => [s.x, s.z, 1]),
    ...(area.tippables ?? []).filter((t) => !(PLAN.tips ?? []).some((p) => p.x === t.x && p.z === t.z)).map((t) => [t.x, t.z, 2.5]),
  ];

  // The walk: cells free of the world's own colliders and the stacks, then a flood from the spawn.
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const cx = (i) => B.minX + i * STEP, cz = (j) => B.minZ + j * STEP;
  const fixed = area.colliders.filter((c) => c.r != null && !mineOld.some((k) => k.x === c.x && k.z === c.z));
  const blocked = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = cx(i), z = cz(j);
    if (w.water !== 'brook' && water(x, z)) blocked[i * nz + j] = 1; // (bonebrook's brook is waded, so it blocks no walk)
    else if (fixed.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R)) blocked[i * nz + j] = 1;
  }
  const H = new Float32Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) H[i * nz + j] = gy(cx(i), cz(j));
  const stamp = (grid, solids) => {
    for (const c of solids) {
      const rr = c.r + CAT_R;
      for (let i = Math.max(0, Math.floor((c.x - rr - B.minX) / STEP)); i <= Math.min(nx - 1, Math.ceil((c.x + rr - B.minX) / STEP)); i++)
        for (let j = Math.max(0, Math.floor((c.z - rr - B.minZ) / STEP)); j <= Math.min(nz - 1, Math.ceil((c.z + rr - B.minZ) / STEP)); j++)
          if (Math.hypot(cx(i) - c.x, cz(j) - c.z) < rr) grid[i * nz + j] = 1;
    }
  };
  const flood = (grid) => {
    const seen = new Uint8Array(nx * nz);
    const si = Math.round((area.spawn.x - B.minX) / STEP), sj = Math.round((area.spawn.z - B.minZ) / STEP);
    const todo = [si * nz + sj];
    seen[todo[0]] = 1;
    while (todo.length) {
      const k = todo.pop(), i = Math.floor(k / nz), j = k % nz;
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (p < 0 || q < 0 || p >= nx || q >= nz) continue;
        const m = p * nz + q;
        if (seen[m] || grid[m] || Math.abs(H[m] - H[k]) > 0.6) continue;
        seen[m] = 1;
        todo.push(m);
      }
    }
    return seen;
  };
  const base = flood(blocked);

  // The family a cluster at (x, z) is made of: a dig camp's round bonebrook's tent, frame and fragment crates; the world's own elsewhere.
  const digAt = (x, z) => id === 'bonebrook' && ([[wp.TENT.x, wp.TENT.z, 6.5], [wp.FRAME.x, wp.FRAME.z, 5.5], ...stacks.filter((s) => s.family === 'dig').map((s) => [s.x, s.z, 4])]).some(([ax, az, d]) => Math.hypot(x - ax, z - az) < d);
  const famName = (x, z) => (digAt(x, z) ? 'dig' : undefined);

  // The anchors: the world's trunks, rocks, posts and wall stones, and the plan's stacks.
  const anchors = [...theirs.filter((c) => c.r >= 0.25 && c.r <= 3), ...stacks.map((s) => ({ x: s.x, z: s.z, r: STACKS[s.kind].r, stack: s.id }))];
  const world = (cl, dx, dz) => { const c = Math.cos(cl.yaw), s = Math.sin(cl.yaw); return [cl.x + dx * c + dz * s, cl.z - dx * s + dz * c]; };
  const solidsOf = (cl) => {
    const fam = familyOf(PLAN, cl.family);
    return cl.pieces.map(([k, dx, dz, o = {}]) => { const kind = familyPiece(fam, k).kind; const [x, z] = world(cl, dx, dz); return { kind, x, z, r: (SOLID_R[kind] ?? 0.2) * (o.s ?? 1), solid: !!SOLID_R[kind] }; });
  };
  const why = {};
  const no = (k) => { why[k] = (why[k] ?? 0) + 1; return false; };
  const accepted = [];
  const ok = (cl, anchor) => {
    const ps = solidsOf(cl), R = 1.4;
    for (const p of ps) {
      if (p.x < B.minX + 1 || p.x > B.maxX - 1 || p.z < B.minZ + 1 || p.z > B.maxZ - 1) return no('bounds');
      if (water(p.x, p.z)) return no('water');
      if (!base[Math.round((p.x - B.minX) / STEP) * nz + Math.round((p.z - B.minZ) / STEP)]) return no('unreachable'); // ground the cat cannot walk from the spawn (the Wall's pit under the deck, a cell inside a wall)
      if (pathGap(p.x, p.z) < p.r + 0.3) return no('path');
      for (const c of theirs) if (Math.hypot(p.x - c.x, p.z - c.z) < c.r + p.r + 0.02) return no('collider');
      for (const s of stacks) if (Math.hypot(p.x - s.x, p.z - s.z) < STACKS[s.kind].r + p.r + 0.05) return no('stack');
    }
    const hs = ps.map((p) => gy(p.x, p.z));
    if (Math.max(...hs) - Math.min(...hs) > 0.35) return no('slope');
    for (const [x, z, g] of avoid) if (Math.hypot(cl.x - x, cl.z - z) < g + R) return no('avoid');
    for (const s of stacks) if (s.id !== anchor.stack && Math.hypot(cl.x - s.x, cl.z - s.z) < NEAR_STACK + R) return no('other stack');
    for (const a of accepted) if (Math.hypot(cl.x - a.x, cl.z - a.z) < GAP) return no('gap');
    // Her walk: the cluster may cover ground, never shut a pocket of free ground off from the spawn.
    const grid = blocked.slice();
    stamp(grid, [...accepted, cl].flatMap((a) => solidsOf(a).filter((p) => p.solid)));
    const seen = flood(grid);
    let lost = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const m = i * nz + j;
      if (base[m] && !seen[m] && !grid[m]) lost++; // a free cell she could reach before and cannot now: a pocket the cluster shut
    }
    if (lost > 0) return no('walk');
    return true;
  };

  const spots = anchors.flatMap((a) => anchorSpots(a).map((s) => ({ ...s, anchor: a })));
  const oldNear = (s) => old.length ? Math.min(...old.map((o) => Math.hypot(s.x - o.x, s.z - o.z))) : (Math.abs(Math.sin(s.x * 12.9898 + s.z * 78.233) * 43758.5453) % 1); // (no old clusters: a seeded shuffle, so the anchors are not taken in a row)
  spots.sort((a, b) => oldNear(a) - oldNear(b));
  for (const s of spots) {
    if (accepted.length >= N) break;
    const family = famName(s.x, s.z);
    const fpal = familyOf(PLAN, family).palette, dropped = w.drop ?? [];
    const pal = Object.fromEntries(Object.entries(fpal).map(([k, v]) => [k, v.filter((x) => !dropped.includes(x))])); // (a world's own drop list leaves the palette, so a cluster still has three)
    const cl = { x: r2(s.x), z: r2(s.z), yaw: r2(s.yaw), ...(family ? { family } : {}), pieces: composeCluster(pal, r2(s.x), r2(s.z)) };
    if (ok(cl, s.anchor)) { cl.anchor = s.anchor; accepted.push(cl); }
  }
  console.log(`${id}: ${old.length} old clusters, ${accepted.length} of ${N} placed on ${anchors.length} anchors (${spots.length} spots); refused`, why);

  // Fewer triangles than the ceiling: drop the last small piece (or the leaner) from the heaviest clusters in turn, keeping four.
  const livelyNow = (() => { let n = 0; scene.traverse((o) => { if (o.isMesh && o.name.startsWith('lively:')) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; })();
  const extra = livelyNow - tris(drawPlan(PLAN, { y: gy }));
  const clean = (cl) => { const { anchor, ...rest } = cl; void anchor; return rest; };
  const planOf = () => ({ ...PLAN, clusters: [...kept, ...accepted.map(clean)] });
  const count = () => tris(drawPlan(planOf(), { y: gy })) + extra;
  const pieceTrisOf = (cl) => tris(drawPlan({ ...PLAN, clusters: [clean(cl)], stacks: [], boxes: [], walls: [], roofs: [] }, { y: gy }));
  let t = count(), guard = 0;
  while (t > ceiling && guard++ < 200) {
    const pieceTris = (cl) => tris(drawPlan({ ...PLAN, clusters: [clean(cl)], stacks: [], boxes: [], walls: [], roofs: [] }, { y: gy }));
    const heavy = accepted.filter((cl) => cl.pieces.length > minPieces).sort((a, b) => pieceTris(b) - pieceTris(a))[0];
    if (!heavy) break;
    const one = (i) => pieceTris({ ...heavy, pieces: [heavy.pieces[i]] });
    let at = heavy.pieces.length - 1; for (let i = 1; i < heavy.pieces.length; i++) if (one(i) > one(at)) at = i; // the dearest piece goes, never the first (the big one that holds the picture)
    heavy.pieces.splice(Math.max(at, 1), 1);
    t = count();
  }
  // Still over with the fewest pieces: the dearest piece after the first becomes a small stone (never a piece twice but stones).
  for (let g = 0; t > ceiling && g < 100; g++) {
    const costOf = (cl, i) => pieceTrisOf({ ...cl, pieces: [cl.pieces[i]] });
    let best = null;
    for (const cl of accepted) for (let i = 0; i < cl.pieces.length; i++) if (!(i === 0 ? ['stone'] : ['stone', 'stick', 'branch']).includes(cl.pieces[i][0]) && (!best || costOf(cl, i) > best.c)) best = { cl, i, c: costOf(cl, i) };
    if (!best) break;
    const p = best.cl.pieces[best.i], has = (k) => best.cl.pieces.some((q) => q[0] === k); best.cl.pieces[best.i] = [best.i === 0 ? (p[0] === 'mossrock' ? 'stone' : 'mossrock') : !has('branch') ? 'branch' : !has('stick') ? 'stick' : 'stone', p[1], p[2]];
    t = count();
  }
  console.log(`${id}: lively triangles ${Math.round(livelyNow)} before, ${Math.round(t)} now (ceiling ${ceiling}); pieces ${accepted.map((c) => c.pieces.length).join(' ')}`);
  for (const cl of accepted) console.log(`  ${cl.x},${cl.z} on ${cl.anchor.stack ?? `${r2(cl.anchor.x)},${r2(cl.anchor.z)} r${r2(cl.anchor.r)}`}${cl.family ? ` (${cl.family})` : ''}: ${cl.pieces.map((p) => p[0]).join(' ')}`);
  if (accepted.length < N) { console.error(`${id}: only ${accepted.length} of ${N} clusters found a spot; plan left as it was`); process.exitCode = 1; }
  else if (!dry) {
    const file = `src/world/lively/plans/${id}.js`;
    const src = readFileSync(file, 'utf8');
    const piece = ([k, dx, dz, o]) => `['${k}', ${r2(dx)}, ${r2(dz)}${o && Object.keys(o).length ? `, { ${Object.entries(o).map(([a, b]) => `${a}: ${r2(b)}`).join(', ')} }` : ''}]`;
    const line = (cl) => `    { x: ${cl.x}, z: ${cl.z}${cl.y != null ? `, y: ${cl.y}` : ''}, yaw: ${r2(cl.yaw ?? 0)}${cl.family ? `, family: '${cl.family}'` : ''}, pieces: [${cl.pieces.map(piece).join(', ')}] },`;
    const block = `  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)\n${[...kept, ...accepted].map(line).join('\n')}\n  ],\n`;
    const out = src.replace(/  clusters: \[[^\n]*\n(?:    [^\n]*\n)*?  \],\n/, block);
    if (out === src) throw new Error('clusters block not found');
    writeFileSync(file, out);
    console.log(`${id}: wrote ${file}`);
  }
} finally { await vite.close(); }
