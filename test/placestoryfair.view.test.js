// The Ginger Show-off, two things a child could not see (src/placestory/fair/clearview.js, busy.js): the follow camera
// behind a tent's canvas as she lands at the bell pad, or inside the bandstand behind its posts and rail; and a rival who
// only napped while a place job made the show wait.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument, anything } from './helpers/walkharness.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { cameraOffset } from '../src/catcam.js';
import { ZOOM_STEPS, DEFAULT_ZOOM_STEP } from '../src/camzoom.js';
import { DEFAULT_PITCH, CAT_RADIUS } from '../src/player.js';
import { CAT_LOOK_Y } from '../src/cat/model.js';
import { STALLS } from '../src/world/fair.js';
import { STALL, BANDSTAND } from '../src/world/fairparts.js';
import * as L from '../src/placestory/fair/layout.js';
import { BLOCKERS, MIN_BACK } from '../src/placestory/fair/clearview.js';

const DT = 1 / 20;
beforeAll(async () => {
  await areas.ensureAll(['fair']);
  await loadPlaceStory('fair', false);
});
beforeEach(() => { globalThis.document = fakeDocument(); });
afterEach(() => { delete globalThis.document; });

function atFair() {
  const player = anything({ speed: 0, inputActive: false, perchY: 0, climbOffset: { x: 0, y: 0, z: 0 } });
  const h = walkHarness({ player, save: (p) => { p.addPoints(9999); p.state.unlocked.areas.push('fair'); p.setArea('fair'); p.savePlaceStory((s) => { s.placeStories = { fair: { step: 1 } }; return true; }); } });
  h.w.startWalk({ areaOverride: 'fair' });
  const session = h.getSession();
  const camera = h.camera;
  let t = 0;
  /** One frame as the game draws it: the follow camera is placed (when `yaw` is given), then the story has its say. */
  const frame = (yaw = null, step = DEFAULT_ZOOM_STEP) => {
    t += DT;
    if (yaw !== null) {
      const { dist, height } = ZOOM_STEPS[step];
      camera.position.copy(session.cat.position).add(cameraOffset(yaw, DEFAULT_PITCH, dist, height));
      camera.lookAt(session.cat.position.x, session.cat.position.y + CAT_LOOK_Y, session.cat.position.z);
    }
    session.story.update(DT, t, session.cat.position);
  };
  const frames = (seconds, yaw = null, step) => { for (let s = 0; s < seconds - 1e-9; s += DT) frame(yaw, step); };
  const stand = (p, y = 0) => { session.cat.position.set(p.x, y, p.z); };
  return { h, session, camera, player, frame, frames, stand, end: () => h.w.endWalk() };
}

/**
 * Names of the world's solid things on the lines from the camera to her: her paws, her middle and the camera's look point.
 * The walk's stray cats are not the world's: they are rolled anywhere with Math.random and walk about, but stand where
 * they were rolled here (only the story is stepped), so one is sometimes beside her. `strays: true` counts them too.
 */
