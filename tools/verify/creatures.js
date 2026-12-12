// The creature contact sheet (tools/verify/creatures.html): every living thing and person the places draw, built by the
// game's own builders and shown from the side and three-quarter. A source either returns one creature ('one') or a whole
// system's scene, which is split into the separate shapes that stand in it ('many'). Pictures: creatures-shot.mjs.
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const FLAT = { flat: true, y: () => 0, slide() {}, sameLevel: () => true, normal: () => new THREE.Vector3(0, 1, 0) };
const stub = () => new Proxy(function () {}, { get: (_t, k) => (k === 'then' || k === Symbol.toPrimitive ? undefined : stub()), apply: () => undefined });
let seed = 7;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const tier = { rung: 4, name: 'high', shadows: true };

// ---- baking: every triangle of an object, in world space, with its colour ----
function bake(root) {
  root.updateMatrixWorld(true);
  const parts = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    const g = o.geometry, pos = g.attributes.position, idx = g.index, mats = [].concat(o.material);
    const n = o.isInstancedMesh ? o.count : 1;
    for (let inst = 0; inst < n; inst++) {
      const m = o.matrixWorld.clone();
      if (o.isInstancedMesh) { const im = new THREE.Matrix4(); o.getMatrixAt(inst, im); m.multiply(im); }
      const P = [], C = [];
      const count = Math.min(idx ? idx.count : pos.count, g.drawRange.count);
      const v = V();
      const ic = o.isInstancedMesh && o.instanceColor ? new THREE.Color().fromBufferAttribute(o.instanceColor, inst) : null;
      for (let i = 0; i < count; i++) {
        const a = idx ? idx.getX(i) : i;
        if (o.isSkinnedMesh) o.getVertexPosition(a, v); else v.fromBufferAttribute(pos, a);
        v.applyMatrix4(m);
        P.push(v.x, v.y, v.z);
        const group = g.groups.find((q) => i >= q.start && i < q.start + q.count);
        const mat = mats[group?.materialIndex ?? 0] ?? mats[0];
        const c = (mat?.color ?? new THREE.Color(1, 1, 1)).clone();
        if (mat?.vertexColors && g.attributes.color) c.multiply(new THREE.Color().fromBufferAttribute(g.attributes.color, a));
        if (ic) c.multiply(ic);
        C.push(c.r, c.g, c.b);
      }
      const ok = P.every((q) => Number.isFinite(q) && Math.abs(q) < 900);
      if (P.length >= 9 && ok) parts.push({ P, C });
    }
  });
  return parts;
}

const boxOf = (P) => { const b = new THREE.Box3(); const v = V(); for (let i = 0; i < P.length; i += 3) b.expandByPoint(v.set(P[i], P[i + 1], P[i + 2])); return b; };

// Connected pieces of one part (shared corners), then pieces that touch, as one creature.
function cluster(parts, gap) {
  const pieces = [];
  for (const { P, C } of parts) {
    const up = [];
    const find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
    const seen = new Map();
    const tri = [];
    for (let t = 0; t < P.length / 9; t++) {
      up[t] = t;
      for (let k = 0; k < 3; k++) {
        const key = [0, 1, 2].map((j) => Math.round(P[t * 9 + k * 3 + j] * 500)).join();
        if (seen.has(key)) up[find(t)] = find(seen.get(key)); else seen.set(key, t);
      }
    }
    for (let t = 0; t < P.length / 9; t++) {
      const r = find(t);
      (tri[r] ??= { P: [], C: [] }).P.push(...P.slice(t * 9, t * 9 + 9));
      tri[r].C.push(...C.slice(t * 9, t * 9 + 9));
    }
    for (const p of tri) if (p) pieces.push({ ...p, box: boxOf(p.P).expandByScalar(gap) });
  }
  let groups = [];
  for (const p of pieces) {
    let g = { P: [...p.P], C: [...p.C], box: p.box.clone() };
    for (let merged = true; merged;) {
      merged = false;
      groups = groups.filter((o) => {
        if (!o.box.intersectsBox(g.box)) return true;
        g.P = g.P.concat(o.P); g.C = g.C.concat(o.C); g.box.union(o.box); merged = true;
        return false;
      });
    }
    groups.push(g);
  }
  return groups;
}

// ---- the sources ------------------------------------------------------------
const world = (n) => import(/* @vite-ignore */ `../../src/world/${n}.js`);
const src = (n) => import(/* @vite-ignore */ `../../src/${n}.js`);

async function system(make) {
  const scene = new THREE.Scene();
  const made = await make(scene);
  for (const r of [].concat(made ?? [])) {
    const o = r?.isObject3D ? r : r?.group ?? r?.root ?? r?.object ?? r?.mesh;
    if (o?.isObject3D && !o.parent) scene.add(o);
  }
  try { made?.update?.(0.016, 1, V().set(500, 0, 500), V().set(500, 0, 500)); } catch { /* the rest pose will do */ }
  return scene;
}

