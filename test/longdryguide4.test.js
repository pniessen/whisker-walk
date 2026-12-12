// The Long Dry, a fourth playthrough (as the Forest Crew). Behind ?longdry=1.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });
const gorge = await import('../src/world/gorge.js');
const { createPlayer } = await import('../src/player.js');
const { CAT_LOOK_Y } = await import('../src/cat/model.js');
const { createClimbView } = await import('../src/placestory/longdry/climbview.js');
const { ahead } = await import('../src/placestory/longdry/gorge.js');

let area, rock;
beforeAll(() => {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0, 1, 2);
  area = gorge.build(scene);
  scene.updateMatrixWorld(true);
  rock = [];
  scene.getObjectByName('gorgeRock').traverse((o) => { if (o.isMesh) rock.push(o); });
  for (const m of rock) {
    for (const x of [m.material].flat()) x.side = THREE.DoubleSide;
    m.geometry.boundsTree = new MeshBVH(m.geometry, { indirect: true });
    m.raycast = acceleratedRaycast;
  }
}, 120_000);

describe('Gorge: the camera on the climb and the Lookout Ledge', () => {
  const rig = () => {
    const camera = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
    const player = createPlayer(camera, { addEventListener() {} }, { headless: true });
    const cat = new THREE.Group();
    const view = createClimbView({ ground: area.ground, camera, player });
    const ray = new THREE.Raycaster();
    const look = new THREE.Vector3(), to = new THREE.Vector3();
    const start = (x, y, z, yaw, zoom = 1) => {
      cat.position.set(x, y, z);
      player.setAvatar(cat, 3.5);
      player.setGround(area.ground);
      player.setViewYaw(yaw);
      player.setCameraZoom(zoom, { instant: true });
      player.enable();
    };
    const frame = (smooth = false, dt = 1 / 60) => {
      player.update(dt, area.colliders, area.bounds, area.waters);
      view.update(cat.position, smooth ? dt : 0);
      look.copy(cat.position).y += CAT_LOOK_Y;
      to.copy(look).sub(camera.position);
      const d = to.length();
      ray.set(camera.position, to.normalize());
      ray.far = d - 0.05;
      return { d, blocked: ray.intersectObjects(rock, false).length > 0 };
    };
    return { camera, player, cat, start, frame };
  };
  // the ledge, both legs of the climb, and the floor round its foot
  const spots = () => {
    const out = [];
    for (let x = 2.8; x <= 8.41; x += 0.7) for (let z = -7.6; z <= -2.39; z += 0.65) out.push([x, z]);
    for (let z = 33.5; z >= -1.5; z -= 5) for (const x of [2.8, 3.9, 5]) out.push([x, z]);
    for (let z = -2; z <= 32; z += 5) for (const x of [6.2, 7.3, 8.4]) out.push([x, z]);
    for (const x of [-1, 0.5, 1.6, 3, 4.5]) for (const z of [20, 28, 36, 46]) if (x < 2 || z > 34) out.push([x, z]);
    return out;
  };

  it('is never nearer than 3 m to her, and no rock stands between, on every heading and every zoom step', () => {
    const r = rig();
    const bad = [];
    let n = 0;
    for (const zoom of [0, 1, 3]) for (const [x, z] of spots()) for (let h = 0; h < 12; h++) {
      r.start(x, area.ground.y(x, z), z, (h / 12) * Math.PI * 2, zoom);
      const m = r.frame();
      n++;
      if (m.d < 3 || m.blocked) bad.push(`${x.toFixed(2)},${z.toFixed(2)} ${h * 30}° z${zoom}: ${m.d.toFixed(2)}${m.blocked ? ' rock' : ''}`);
    }
    expect(n).toBeGreaterThan(4000);
    expect(bad).toEqual([]);
  }, 180_000);

  it('keeps her heading, and stays clear as she walks and turns on the ledge', () => {
    const r = rig();
    r.start(3.9, 4, -3, 0);
    let was = null, worst = 0, near = 99, blocked = 0;
    for (let i = 0; i < 900; i++) {
      const yaw = (i / 900) * Math.PI * 4;
      r.player.setViewYaw(yaw);
      r.cat.position.set(5.6 + 2.6 * Math.sin(i / 70), 4, -5 + 2.4 * Math.cos(i / 90));
      const m = r.frame(true);
      expect(r.player.viewYaw()).toBe(yaw);
      near = Math.min(near, m.d);
      if (m.blocked) blocked++;
      if (was) worst = Math.max(worst, r.camera.position.distanceTo(was));
      was = r.camera.position.clone();
    }
    expect(near).toBeGreaterThan(2.5);
    expect(blocked).toBeLessThan(10);
    expect(worst).toBeLessThan(1.5);
  }, 120_000);

  it('where there is room it leaves the walk’s own camera alone', () => {
    const r = rig();
    r.start(-8, 0, 20, 0);
    r.player.update(1 / 60, area.colliders, area.bounds, area.waters);
    const own = r.camera.position.toArray();
    r.frame();
    expect(r.camera.position.toArray()).toEqual(own);
  });

  it('from the ledge’s edge, looking west, it stays low enough to see far out', () => {
    const r = rig();
    for (const z of [-7.4, -6, -4]) {
      r.start(3, 4, z, Math.PI / 2);
      r.frame();
      const dir = r.camera.getWorldDirection(new THREE.Vector3());
      expect(Math.asin(-dir.y) * (180 / Math.PI), `z ${z}`).toBeLessThan(35); // (half the picture's height: the horizon shows)
    }
  });
});