function inTheWay(b, { strays = false } = {}) {
  const { session, camera } = b;
  const cats = new Set(strays ? [] : session.strayCats.strays.map((s) => s.group));
  session.scene.updateMatrixWorld(true);
  const meshes = [];
  session.scene.traverseVisible((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) meshes.push(o); });
  // (the bandstand's roof fades; flat things on the grass she stands on are under her, not before her)
  const ours = (o) => { for (let a = o; a; a = a.parent) if (a === session.cat || cats.has(a) || a.name === 'bandstandRoof' || String(a.name).startsWith('fairStory:')) return true; return false; };
  const hits = [0.1, 0.25, CAT_LOOK_Y].flatMap((up) => {
    const dir = session.cat.position.clone().setY(session.cat.position.y + up).sub(camera.position);
    const far = dir.length() - 0.55; // (short of her own body)
    return new THREE.Raycaster(camera.position.clone(), dir.normalize(), 0.05, far).intersectObjects(meshes, false);
  });
  return [...new Set(hits.filter((hit) => !ours(hit.object)).map((hit) => hit.object.name || hit.object.type))];
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('the follow camera keeps sight of her', () => {
  it('the things it looks past are the Fair’s own: the two tents by the bell pad, and the bandstand’s posts', () => {
    const tent = (id) => STALLS.find((s) => s.id === id);
    const [teddies, lemonade, band] = BLOCKERS;
    for (const [mine, theirs] of [[teddies, tent('teddies')], [lemonade, tent('lemonade')]]) {
      expect(theirs.top).toBe('tent');
      expect([mine.x, mine.z]).toEqual([theirs.x, theirs.z]);
      expect(mine.r).toBeGreaterThanOrEqual(2.36); // the canvas's own radius (world/fairparts.js stall)
      expect(mine.top).toBeGreaterThanOrEqual(STALL.tentY);
    }
    expect([band.x, band.z]).toEqual([L.BAND.x, L.BAND.z]);
    expect(band.r).toBeGreaterThan(BANDSTAND.postR + 0.1);
    expect(band.top).toBeGreaterThanOrEqual(BANDSTAND.roofY);
    // beside the deck's foot there is still room for the camera outside the posts
    expect(BANDSTAND.r + 0.05 + CAT_RADIUS - band.r).toBeGreaterThanOrEqual(0.5);
    expect(MIN_BACK).toBeLessThanOrEqual(0.8);
  });

  for (const [where, at, y, yaw] of [
    ['on the bell pad, camera to the south (the walk’s own heading)', L.PAD, L.PAD_TOP, 0],
    ['on the bell pad, camera to the north', L.PAD, L.PAD_TOP, Math.PI],
    ['on the rosette’s chalk mark, camera over the bandstand', L.MARKS[L.ROSETTE_MARK].mark, 0, 0],
  ]) {
    it(`${where}: nothing between the camera and the cat`, () => {
      const b = atFair();
      b.stand(at, y);
      b.camera.position.copy(b.session.cat.position).add(cameraOffset(yaw, DEFAULT_PITCH));
      expect(inTheWay(b).length, 'the follow camera alone is blocked here').toBeGreaterThan(0);
      b.frames(2, yaw);
      expect(inTheWay(b)).toEqual([]);
      // it comes in along its own side and keeps its height, so she is seen from above
      const was = cameraOffset(yaw, DEFAULT_PITCH);
      expect(b.camera.position.y).toBeCloseTo(y + was.y, 5);
      expect(dist(b.camera.position, at)).toBeLessThan(Math.hypot(was.x, was.z) - 0.3);
      expect(dist(b.camera.position, at)).toBeGreaterThanOrEqual(MIN_BACK - 1e-6);
      b.end();
    }, 90_000);
  }

  it('another cat beside her is not counted as the Fair’s woodwork or canvas', () => {
    const b = atFair();
    b.stand(L.PAD, L.PAD_TOP);
    b.frames(2, 0);
    // (a roll can put one on the pad, and a deploy failed on that: here one of its round parts is put on the very line
    // from the camera to her middle, so neither its height nor its facing can make it miss)
    const other = b.session.strayCats.strays[0].group;
    other.updateMatrixWorld(true);
    let ball = null;
    other.traverse((o) => { if (!ball && o.isMesh && o.geometry.type === 'SphereGeometry') ball = o; });
    const part = new THREE.Box3().setFromObject(ball).getCenter(new THREE.Vector3()).sub(other.position);
    const middle = b.session.cat.position.clone().setY(b.session.cat.position.y + 0.25);
    other.position.copy(b.camera.position).lerp(middle, 0.6).sub(part);
    expect(inTheWay(b, { strays: true }).length, 'the cat is on the line').toBeGreaterThan(0);
    expect(inTheWay(b)).toEqual([]);
    b.end();
  }, 90_000);

  it('it comes in over a few frames, goes back when she walks on, and never creeps when the camera is not placed afresh', () => {
    const b = atFair();
    const full = Math.hypot(...[0, 2].map((i) => cameraOffset(0, DEFAULT_PITCH).toArray()[i]));
    b.stand(L.PAD, L.PAD_TOP);
    b.frame(0);
    const first = dist(b.camera.position, L.PAD);
    expect(first).toBeLessThan(full);
    b.frames(2, 0);
    const settled = dist(b.camera.position, L.PAD);
    expect(settled).toBeLessThan(first - 0.2);
    b.frames(1); // (a card holds the walk: the camera stays where it was put)
    expect(dist(b.camera.position, L.PAD)).toBeCloseTo(settled, 5);
    const away = { x: 0, z: 21.5 };
    b.stand(away);
    b.frames(3, 0);
    expect(dist(b.camera.position, away)).toBeCloseTo(full, 3);
    b.end();
  }, 90_000);

  it('a photograph is left as she framed it', () => {
    const b = atFair();
    b.stand(L.PAD, L.PAD_TOP);
    b.session.cameraMode = true;
    b.frames(1, 0);
    expect(b.camera.position.z).toBeCloseTo(L.PAD.z + cameraOffset(0, DEFAULT_PITCH).z, 5);
    b.session.cameraMode = false;
    b.end();
  }, 90_000);
});

