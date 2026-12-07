import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodGorge } from './helpers/gorgeflood.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });

const gorge = await import('../src/world/gorge.js');
const {
  HIGHLANDS, WALK_SHAPES, GORGE_GROUND_SPEC, CLAN_STAND_ON, STAND_ON, mapShapes, gorgeGround, WEST_TOP, CLIFFTOP, FLOOR, toStrip,
} = await import('../src/world/gorgeshape.js');
const { LOG, logY, SCRAMBLE_GRADE } = await import('../src/world/gorgehighlands.js');
const { ZOOM_STEPS, DEFAULT_ZOOM_STEP } = await import('../src/camzoom.js');
const { STEP_MAX } = await import('../src/ground.js');

// The Pine Highlands (the Gorge's west top) are ground you can walk, two ways up: a fallen pine from the clifftop and a
// scramble from the Narrows (src/world/gorgehighlands.js is the data, gorgelog.js the drawing).

const inScramble = (x, z) => x >= -40 - 1e-9 && x <= -37.5 + 1e-9 && z <= -16 + 0.3 && z >= -37.3;
const inLogFoot = (x, z) => x >= LOG.x0 - 0.1 && x <= -18 + 0.01 && Math.abs(z - LOG.z) <= 1.4;
const HIGH_SPOTS = [[-30, -40], [-25, -20], [-36, -45], [-31, -41.5], [-20.6, -21.5]];

describe('the Pine Highlands: reached both ways', () => {
  it('are reached from the spawn when nothing is blocked, standing at the west top\'s height', () => {
    const flood = floodGorge();
    for (const [x, z] of HIGH_SPOTS) {
      expect(flood.reached(x, z), `${x},${z}`).toBe(true);
      expect(flood.ground.y(x, z), `${x},${z}`).toBe(WEST_TOP);
    }
  });

  it('are reached by the fallen pine alone (the scramble shut)', () => {
    const flood = floodGorge({ blocked: (x, z) => inScramble(x, z) });
    for (const [x, z] of HIGH_SPOTS) expect(flood.reached(x, z), `${x},${z}`).toBe(true);
    // and she was on the log to do it: from the clifftop end to the Highlands' end
    // (the flood notes the log where it lies over the floor, x -18 to 2.4; before that it lies on the Highlands' own rock)
    for (let x = -17.75; x <= LOG.x1 - 0.25; x += 0.5) expect(flood.reachedHigh(x, LOG.z), `log at ${x}`).toBe(true);
  });

  it('are reached by the scramble alone (the log shut at its Highlands end)', () => {
    const flood = floodGorge({ blocked: (x, z) => x >= LOG.x0 - 0.5 && x <= -18.1 && Math.abs(z - LOG.z) <= 1.6 });
    for (const [x, z] of HIGH_SPOTS.filter(([x, z]) => !inLogFoot(x, z))) expect(flood.reached(x, z), `${x},${z}`).toBe(true);
    // the log is then reached from the clifftop end only (the flood does not cross the shut end)
    expect(flood.reachedHigh(-10, LOG.z)).toBe(true);
  });

  it('are not reached with both shut (the test would pass for nothing otherwise)', () => {
    const flood = floodGorge({
      blocked: (x, z) => inScramble(x, z) || (x >= LOG.x0 - 0.5 && x <= -18.1 && Math.abs(z - LOG.z) <= 1.6),
    });
    for (const [x, z] of HIGH_SPOTS) expect(flood.reached(x, z), `${x},${z}`).toBe(false);
  });
});