describe('Gorge: the pale spots take the way a cat can walk', () => {
  const walkable = (a, b) => {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.2);
    for (let i = 0; i < n; i++) {
      const p = [i, i + 1].map((k) => [a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n]);
      if (!area.ground.canStep(p[0][0], p[0][1], p[1][0], p[1][1])) return false;
    }
    return true;
  };
  it('from the floor beside the climb’s low wall: round its end, never over it', () => {
    for (const x of [-6, -3, -1, 0.5, 1.8]) for (const z of [10, 18, 26, 30, 34, 35]) {
      let at = { x, z };
      for (let leg = 0; leg < 8 && !(at.x > 3 && at.z <= 34.7); leg++) {
        const to = ahead(at);
        expect(walkable(at, to), `${x},${z}: ${at.x},${at.z} to ${to.x},${to.z}`).toBe(true);
        at = { x: to.x, z: to.z };
      }
      expect(at.x, `${x},${z}`).toBeCloseTo(3.9);
    }
  });
});

describe('Pines: the pale spots over the swamp', () => {
  it('are drawn over every water the story lays there, bigger than a paw print, and run toward the inlet', async () => {
    const { brightSpots, INLET } = await import('../src/placestory/longdry/pinesground.js');
    const spots = brightSpots();
    spots.aim({ x: -38, z: 34 }, INLET.at, () => 0, 0);
    const shown = spots.group.children.filter((s) => s.visible);
    expect(shown.length).toBeGreaterThan(3);
    const far = shown.map((s) => Math.hypot(s.position.x - INLET.at.x, s.position.z - INLET.at.z));
    expect(far).toEqual([...far].sort((a, b) => b - a));
    for (const s of shown) {
      expect(s.position.y).toBeGreaterThan(0.056); // (the inlet's own water, the highest)
      const box = new THREE.Box3().setFromObject(s);
      expect(box.max.x - box.min.x).toBeGreaterThan(0.45);
    }
  });
});

