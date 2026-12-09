// The Pines camp and the clan camps: the one contract for the den fade, the map's camp marks and CAMP_LOOKS
// (the test diet, step 8; docs/test-diet.md). A new pass adds rows to the tables here, not a new test file.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { addCamp, CAMP_LOOKS, campLook, campDressing, RING_CLUMP_TRIS, RING_LEAF_FIRST, RING_BERRY_TRIS, caneTris, HIGHROCK_TRIS, NEST_TRIS } = await import('../src/world/camp.js');
const { gorgeGround } = await import('../src/world/gorgeshape.js');
const { campLayout } = await import('../src/world/camplayout.js');
const { ROCK } = await import('../src/placestory/longdry/pinesground.js');
const { createTreeFade, findFadeOccluders } = await import('../src/treefade.js');
const { CLAN_COLOURS } = await import('../src/clancast.js');
const { LAND } = await import('../src/territories.js');
const { CAMP_MARK } = await import('../src/ui/territorymap.js');

const CAMPS = ['woods', 'river', 'moor', 'pines'];
const ALL = [...CAMPS, 'gorge'];

// position.count of each camp geometry, recorded on the code before
// polish-camps3 (addCamp into a fresh Scene, { colliders: [] }; the Gorge with
// its ground). The clearing is 57 since polish-camps4 (two-ring fading disc; was 30).
// The rock is 3 * HIGHROCK_TRIS since polish-camps5 (the layered, mossy
// Highrock; was 348, 116 triangles). The nests are 1620 since polish-camps6
// (6 x 90 triangles: the moss cup and its bracken fronds; was 1260, 6 x 70,
// the polish-camps5 dome).
const BASE_VERTS = {
  woods: { campDen: 3474, campRock: 3 * HIGHROCK_TRIS, campNests: 1620, campClearing: 57 },
  river: { campDen: 3474, campRock: 3 * HIGHROCK_TRIS, campNests: 1620, campClearing: 57 },
  moor: { campDen: 3474, campRock: 3 * HIGHROCK_TRIS, campNests: 1620, campClearing: 57 },
  pines: { campDen: 3474, campRock: 3 * HIGHROCK_TRIS, campNests: 1620, campClearing: 57 },
  gorge: { campBedding: 1620, campRock: 3 * HIGHROCK_TRIS },
};

const built = new Map(); // each camp is built once; the rows below only read it
const build = (a) => {
  if (!built.has(a)) {
    const scene = new THREE.Scene();
    addCamp(scene, a === 'gorge' ? { colliders: [], ground: gorgeGround() } : { colliders: [] }, a);
    built.set(a, scene);
  }
  return built.get(a);
};
const distinct = (xs) => new Set(xs).size === xs.length;
const lin = (hex) => new THREE.Color(hex);
const sameColor = (col, i, c) => Math.abs(col.getX(i) - c.r) < 1e-6
  && Math.abs(col.getY(i) - c.g) < 1e-6 && Math.abs(col.getZ(i) - c.b) < 1e-6;