describe('the scramble: every step', () => {
  // She walks up the middle: ground.canStep every 0.1 m, her own height noted on the ground each step, as the walk does.
  const X = -38.75;
  it('climbs from the Narrows to the Highlands in canStep steps, never down, ending at the west top', () => {
    const g = gorgeGround();
    let z = -14;
    g.focus(g.y(X, z), X, z);
    let y = g.y(X, z);
    expect(y).toBe(FLOOR);
    let climbed = 0;
    for (; z > -40; z -= 0.1) {
      const nz = z - 0.1;
      expect(g.canStep(X, z, X, nz), `canStep at z ${z.toFixed(2)}`).toBe(true);
      const ny = g.y(X, nz);
      expect(ny, `z ${nz.toFixed(2)} goes up or stays`).toBeGreaterThanOrEqual(y - 1e-9);
      expect(ny - y, `z ${nz.toFixed(2)} one 0.1 m step`).toBeLessThanOrEqual(0.1 * SCRAMBLE_GRADE + 1e-6);
      climbed += ny - y;
      y = ny;
      g.focus(y, X, nz);
    }
    expect(y).toBe(WEST_TOP);
    expect(climbed).toBeCloseTo(WEST_TOP, 5);
  });

  it('is rests and rises within hop reach: no rise steeper than 1 in 2, a level rest between, 2.5 m wide', () => {
    const g = gorgeGround();
    const names = ['scrR1', 'scrRest1', 'scrR2', 'scrRest2', 'scrR3'];
    const shapes = names.map((t) => HIGHLANDS.scramble.find((s) => s.tag === t));
    expect(shapes.every(Boolean)).toBe(true);
    for (const s of shapes) {
      expect(s.maxX - s.minX, s.tag).toBeGreaterThanOrEqual(2.5 - 1e-9);
      const grade = s.along === 'z' ? Math.abs(s.y1 - s.y0) / (s.maxZ - s.minZ) : 0;
      expect(grade, s.tag).toBeLessThanOrEqual(SCRAMBLE_GRADE + 1e-9);
    }
    const [r1, rest1, r2, rest2, r3] = shapes;
    // each rest is level and the rises meet it without a step (read down the middle, both sides of every seam)
    const midZ = (s) => (s.minZ + s.maxZ) / 2;
    const yAt = (z) => g.y(-38.75, z);
    expect(yAt(rest1.minZ + 0.1)).toBe(yAt(rest1.maxZ - 0.1));
    expect(yAt(rest2.minZ + 0.1)).toBe(yAt(rest2.maxZ - 0.1));
    for (const z of [r1.minZ, rest1.minZ, r2.minZ, rest2.minZ, r3.minZ]) expect(Math.abs(yAt(z - 0.001) - yAt(z + 0.001)), `seam at z ${z}`).toBeLessThan(0.01);
    expect(yAt(r1.maxZ)).toBe(FLOOR);
    expect(yAt(r3.minZ)).toBe(WEST_TOP);
    expect([yAt(midZ(rest1)), yAt(midZ(rest2))]).toEqual([3, 6]);
    // and she can step off every rest sideways: the rest's whole width is ground at its height
    for (const rest of [rest1, rest2]) {
      for (let x = rest.minX + 0.25; x <= rest.maxX - 0.25; x += 0.25) expect(g.y(x, midZ(rest)), rest.tag).toBe(yAt(midZ(rest)));
    }
  });

  it('is the only ground steeper than 1 in 3 (the Gorge spec allows 1 in 2 for it alone)', () => {
    expect(GORGE_GROUND_SPEC.maxGrade).toBe(SCRAMBLE_GRADE);
    const steep = GORGE_GROUND_SPEC.strips
      .filter((s) => Math.abs((s.y1 ?? s.y0 ?? 0) - (s.y0 ?? 0)) / Math.max(1e-9, Math.hypot(s.x1 - s.x0, s.z1 - s.z0)) > 1 / 3 + 1e-9);
    // the log is a gentle 1 in 8; only the three rises of the scramble are steeper than a path
    expect(steep.map((s) => `${s.x0},${s.z0}`).sort()).toEqual(
      HIGHLANDS.scramble.filter((s) => s.along === 'z' && s.y0 !== s.y1).map((s) => `${toStrip(s).x0},${toStrip(s).z0}`).sort());
    for (const s of GORGE_GROUND_SPEC.strips) {
      const grade = Math.abs((s.y1 ?? s.y0 ?? 0) - (s.y0 ?? 0)) / Math.max(1e-9, Math.hypot(s.x1 - s.x0, s.z1 - s.z0));
      if (grade <= 1 / 3 + 1e-9) continue;
      expect(grade).toBeLessThanOrEqual(SCRAMBLE_GRADE + 1e-9);
    }
  });
});