describe('deep water on a walk with a part open', () => {
  const rig = async (state = {}, early = false) => {
    const { createDeepHelp } = await import('../src/placestory/longdry/deep.js');
    const scene = new THREE.Scene();
    const stones = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 1.5));
    stones.name = 'steppingStones';
    stones.position.set(20.5, 0, -11.5);
    scene.add(stones);
    const said = [];
    const host = {
      scene, said, session: {}, ground: { y: () => 0 }, progression: { state },
      areaData: { waters: [{ id: 'r', kind: 'rect', minX: -40, maxX: 120, minZ: -14, maxZ: -9, shallow: 1.2 }] },
      add: (o) => { scene.add(o); return o; }, say: (t) => said.push(t),
    };
    const help = createDeepHelp(host, { early });
    const arrow = () => scene.getObjectByName('longdry:mark-stones');
    return { help, said, arrow };
  };
  it('stopped at the deep line she is told what to do, once, and the stepping stones are marked', async () => {
    const r = await rig();
    r.help.update(0.1, { x: 10, z: -9.4 }, true); // (wading)
    expect(r.said).toEqual([]);
    expect(r.arrow().visible).toBe(false);
    for (let i = 0; i < 50; i++) r.help.update(0.1, { x: 10, z: -10.2 }, true);
    expect(r.said).toEqual([expect.stringMatching(/too deep.*stepping stones/i)]);
    expect(r.arrow().visible).toBe(true);
    r.help.update(0.1, { x: 10, z: -10.2 }, false); // the part is over
    expect(r.arrow().visible).toBe(false);
  });
  it('far from any stones she is sent round, and no arrow', async () => {
    const r = await rig();
    r.help.update(0.1, { x: 90, z: -10.2 }, true);
    expect(r.said).toEqual([expect.stringMatching(/find a dry way round/i)]);
    expect(r.arrow().visible).toBe(false);
  });
  it('on the ceremony walk the arrow is up before she gets wet', async () => {
    const r = await rig({}, true);
    r.help.update(0.1, { x: 22, z: 0 }, true);
    expect(r.arrow().visible).toBe(true);
    expect(r.said).toEqual([]);
  });
});

describe('River: the card’s way to the old cats, on the ground', () => {
  it('the stones are down the sharp right branch at the fork; the nearly straight one is not it', async () => {
    const { RIVER_PATHS, SPAWN } = await import('../src/world/river.js');
    const { riverWords } = await import('../src/placestory/longdry/riverwords.js');
    const { LONGDRY_LINES } = await import('../src/placestory/longdry/words.js');
    expect(riverWords().visit().length).toBeGreaterThan(0);
    const fork = { x: 28, z: 40 };
    expect(SPAWN.x).toBeGreaterThan(fork.x); // she starts east of the fork, looking north: the way to it is "left"
    // headed west into the fork, how far each way on turns to the right (degrees)
    const onward = RIVER_PATHS.filter(([x, z]) => x === fork.x && z === fork.z)
      .map(([, , x, z]) => ({ x, z, right: (Math.atan2(fork.z - z, fork.x - x) * 180) / Math.PI }))
      .sort((a, b) => a.right - b.right);
    expect(onward).toHaveLength(2);
    expect(onward[0].right).toBeLessThan(30); // reads as straight on, and goes to the log bridge
    expect(onward[1].right).toBeGreaterThan(75);
    expect(onward[1]).toMatchObject({ x: 34, z: 8 }); // on to the stones
    expect(LONGDRY_LINES['longdry.card.where.river']()).toMatch(/turn sharp right/);
  });
});

describe('small things over a part', () => {
  it('no cat dozes off, and a sighting waits until the part is told', async () => {
    const { createHush } = await import('../src/placestory/longdry/core.js');
    const awarded = [];
    const log = { awardOnce: (type, key) => { awarded.push(key); return 5; } };
    const was = log.awardOnce;
    const session = { idleTime: 30 };
    const hush = createHush(session, log);
    hush.apply();
    expect(session.idleTime).toBeLessThan(8); // (game/avatar.js naps from 8 for a napper)
    expect(log.awardOnce('critter', 'spot-stray-1', 'a cat')).toBe(0);
    expect(log.awardOnce('critter', 'pounce-3', 'a mouse')).toBe(5);
    expect(log.awardOnce('quest', 'placestory-pines', 'x')).toBe(5);
    expect(awarded).toEqual(['pounce-3', 'placestory-pines']);
    hush.restore();
    expect(log.awardOnce).toBe(was);
  });
});