const ctxOf = (scene, more = {}) => ({ scene, tier, rung: 4, reducedMotion: false, ground: FLAT, colliders: [], perches: [], rng, audio: null, log: stub(), progression: null, camera: new THREE.PerspectiveCamera(), ...more });

const critter = (type, moving) => async () => { await src('crittermodels'); const g = (await src('critters')).buildCritter(type, { x: 0, z: 0 }); g.userData.pose?.(Boolean(moving), 0.09); return g; };
const farm = (fn, ...args) => async () => {
  const m = await src('farmmodels');
  return m[fn](...args, new THREE.MeshLambertMaterial({ vertexColors: true })).group;
};

async function jobSources(out) {
  const tools = await src('jobs/tools');
  const { buildCat, animateCat } = await src('cat/model').then(async (m) => ({ buildCat: m.buildCat, animateCat: (await src('cat/animator')).animateCat }));
  const critters = await src('critters');
  const { litMaterial } = await src('render/materials');
  const { phrase, addPhrases } = await src('clanphrases');
  await src('crittermodels');
  tools.useJobTools({ THREE, phrase, addPhrases, buildCat, animateCat, aimHead: () => {}, buildCritter: critters.buildCritter, litMaterial, recordJobDone() {} });
  const live = await src('jobs/kindslive');
  const { createPeopleKit } = await src('people/index');
  const ids = ['docks', 'reef', 'woods', 'park', 'neighborhood', 'farm', 'market', 'fair', 'roofs', 'seaside', 'house', 'lighthouse', 'treehouse', 'greenhouse', 'jungle', 'crystal', 'moon', 'snowville', 'moor', 'river', 'pines', 'gorge'];
  for (const id of ids) {
    await src(`jobs/places/${id}`).catch((e) => out.errors.push(`${id}: ${e.message}`));
    await src(`jobs/places/${id}acts`).then((m) => { try { m.register?.(); } catch { /* registered by the place file */ } }).catch(() => {});
  }
  const types = 'crystal-bat crystal-bugs crystal-lumi dock-rat dock-kitten docks-villager fair-juggler fair-gull fair-teller farm-kitten farm-mum green-gardener green-bird house-mochi house-dog house-ward house-robin house-mouse jungle-macaw jungle-chick light-crab light-biscuit market-seller market-stray market-ward moon-pip moon-quiet moon-moonling moor-lark moor-lookout moor-ward moor-little park-squirrel park-girl park-woman park-butterfly pines-duck pines-owl pines-frog river-duck river-duckling river-kingfisher roofs-pigeon roofs-child seaside-gull seaside-ward seaside-glider seaside-kid snow-baker snow-robin snow-fox snow-ward tree-kid tree-owl tree-ward woods-cat woods-mouse woods-old hood-squirrel hood-dog hood-ward reef-sela reef-hatchling reef-octo reef-school reef-divers'.split(' ');
  for (const type of types) {
    out.push({
      name: `job: ${type}`, one: async () => {
        const scene = new THREE.Scene();
        const actorCtx = { scene, people: createPeopleKit({ camera: new THREE.PerspectiveCamera(), reducedMotion: true }), reducedMotion: true, groundY: () => 0 };
        const k = { actorCtx, scene, reduced: true, groundY: () => 0, note() {}, cues: stub(), sparkle: stub(), session: { cat: { position: V() } }, seed: 1, saved: () => null, now: () => 0 };
        for (const a of live.makeCast(k, [{ type, who: 'a', at: { x: 0, y: 0, z: 0 }, sandwich: true }]).all) a.update?.(0.016);
        return scene;
      },
    });
  }
}