describe('CAMP_LOOKS', () => {
  it('every clan camp has its own look', () => {
    expect(Object.isFrozen(CAMP_LOOKS)).toBe(true);
    for (const a of ALL) {
      const L = CAMP_LOOKS[a];
      expect(L, a).toBeDefined();
      expect(campLook(a)).toBe(L);
      for (const k of ['ring', 'den', 'floor', 'nest']) expect(L[k], `${a} ${k}`).toBeDefined();
      expect(Number.isInteger(L.rock)).toBe(true);
      expect(['sand', 'gravel', 'grass']).toContain(L.floor.surface);
    }
    expect(distinct(CAMPS.map((a) => CAMP_LOOKS[a].floor.color))).toBe(true);
    expect(distinct(ALL.map((a) => CAMP_LOOKS[a].rock))).toBe(true);
    expect(distinct(CAMPS.map((a) => CAMP_LOOKS[a].ring.greens[0]))).toBe(true);
    expect(campLook('legacy-x')).toEqual(CAMP_LOOKS.woods);
    expect(campLook(undefined)).toEqual(CAMP_LOOKS.woods);
    expect(campLook('__proto__')).toEqual(CAMP_LOOKS.woods);
  });

  it('addCamp paints the floor and the rock in the clan\'s colours', () => {
    for (const a of CAMPS) {
      const scene = build(a);
      const look = CAMP_LOOKS[a];
      const clearing = scene.getObjectByName('campClearing');
      for (const m of [clearing.material].flat()) {
        expect(m.color.getHex(), a).toBe(look.floor.color);
        expect(m.map?.name, a).toBe(`surface:${look.floor.surface}`);
      }
      expect(scene.getObjectByName('campRock').material.color.getHex(), a).toBe(look.rock);
    }
    expect(CAMP_LOOKS.river.floor.surface).toBe('gravel');
    expect(build('gorge').getObjectByName('campRock').material.color.getHex()).toBe(0xb8825a);
  }, 120_000);

  it('the ring carries the clan\'s specks as whole facets', () => {
    for (const a of CAMPS) {
      const look = CAMP_LOOKS[a];
      const col = build(a).getObjectByName('campRing').geometry.attributes.color;
      const tris = col.count / 3;
      // clump triangles (RING_CLUMP_TRIS a clump) come first in the merged ring,
      // the canes' after them
      const clumpTris = RING_CLUMP_TRIS * campDressing(a, []).ring.clumps.length;
      expect(tris, a).toBeGreaterThan(clumpTris);
      const specks = look.ring.specks.map(([hex, share]) => ({ c: lin(hex), share, n: 0 }));
      for (let t = 0; t < tris; t++) {
        for (const s of specks) {
          const hits = [0, 1, 2].filter((k) => sameColor(col, t * 3 + k, s.c)).length;
          expect(hits === 0 || hits === 3, `${a} tri ${t}: ${hits} speck corners`).toBe(true);
          if (hits === 3) {
            expect(t, `${a} speck on a cane triangle`).toBeLessThan(clumpTris);
            s.n++;
          }
        }
      }
      for (const s of specks) {
        expect(s.n, `${a} ${s.c.getHexString()}`).toBeGreaterThanOrEqual(1);
        expect(s.n / clumpTris, `${a} ${s.c.getHexString()}`).toBeLessThanOrEqual(1.5 * s.share);
      }
    }
  }, 120_000);

  it('each fruiting clump carries berries in the clan\'s fruit colours, the rest green buds', () => {
    // a corner whose colour is `base` times one factor in [lo, hi]
    const scaledAt = (col, i, base, lo, hi) => {
      const k = [col.getX(i) / base.r, col.getY(i) / base.g, col.getZ(i) / base.b];
      return k.every((v) => v >= lo - 1e-4 && v <= hi + 1e-4 && Math.abs(v - k[0]) < 1e-3);
    };
    for (const a of CAMPS) {
      const look = CAMP_LOOKS[a];
      const fruits = look.ring.fruit.map(([hex]) => lin(hex));
      // a clump out of fruit: its berries are buds, one of its greens × 0.7
      const buds = look.ring.greens.map((hex) => lin(hex).multiplyScalar(0.7));
      const col = build(a).getObjectByName('campRing').geometry.attributes.color;
      const n = campDressing(a, []).ring.clumps.length;
      let fruiting = 0;
      for (let c = 0; c < n; c++) {
        // the berries are the last RING_BERRY_TRIS triangles of each clump's
        const first = (c + 1) * RING_CLUMP_TRIS - RING_BERRY_TRIS;
        const verts = [];
        for (let v = first * 3; v < (first + RING_BERRY_TRIS) * 3; v++) verts.push(v);
        const fruit = verts.every((v) => fruits.some((f) => scaledAt(col, v, f, 0.9, 1.1)));
        const bud = buds.some((b) => verts.every((v) => sameColor(col, v, b)));
        expect(fruit !== bud, `${a} clump ${c}: fruit ${fruit}, bud ${bud}`).toBe(true);
        if (fruit) fruiting++;
      }
      expect(Math.abs(fruiting / n - look.ring.fruitShare), `${a} ${fruiting}/${n}`).toBeLessThanOrEqual(0.15);
    }
  }, 120_000);

  // polish-camps5: rounder berries and softly shaded crown lumps
  it('berries are at least 0.06 m across', () => {
    for (const a of CAMPS) {
      const pos = build(a).getObjectByName('campRing').geometry.attributes.position;
      const n = campDressing(a, []).ring.clumps.length;
      const vs = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => new THREE.Vector3());
      for (let c = 0; c < n; c++) {
        const first = ((c + 1) * RING_CLUMP_TRIS - RING_BERRY_TRIS) * 3;
        for (let b = 0; b < 3; b++) {
          for (let k = 0; k < 9; k++) vs[k].fromBufferAttribute(pos, first + b * 9 + k);
          let far = 0;
          for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) far = Math.max(far, vs[i].distanceTo(vs[j]));
          expect(far, `${a} clump ${c} berry ${b}`).toBeGreaterThanOrEqual(0.06);
        }
      }
    }
  }, 120_000);

  it('crown lump normals point away from their lump\'s centre', () => {
    const g = new THREE.Vector3();
    const v = new THREE.Vector3();
    const nv = new THREE.Vector3();
    for (const a of CAMPS) {
      const geo = build(a).getObjectByName('campRing').geometry;
      const pos = geo.attributes.position;
      const nor = geo.attributes.normal;
      const n = campDressing(a, []).ring.clumps.length;
      for (let c = 0; c < n; c++) {
        for (let k = 0; k < 3; k++) {
          const first = (c * RING_CLUMP_TRIS + 20 + k * 8) * 3;
          g.set(0, 0, 0);
          for (let i = 0; i < 24; i++) g.add(v.fromBufferAttribute(pos, first + i));
          g.multiplyScalar(1 / 24);
          for (let i = 0; i < 24; i++) {
            v.fromBufferAttribute(pos, first + i).sub(g).normalize();
            nv.fromBufferAttribute(nor, first + i);
            expect(nv.dot(v), `${a} clump ${c} lump ${k} vertex ${i}`).toBeGreaterThan(Math.cos(Math.PI / 3));
          }
        }
      }
    }
  }, 120_000);

  it('leaf cards face outward', () => {
    const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    for (const a of CAMPS) {
      const pos = build(a).getObjectByName('campRing').geometry.attributes.position;
      const cs = campDressing(a, []).ring.clumps;
      cs.forEach((c, ci) => {
        // after the core (20) and the crowns (24): nine one-triangle leaves (polish-campring)
        for (let l = 0; l < 9; l++) {
          const t = ci * RING_CLUMP_TRIS + RING_LEAF_FIRST + l;
          for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(pos, t * 3 + k);
          const n = e1.subVectors(p[1], p[0]).cross(e2.subVectors(p[2], p[0]));
          const mx = (p[0].x + p[1].x + p[2].x) / 3 - c.x;
          const my = (p[0].y + p[1].y + p[2].y) / 3;
          const mz = (p[0].z + p[1].z + p[2].z) / 3 - c.z;
          expect(n.x * mx + n.y * my + n.z * mz, `${a} clump ${ci} leaf ${l}`).toBeGreaterThan(0);
        }
      });
    }
  }, 120_000);

  // polish-camps5: a low moss dome with bracken fronds round it; polish-camps6
  // made it a cup: a raised rim round a dark hollow
  it('each nest is a moss cup with a bracken rim, 90 triangles', () => {
    for (const a of ALL) {
      const scene = build(a);
      const nests = scene.getObjectByName(a === 'gorge' ? 'campBedding' : 'campNests');
      const pos = nests.geometry.attributes.position;
      const col = nests.geometry.attributes.color;
      const centres = a === 'gorge' ? null : campDressing(a, []).nests;
      const per = pos.count / 6;
      expect(NEST_TRIS, a).toBe(90);
      expect(per / 3, a).toBe(NEST_TRIS);
      const brk = lin(CAMP_LOOKS[a].nest.bracken);
      let bracken = false;
      for (let i = 0; i < pos.count; i++) {
        const k = [col.getX(i) / brk.r, col.getY(i) / brk.g, col.getZ(i) / brk.b];
        if (k.every((v) => v >= 0.85 - 1e-4 && v <= 1.1 + 1e-4 && Math.abs(v - k[0]) < 1e-3)) bracken = true;
      }
      expect(bracken, `${a} bracken`).toBe(true);
      for (let n = 0; n < 6; n++) {
        const lo = n * per;
        let cx = 0; let cz = 0; let minY = Infinity;
        for (let i = lo; i < lo + per; i++) { cx += pos.getX(i); cz += pos.getZ(i); minY = Math.min(minY, pos.getY(i)); }
        cx /= per; cz /= per;
        if (centres) { // flat camps: the dressing's own spot
          const c = centres.reduce((b, q) => (Math.hypot(q.x - cx, q.z - cz) < Math.hypot(b.x - cx, b.z - cz) ? q : b));
          cx = c.x; cz = c.z;
        }
        // every face turned up to the game camera (FrontSide): the 70 cup
        // faces and the 20 frond faces all have a geometric normal with y > 0
        const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
        const e1 = new THREE.Vector3(); const e2 = new THREE.Vector3();
        let down = '';
        for (let t = 0; t < NEST_TRIS; t++) {
          for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(pos, lo + t * 3 + k);
          const nrm = e1.subVectors(p[1], p[0]).cross(e2.subVectors(p[2], p[0]));
          if (!(nrm.y > 0) && !down) down = `${a} nest ${n} ${t < 70 ? 'cup' : 'frond'} face ${t} normal y ${nrm.y}`;
        }
        expect(down, `${a} nest ${n} faces up`).toBe('');
        const top = a === 'gorge' ? 0.5 : 1; // the ledge's pressed nests
        for (let i = lo; i < lo + per; i++) {
          const d = Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz);
          const h = pos.getY(i) - minY;
          expect(d, `${a} reach`).toBeLessThanOrEqual(0.35 + 0.12 + 0.03);
          expect(h, `${a} height`).toBeLessThanOrEqual(0.16 * top + 1e-4);
          if (d < 0.2) expect(h, `${a} middle`).toBeLessThanOrEqual(0.06 * top + 1e-4);
        }
        // a cup: the rim stands above the hollow, and the hollow is darker
        let rimY = -Infinity; let midY = 0; let midN = 0; let midL = 0; let rimL = 0; let rimN = 0;
        const lum = (i) => 0.2126 * col.getX(i) + 0.7152 * col.getY(i) + 0.0722 * col.getZ(i);
        for (let i = lo; i < lo + NEST_TRIS * 3 - 60; i++) { // the cup's corners, not the fronds'
          const d = Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz);
          if (d < 0.16) { midY += pos.getY(i); midL += lum(i); midN++; }
          if (d > 0.29 && d < 0.35) { rimY = Math.max(rimY, pos.getY(i)); rimL += lum(i); rimN++; }
        }
        expect(rimY - midY / midN, `${a} nest ${n} cup`).toBeGreaterThan(0.07 * top);
        expect(midL / midN, `${a} nest ${n} hollow`).toBeLessThan(0.7 * rimL / rimN);
      }
    }
  }, 120_000);

  it('the den and the nests take the clan\'s colours', () => {
    const denCols = {};
    for (const a of ALL) {
      const scene = build(a);
      if (a !== 'gorge') denCols[a] = Array.from(scene.getObjectByName('campDen').geometry.attributes.color.array);
      const nests = scene.getObjectByName(a === 'gorge' ? 'campBedding' : 'campNests');
      const col = nests.geometry.attributes.color;
      const moss = lin(CAMP_LOOKS[a].nest.moss);
      let found = false;
      for (let i = 0; i < col.count && !found; i++) {
        const k = [col.getX(i) / moss.r, col.getY(i) / moss.g, col.getZ(i) / moss.b];
        found = k.every((v) => v >= 0.8 - 1e-4 && v <= 1.15 + 1e-4 && Math.abs(v - k[0]) < 1e-3);
      }
      expect(found, a).toBe(true);
    }
    for (let i = 0; i < CAMPS.length; i++) {
      for (let j = i + 1; j < CAMPS.length; j++) {
        expect(denCols[CAMPS[i]], `${CAMPS[i]}/${CAMPS[j]}`).not.toEqual(denCols[CAMPS[j]]);
      }
    }
  }, 120_000);

  it('the ring canes and the den frame take the clan\'s colours', () => {
    // some vertex whose colour is `base` times one factor in [lo, hi]
    const scaled = (col, base, lo, hi) => {
      for (let i = 0; i < col.count; i++) {
        const k = [col.getX(i) / base.r, col.getY(i) / base.g, col.getZ(i) / base.b];
        if (k.every((v) => v >= lo - 1e-4 && v <= hi + 1e-4 && Math.abs(v - k[0]) < 1e-3)) return true;
      }
      return false;
    };
    const rings = {};
    for (const a of CAMPS) {
      const scene = build(a);
      const look = CAMP_LOOKS[a];
      const ring = scene.getObjectByName('campRing').geometry.attributes.color;
      rings[a] = Array.from(ring.array);
      expect(scaled(ring, lin(look.ring.strand), 0.85, 1.15), `${a} cane`).toBe(true);
      const den = scene.getObjectByName('campDen').geometry.attributes.color;
      expect(scaled(den, lin(look.den.frame), 0.8, 1.2), `${a} den frame`).toBe(true);
    }
    expect(rings.woods).not.toEqual(rings.pines);
  }, 120_000);

  it('no new vertices', () => {
    for (const a of ALL) {
      const scene = build(a);
      // the ring: RING_CLUMP_TRIS triangles a clump and caneTris a cane (6 a
      // segment, 3 a thorn; polish-brambles), no more than 19,500 vertices (polish-campring: +3 leaf cards a clump; was 18,600)
      if (a !== 'gorge') {
        const { clumps, canes } = campDressing(a, []).ring;
        const caneT = canes.reduce((n, c) => n + caneTris(c), 0);
        const ring = scene.getObjectByName('campRing').geometry.attributes.position.count;
        expect(ring, `${a} campRing`).toBe(3 * (RING_CLUMP_TRIS * clumps.length + caneT));
        expect(ring, `${a} campRing`).toBeLessThanOrEqual(19500);
      }
      for (const [name, n] of Object.entries(BASE_VERTS[a])) {
        expect(scene.getObjectByName(name).geometry.attributes.position.count, `${a} ${name}`).toBe(n);
      }
    }
  }, 120_000);

  it('the same camp twice is the same colours', () => {
    const a = build('moor').getObjectByName('campRing').geometry.attributes.color.array;
    const sc = new THREE.Scene();
    addCamp(sc, { colliders: [] }, 'moor');
    const b = sc.getObjectByName('campRing').geometry.attributes.color.array;
    expect(Array.from(a)).toEqual(Array.from(b));
  }, 120_000);
});