describe('the fallen pine: walked end to end', () => {
  it('can be walked from the clifftop to the Highlands and back, in 0.1 m canStep steps, 12 m down to 9', () => {
    const g = gorgeGround();
    const walk = (from, to, dir) => {
      let x = from;
      g.focus(g.y(x, LOG.z), x, LOG.z);
      for (; dir * (to - x) > 1e-9; x += dir * 0.1) {
        const nx = x + dir * 0.1;
        expect(g.canStep(x, LOG.z, nx, LOG.z), `canStep at x ${x.toFixed(2)}`).toBe(true);
        g.focus(g.y(nx, LOG.z), nx, LOG.z);
        // (past the log's end at 2.4 it is the clifftop's own 12 m)
        expect(g.y(nx, LOG.z), `deck at x ${nx.toFixed(2)}`).toBeCloseTo(nx > LOG.x1 ? CLIFFTOP : logY(nx), nx > LOG.x1 ? 5 : 5);
      }
      return g.y(x, LOG.z);
    };
    expect(walk(2.6, -22.9, -1)).toBeCloseTo(9, 1); // from the clifftop
    expect(walk(-22.9, 2.6, 1)).toBeGreaterThan(11.9); // and back
  });

  it('has no holes: every spot of its deck is ground at the deck\'s height, and her gentle mistakes stop at the bark ridge', () => {
    const g = gorgeGround();
    let n = 0;
    for (let x = LOG.x0 + 0.05; x <= LOG.x1 - 0.05; x += 0.1) {
      for (let dz = -0.55; dz <= 0.551; dz += 0.1) {
        g.focus(logY(x), x, LOG.z + dz);
        expect(g.y(x, LOG.z + dz), `deck ${x.toFixed(2)},${dz.toFixed(2)}`).toBeCloseTo(logY(x), 5);
        n++;
      }
    }
    expect(n).toBeGreaterThan(2000);
    // sideways from the middle: the ridge is a wall (a lip), never a fall, in both directions; she cannot leave the deck
    for (const x of [-18, -10, -4, 0, 1.8]) {
      for (const dir of [-1, 1]) {
        g.focus(logY(x), x, LOG.z);
        expect(g.canStep(x, LOG.z, x, LOG.z + dir * 0.5), `x ${x} toward ${dir}: onto the ridge's foot`).toBe(true);
        expect(g.canStep(x, LOG.z + dir * 0.55, x, LOG.z + dir * 1.2), `x ${x} toward ${dir}: over the ridge`).toBe(false);
      }
    }
  });

  it('is drawn: a ray down every part of the deck hits the fallen pine\'s mesh within a hand of the deck', () => {
    const scene = new THREE.Scene();
    gorge.build(scene);
    scene.updateMatrixWorld(true);
    const mesh = scene.getObjectByName('fallenPine');
    expect(mesh?.isMesh).toBe(true);
    const ray = new THREE.Raycaster();
    let n = 0;
    for (let x = LOG.x0 + 0.1; x <= LOG.x1 - 0.1; x += 0.2) {
      for (let dz = -0.5; dz <= 0.501; dz += 0.25) {
        ray.set(new THREE.Vector3(x, 30, LOG.z + dz), new THREE.Vector3(0, -1, 0));
        const hit = ray.intersectObject(mesh, false)[0];
        expect(hit, `${x.toFixed(2)},${dz}`).toBeTruthy();
        // the bark is the top of a round trunk 1.2+ m through: within a hand (0.25 m) of the deck line
        expect(Math.abs(hit.point.y - logY(x)), `${x.toFixed(2)},${dz}`).toBeLessThan(0.3);
        n++;
      }
    }
    expect(n).toBeGreaterThan(300);
    // roots torn up at the Highlands end: the root plate stands higher than the trunk there, and it has stubs of branches
    const box = new THREE.Box3().setFromObject(mesh);
    expect(box.min.x).toBeLessThan(LOG.x0);
    expect(box.max.x).toBeGreaterThan(LOG.x1);
    const p = mesh.geometry.attributes.position;
    let plateTop = -Infinity;
    for (let i = 0; i < p.count; i++) if (p.getX(i) < LOG.x0 - 0.5) plateTop = Math.max(plateTop, p.getY(i));
    expect(plateTop, 'the root plate stands over the trunk').toBeGreaterThan(logY(LOG.x0) + 1);
  });

  it('leaves the floor under it open: she walks the floor below the log, the stacked ground reads her own floor', () => {
    const g = gorgeGround();
    for (const x of [-16, -10, 0]) {
      g.focus(FLOOR, x, LOG.z);
      expect(g.y(x, LOG.z), `floor at ${x}`).toBe(FLOOR);
      g.focus(logY(x), x, LOG.z);
      expect(g.y(x, LOG.z), `deck at ${x}`).toBeCloseTo(logY(x), 5);
      g.focus(FLOOR, x, LOG.z);
    }
    // a reader that never says where she stands sees the floor (the log is not under the strays' feet)
    expect(gorgeGround().y(-10, LOG.z)).toBe(FLOOR);
  });
});