async function sources() {
  const out = Object.assign([], { errors: [] });
  const one = (name, fn) => out.push({ name, one: fn });
  const many = (name, fn, o = {}) => out.push({ name, many: fn, ...o });
  // walk animals (src/critters.js)
  for (const t of ['squirrel', 'mouse', 'rat', 'rabbit', 'frog', 'bird', 'seagull', 'duck', 'crab', 'goat', 'butterfly', 'firefly']) one(`walk animal: ${t}`, critter(t));
  // cats
  one('cat: tabby (every street, stray, den and clan cat)', async () => (await src('cat/model')).buildCat('tabby'));
  one('cat: chicken', async () => (await src('cat/model')).buildCat('chicken'));
  // people
  for (const [i, kind] of [[1, 'adult'], [5, 'child']]) {
    one(`people kit: ${kind} (villagers, keepers, visitors)`, async () => {
      const { createPeopleKit } = await src('people/index');
      const spot = createPeopleKit({ camera: new THREE.PerspectiveCamera() }).buildSpot({ x: i, z: 3, kind });
      return spot.people[kind === 'child' ? spot.people.length - 1 : 0].figure;
    });
  }
  // farm
  one('farm: cow', farm('buildCow', 'patches'));
  one('farm: goat', farm('buildGoat', 'white'));
  one('farm: sheepdog', farm('buildSheepdog'));
  one('farm: hen', farm('buildHen', 0xf2eee6));
  one('farm: owl', farm('buildOwl'));
  one('farm: barn cat', farm('buildBarnCat'));
  // other single creatures
  one('yard dog (Neighbourhood)', async () => system(async (scene) => (await src('yarddog')).createYardDog(scene, { x: 0, z: 0, r: 4, kennel: { x: 3, z: 3 } }, ctxOf(scene))));
  one('gold mouse', async () => system(async (scene) => (await src('goldmice')).createGoldMice(scene, 'park', new Set(), { rng })), true);
  for (const k of ['cock', 'hen', 'fledge']) one(`Park story bird: ${k}`, async () => (await src('placestory/park/birds')).createBird(k).group);
  one('Roofs story: magpie', async () => (await src('placestory/roofs/magpie')).createMagpie().group);
  one('Long Dry: beaver', async () => { const b = (await src('placestory/longdry/beavers')).buildBeaver(); return b.group ?? b; });
  one('Moon: Pip', async () => { const p = (await world('moonpip')).buildPip(); return p.group ?? p.root ?? p; });
  one('Reef: Sela the turtle', async () => { const p = (await world('reefsela')).buildSela(); return p.group ?? p.mesh ?? p; });
  for (const k of ['fox', 'owl', 'frog', 'rabbit']) one(`tunnel cue animal: ${k}`, async () => (await world('tunnelend')).buildCueAnimal(k));
  // whole systems, split into the shapes that stand in them
  for (const t of ['squirrel', 'mouse', 'rat']) one(`walk animal: ${t} (scampering)`, critter(t, true));
  many('Snowville critters', () => system(async (s) => (await world('snowvillecritters')).createSnowvilleCritters(ctxOf(s))));
  many('Snowville folk', () => system(async (s) => { const m = await world('snowvillefolk'); return m.createFolk({ put: (o) => s.add(o), rung: 'high' }); }));
  many('Crystal Hollow critters', () => system(async (s) => (await world('crystalcritters')).createCrystalCritters(ctxOf(s))));
  many('Jungle critters', () => system(async (s) => (await world('junglecritters')).createJungleCritters(ctxOf(s))));
  many('Jungle beauty creatures', () => system(async () => (await world('junglebeauty5')).createCreatures('high')));
  many('Reef critters', () => system(async (s) => (await world('reefcritters')).createReefCritters(ctxOf(s))));
  many('Reef seals', () => system(async (s) => (await world('reefsealslive')).createReefSealsLife(ctxOf(s))));
  many('Reef divers', () => system(async (s) => (await world('reefmorelive')).createReefMoreLife(ctxOf(s))));
  many('Reef wreck life', () => system(async (s) => (await world('reefwrecklife')).createReefWreckLife(ctxOf(s, { THREE }))));
  many('Reef lab fish', () => system(async () => { (await world('reeflabparts')).useKit({ THREE, mergeGeometries: (await import('three/examples/jsm/utils/BufferGeometryUtils.js')).mergeGeometries }); return (await world('reeflabcritters')).makeFish(3); }));
  many('Cave life', () => system(async (s) => (await world('cavelifelive')).createCaveLife(ctxOf(s))));
  many('Greenhouse creatures', () => system(async (s) => (await world('greenhousecreatures')).createCreatures(ctxOf(s))));
  many('Greenhouse butterflies', () => system(async () => (await world('greenhousebutterflies')).createButterflies({})));
  many('Greenhouse gardener', () => system(async () => (await world('greenhousegardener')).createGardener({})));
  many('Market creatures', () => system(async (s) => (await world('marketcreatures')).createCreatures(s, {})));
  many('Lighthouse critters', () => system(async () => (await world('lighthousecritters')).createCritters({})));
  many('Lighthouse alive (gulls)', () => system(async (s) => (await world('lighthousealive')).createLighthouseAlive(ctxOf(s))));
  many('Lighthouse keeper cats', () => system(async (s) => (await world('lighthousecats')).createKeeperCats(ctxOf(s))));
  many('Seaside gulls', () => system(async () => (await world('seasidegulls')).createSeasideGulls({ rung: 4 })));
  many('Seaside folk', () => system(async () => { const { createPeopleKit } = await src('people/index'); return (await world('seasidefolk')).createSeasideFolk({ people: createPeopleKit, rung: 4 }); }));
  many('Old House creatures', () => system(async (s) => (await world('housealive')).createHouseCreatures(ctxOf(s))));
  many('Roofs birds', () => system(async (s) => (await world('roofsbirds')).createRoofsBirds({ birdPerches: [{ x: 0, y: 1, z: 0 }, { x: 4, y: 1, z: 0 }, { x: 8, y: 1, z: 0 }, { x: 12, y: 1, z: 0 }] }, ctxOf(s, { guideStore: stub() }))));
  many('Treehouse critters', () => system(async (s) => (await world('treehousecritters')).createTreehouseCritters(ctxOf(s))));
  many('Treehouse cats', () => system(async (s) => (await world('treehousecats')).createTreehouseCats(ctxOf(s))));
  many('Moon robots', () => system(async (s) => (await world('moonrobotslive')).createRobotsLive(ctxOf(s))));
  many('Gorge birds', () => system(async (s) => { (await src('gorgelife')).createGorgeLife({ scene: s, sun: new THREE.DirectionalLight(), fill: new THREE.HemisphereLight(), ground: { ...FLAT, depth: () => 0 } }); return null; }));
  many('Fish jumps', () => system(async (s) => (await src('render/fishjump')).createFishJumps(s, { areaId: 'park', waters: [{ x: 0, z: 0, r: 8 }] })));
  await jobSources(out);
  return out;
}