// ---------- the den and the camera (was campdenfade.test.js) ----------
function pinesScene() {
  const scene = new THREE.Scene();
  addCamp(scene, { colliders: [] }, 'pines');
  return scene;
}

describe('the Pines camp den and the camera', () => {
  it('is tagged for the camera fade, placed at the den, with its mesh still drawn at the den', () => {
    const scene = pinesScene();
    const L = campLayout('pines');
    const entries = findFadeOccluders(scene);
    const e = entries.find((q) => q.obj.name === 'campDen');
    expect(e).toBeTruthy();
    expect(Math.hypot(e.x - L.den.x, e.z - L.den.z)).toBeLessThan(1e-6);
    const box = new THREE.Box3().setFromObject(e.obj);
    expect(Math.abs((box.min.x + box.max.x) / 2 - L.den.x)).toBeLessThan(0.3);
    expect(Math.abs((box.min.z + box.max.z) / 2 - L.den.z)).toBeLessThan(0.3);
    expect(e.top).toBeGreaterThan(L.den.r * 0.8);
  });

  it('lies on the camera line behind the kittens\' rock, and fades there', () => {
    const scene = pinesScene();
    const L = campLayout('pines');
    // the den is within a cat-length of the rock's south side line (x), 2 m behind the rock
    expect(Math.abs(L.den.x - ROCK.x)).toBeLessThan(0.5);
    expect(L.den.z - ROCK.z).toBeGreaterThan(1.5);
    const fade = createTreeFade(findFadeOccluders(scene));
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
    cam.position.set(ROCK.x, 0.9, L.den.z + 1.4); // low, south of the den, looking north at the rock
    fade.update(1, cam, { x: ROCK.x, y: 0.35, z: ROCK.z });
    const den = scene.getObjectByName('campDen');
    expect(fade.faded().has(den)).toBe(true);
  });
});