describe('a place job makes the show wait, and he shows her so', () => {
  const GOAL = { x: -2, z: 9 };
  function busy(b) {
    const asked = { n: 0, clueOnly: true };
    const was = b.session.job;
    const job = { active: true, recipe: { id: 'x', steps: [{ kind: 'reach', where: GOAL }] }, run: { index: 0 }, ask: (clueOnly) => { asked.n += 1; asked.clueOnly &&= clueOnly === true; }, update() {}, dispose() {}, afterCamera() {}, offer() {}, snapshot: () => null };
    b.session.job = job;
    return { asked, done: () => { b.session.job = was; } };
  }
  const rivalOf = (b) => b.session.scene.getObjectByName('fairStory:rival');
  const beside = { x: L.HOME.x + 0.2, z: L.HOME.z + 1.0 };
  const far = { x: 14, z: 10 };
  const offBy = (mesh, at) => {
    // (his front is where his head is: the yaw that faces `at` is atan2(dx, dz) turned as the cat model is)
    const want = Math.atan2(at.x - mesh.position.x, at.z - mesh.position.z);
    const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion);
    const got = Math.atan2(nose.x, nose.z);
    const d = Math.abs(Math.atan2(Math.sin(got - want), Math.cos(got - want)));
    return Math.min(d, Math.PI - d);
  };

  it('naps while she is away; beside him he wakes, looks to where she is needed, and the job’s own clue is shown once', () => {
    const b = atFair();
    const job = busy(b);
    b.stand(far);
    b.frames(1);
    expect(rivalOf(b).userData.pose).toBe('nap');
    expect(job.asked.n).toBe(0);
    b.stand(beside);
    b.frames(2);
    expect(rivalOf(b).userData.pose).toBe('perch');
    expect(offBy(rivalOf(b), GOAL)).toBeLessThan(0.1);
    expect(job.asked.n).toBe(1);
    b.stand(far);
    b.frames(1);
    expect(rivalOf(b).userData.pose).toBe('nap');
    b.stand(beside);
    b.frames(1);
    expect(job.asked.n, 'again when she comes back').toBe(2);
    job.done();
    b.end();
  }, 90_000);

  it('a meow beside him asks for the clue again', () => {
    const b = atFair();
    const job = busy(b);
    b.stand(beside);
    b.frames(1);
    b.session.story.meow(b.session.cat.position);
    expect(job.asked.n).toBe(2);
    expect(job.asked.clueOnly, 'never her own press of the interact key').toBe(true);
    job.done();
    b.end();
  }, 90_000);

  it('a job of an older shape (nothing to point at) still wakes him', () => {
    const b = atFair();
    const was = b.session.job;
    b.session.job = { active: true, update() {}, dispose() {}, afterCamera() {}, offer() {}, snapshot: () => null };
    b.stand(beside);
    b.frames(1);
    expect(rivalOf(b).userData.pose).toBe('perch');
    b.session.job = was;
    b.end();
  }, 90_000);
});