// ---- drawing ----------------------------------------------------------------
const CW = 200, CH = 190, LABEL = 28, COLS = 4, ROWS = 6;
const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
gl.setSize(CW, CH);

function shot(P, C, dir) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.computeVertexNormals();
  const box = boxOf(P), c = box.getCenter(V()), r = Math.max(0.02, box.getSize(V()).length() / 2);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfd3df);
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a48, 2.1));
  const sun = new THREE.DirectionalLight(0xfff2dd, 1.4);
  sun.position.set(-1, 2, -1);
  scene.add(sun);
  const cam = new THREE.OrthographicCamera(-r * CW / CH, r * CW / CH, r, -r, 0.01, r * 20);
  cam.position.copy(c).addScaledVector(V().fromArray(dir).normalize(), r * 6);
  cam.lookAt(c);
  gl.render(scene, cam);
  geo.dispose();
  return gl.domElement;
}

async function run() {
  const q = new URLSearchParams(location.search);
  const page = Number(q.get('page') ?? 0), only = q.get('only');
  const items = [], list = await sources(), errors = list.errors;
  for (const s of list) {
    if (only && !s.name.includes(only)) continue;
    try {
      if (s.one) {
        const parts = bake(await s.one());
        if (!parts.length) { errors.push(`${s.name}: nothing drawn`); continue; }
        items.push({ name: s.name, P: parts.flatMap((p) => p.P), C: parts.flatMap((p) => p.C) });
      } else {
        const found = cluster(bake(await s.many()), 0.03).filter((g) => { const z = g.box.getSize(V()); return g.P.length >= 12 * 9 && Math.max(z.x, z.y, z.z) < 5; });
        const seen = new Set();
        let n = 0;
        for (const g of found.sort((a, b) => b.P.length - a.P.length)) {
          const key = `${g.P.length}`;
          if (seen.has(key) || n >= 8) continue;
          seen.add(key);
          items.push({ name: `${s.name} #${++n}`, P: g.P, C: g.C });
        }
        if (!n) errors.push(`${s.name}: nothing drawn`);
      }
    } catch (e) { errors.push(`${s.name}: ${e.message}`); }
  }
  const per = COLS * ROWS, canvas = document.createElement('canvas');
  canvas.width = COLS * CW * 2;
  canvas.height = ROWS * (CH + LABEL);
  const d = canvas.getContext('2d');
  d.fillStyle = '#222';
  d.fillRect(0, 0, canvas.width, canvas.height);
  items.slice(page * per, (page + 1) * per).forEach((it, i) => {
    const x = (i % COLS) * CW * 2, y = Math.floor(i / COLS) * (CH + LABEL);
    d.drawImage(shot(it.P, it.C, [-1, 0.12, 0]), x, y + LABEL);
    d.drawImage(shot(it.P, it.C, [-0.8, 0.55, -1]), x + CW, y + LABEL);
    d.fillStyle = '#fff';
    d.font = '13px sans-serif';
    d.fillText(`${page * per + i + 1}. ${it.name}`, x + 6, y + 18, CW * 2 - 70);
    d.textAlign = 'right';
    d.fillText(`${it.P.length / 9} tri`, x + CW * 2 - 6, y + 18);
    d.textAlign = 'left';
  });
  document.body.appendChild(canvas);
  const info = document.createElement('pre');
  info.id = 'info';
  info.textContent = JSON.stringify({ pages: Math.ceil(items.length / per), items: items.map((i) => i.name), errors });
  info.style.display = q.has('info') ? 'block' : 'none';
  document.body.appendChild(info);
}
run();