describe('the den and the real follow camera at the kittens\' rock (390 x 844)', () => {
  it('is faded, from every heading and zoom, while it would fill the lower screen', async () => {
    const { createPlayer } = await import('../src/player.js');
    const scene = pinesScene();
    const den = scene.getObjectByName('campDen');
    const fade = createTreeFade(findFadeOccluders(scene));
    const camera = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
    const player = createPlayer(camera, { addEventListener() {} }, { headless: true });
    const cat = new THREE.Group();
    cat.position.set(ROCK.x, 0.155, ROCK.z);
    player.setAvatar(cat, 3.5);
    const pos = den.geometry.attributes.position;
    const v = new THREE.Vector3();
    for (const zoom of [0.5, 1, 1.5]) for (const yaw of [0, 0.5, -0.5, 1.5, 3.14]) {
      player.setViewYaw(yaw);
      player.setCameraZoom(zoom, { instant: true });
      player.enable();
      for (let i = 0; i < 5; i++) player.update(1 / 60, [], { minX: -999, maxX: 999, minZ: -999, maxZ: 999 }, []);
      camera.updateMatrixWorld(true);
      let low = 0;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(den.matrixWorld).project(camera);
        if (v.z > -1 && v.z < 1 && Math.abs(v.x) < 1 && v.y < -0.2) low++;
      }
      for (let i = 0; i < 20; i++) fade.update(0.1, camera, { x: ROCK.x, y: 0.35, z: ROCK.z });
      // either it does not reach the bottom 40% of the screen, or it is faded
      expect(low === 0 || fade.faded().has(den), `zoom ${zoom} yaw ${yaw}`).toBe(true);
    }
  });

  it('comes back when she leaves', () => {
    const scene = pinesScene();
    const den = scene.getObjectByName('campDen');
    const fade = createTreeFade(findFadeOccluders(scene));
    const cam = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
    cam.position.set(ROCK.x, 3, ROCK.z + 4.4);
    fade.update(1, cam, { x: ROCK.x, y: 0.35, z: ROCK.z });
    expect(fade.faded().has(den)).toBe(true);
    cam.position.set(ROCK.x, 3, ROCK.z - 20);
    for (let i = 0; i < 10; i++) fade.update(0.1, cam, { x: ROCK.x, y: 0.35, z: ROCK.z - 15 });
    expect(fade.faded().has(den)).toBe(false);
  });
});