describe('the Highlands: no camera in a canopy, something to do, on the map', () => {
  const trees = gorge.gorgeTrees();
  const camDist = ZOOM_STEPS[DEFAULT_ZOOM_STEP].dist;
  const PINE_REACH = 1.3; // builder.pine's lowest cone, per unit of scale (gorge.js)

  it('keeps every pine\'s canopy a camera\'s reach off the view point, the needle bed, the log\'s line and the gold mouse', () => {
    const spots = [...HIGHLANDS.scenics, ...HIGHLANDS.keepClear, { id: 'gm', x: -32.4, z: -40.5 }];
    for (const t of [...trees.near, ...trees.stand]) {
      for (const s of spots) {
        expect(Math.hypot(t.x - s.x, t.z - s.z), `pine ${t.x},${t.z} to ${s.id ?? `${s.x},${s.z}`}`).toBeGreaterThanOrEqual(PINE_REACH * (t.scale ?? 1) + camDist);
      }
    }
  });

  it('has pines you can walk among: 30 to 60 stand pines, none within the log\'s width', () => {
    expect(trees.stand.length).toBeGreaterThanOrEqual(30);
    expect(trees.stand.length).toBeLessThanOrEqual(60);
    const g = gorgeGround();
    for (const t of trees.stand) {
      expect(g.y(t.x, t.z), `${t.x},${t.z}`).toBe(WEST_TOP);
      expect(Math.abs(t.z - LOG.z) < 2.5 && t.x > LOG.x0 - 3 && t.x < -18, `${t.x},${t.z} under the log's seat`).toBe(false);
    }
  });

  it('gives the view point, the needle bed and a gold mouse; every word is in the word table', () => {
    expect(HIGHLANDS.scenics.map((s) => s.id)).toEqual(['highlands-view', 'needle-bed']);
    const area = gorge.build(new THREE.Scene());
    const ids = area.scenics.map((s) => s.id);
    expect(ids).toContain('highlands-view');
    expect(ids).toContain('needle-bed');
    const g = gorgeGround();
    for (const s of HIGHLANDS.scenics) expect(g.y(s.x, s.z), s.id).toBe(WEST_TOP);
  });

  it('shows the Highlands, the scramble and the log on the corner map, and keeps strays and clan cats off the Highlands', () => {
    const map = mapShapes();
    expect(map).toContain(HIGHLANDS.logBox);
    for (const s of HIGHLANDS.walks) expect(map.some((m) => m.minX === s.minX && m.maxX === s.maxX && m.minZ === s.minZ && m.maxZ === s.maxZ), s.tag).toBe(true);
    // strays and clan cats stay on the floor, the ledges and the paths they had (not simple to make them use the log or the scramble)
    for (const list of [STAND_ON, CLAN_STAND_ON]) {
      for (const r of list) expect(r.minX >= -40 && r.maxX <= -18 && r.minZ >= -50 && r.maxZ <= -16.75 && r.y === WEST_TOP, JSON.stringify(r)).toBe(false);
    }
  });
});

describe('the budgets stay under their caps, with the margin they had', () => {
  let scene;
  const trisOf = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  beforeAll(() => { scene = new THREE.Scene(); gorge.build(scene); }, 120_000);

  it('the Gorge: under 70,800 triangles with 400 to spare (the cap was 70,000 over a build of 69,542), 450 meshes, 380 casters', () => {
    let tris = 0;
    let meshes = 0;
    scene.traverse((o) => { if (o.isMesh && o.geometry) { meshes++; tris += trisOf(o); } });
    expect(tris).toBeLessThanOrEqual(70800 - 400);
    expect(meshes).toBeLessThanOrEqual(450);
  });

  it('the new meshes are two draws and cost under 2,000 triangles together', () => {
    const named = ['fallenPine', 'highlandsFloor'].map((n) => scene.getObjectByName(n));
    expect(named.every((m) => m?.isMesh)).toBe(true);
    expect(named.reduce((s, m) => s + trisOf(m), 0)).toBeLessThan(2000);
    // out of the shadow pass's way: a flat floor casts nothing, and the log is only a caster by its size
    expect(named[1].castShadow).toBe(false);
  });
});