// ---------- the camp marks on the territory map (was campmarks.test.js) ----------
function lum(hex) {
  const v = parseInt(hex.slice(1), 16);
  const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => {
    const s = x / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('camp marks on the territory map', () => {
  for (const [clan, colour] of Object.entries(CLAN_COLOURS)) {
    it(`${clan}'s dome (${colour}) stands out from its badge`, () => {
      expect(contrast(colour, CAMP_MARK.badge)).toBeGreaterThanOrEqual(3);
    });
    it(`${clan}'s badge edge stands out from its own land (${LAND[clan]})`, () => {
      expect(contrast(CAMP_MARK.edge, LAND[clan])).toBeGreaterThanOrEqual(3);
    });
    it(`the mine and ally rings have an edge that reads on ${clan}'s land`, () => {
      expect(contrast(CAMP_MARK.ringEdge, LAND[clan])).toBeGreaterThanOrEqual(3);
      // and the gold and white rings themselves read against that edge
      expect(contrast(CAMP_MARK.mine, CAMP_MARK.ringEdge)).toBeGreaterThanOrEqual(3);
      expect(contrast(CAMP_MARK.ally, CAMP_MARK.ringEdge)).toBeGreaterThanOrEqual(3);
    });
  }
});

describe('camp mark markup', async () => {
  const { renderWorldMapHtml } = await import('../src/ui/territorymap.js');
  const { WORLD, COAST } = await import('../src/worldmap.js');
  it('draws ring edge, ring, badge, then the dome, in that order', () => {
    // A hand-built model region is enough: campHtml only reads r.camp.
    const html = renderWorldMapHtml({
      world: WORLD, coast: COAST, gateways: [],
      regions: [{ id: 'pines', x: 300, y: 200, r: 120, status: 'built', areaId: 'pines', name: 'Pines', line: '',
        camp: { x: 300, y: 200, color: CLAN_COLOURS.pines, mine: true, ally: false } }],
      river: [[0, 0], [10, 10], [20, 0]], lake: [[0, 0], [10, 10], [20, 0]], pond: { x: 0, y: 0, r: 1 },
      paths: {}, bridge: [[0, 0], [1, 1]], island: { status: 'soon', outline: [[0, 0], [1, 1], [2, 0]], name: 'i', line: '' },
      star: { x: 0, y: 0 },
    });
    const g = html.slice(html.indexOf('<g class="tm-camp'));
    const order = ['tm-camp-ring-edge', 'tm-camp-ring"', 'tm-camp-badge', 'tm-camp-dome'].map((c) => g.indexOf(c));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(g).toContain(`stroke="${CAMP_MARK.mine}"`);
  });
});
