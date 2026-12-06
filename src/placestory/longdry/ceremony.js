// The Long Dry's ceremony (docs/superpowers/plans/2026-12-05-long-dry.md, M8), on a solo walk in her clan's territory once the
// dam is open: the leader on the camp's rock, the clan round the place where she is to stand. The camera never turns by itself
// and a walk begins facing north, so she stands south of the rock and nobody sits between her and the camera. She is given the
// story title and the beaver stick, and the story is over (step 4, done). The cat she walks is made a warrior (a cat who was
// one already is told so); nothing else but the story's own record is saved. A walk left half way saves nothing.
import * as THREE from 'three';
import { buildCat } from '../../cat/model.js';
import { animateCat } from '../../cat/animator.js';
import { castFor, RANK_SCALE } from '../../clancast.js';
import { campLayout } from '../../world/camplayout.js';
import { litMaterial } from '../../render/materials.js';
import { isWalkableAt } from '../../player.js';
import { activeCat, ownRecord, ownRole } from '../../customcats.js';
import { storedRank } from '../../catranks.js';
import { walkedCatId } from '../../walkedcat.js';
import { validPetName } from '../../net.js';
import { RANK_KEYS } from '../../wordset.js';
import { createLadder, createWay } from './core.js';
import { createCampHide } from './actors.js';
import { STEP } from './rules.js';
import { ceremonyWords } from './ceremonywords.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */
/** @typedef {{ id: string, breed: string, rank: string, style: object }} Member */

const points = (/** @type {number[][]} */ list) => Object.freeze(list.map(([x, z]) => Object.freeze({ x, z })));
// where she stands, south of each camp's rock
export const STAND = Object.freeze({
  woods: Object.freeze({ x: 2.5, z: -43.1 }),
  river: Object.freeze({ x: 6.2, z: 2.4 }),
  moor: Object.freeze({ x: -2.7, z: -42.2 }),
  pines: Object.freeze({ x: -39.6, z: 41.5 }),
  gorge: Object.freeze({ x: 8.5, z: 43.4 }),
});
// the dry way there from where each walk starts
export const CAMP_WAYS = Object.freeze({
  woods: points([[35, -12], [34, -13], [26, -28], [24.5, -29], [16, -29], [14, -32], [3.5, -42]]),
  river: points([[36.5, 32], [6.5, 4]]),
  moor: points([[8, -30], [-2.5, -40.5]]),
  pines: points([[-26, 36], [-34, 34.5], [-37.9, 35], [-37.6, 36.7], [-38.2, 40.4]]),
  gorge: points([[-11, -11], [-6, -11], [-3, 10], [-1, 30], [2, 34.5], [2.5, 34], [5, -2], [5.5, -2.5], [6, -2], [6, 34.5], [7, 38.5], [7, 42.5]]),
});
// seats round her, as offsets from where she stands: more than are needed, the first clear ones taken
const SEATS = Object.freeze([[-1.5, -0.8], [1.5, -0.8], [-1.2, -1.8], [1.2, -1.8], [-1.9, 0.1], [1.9, 0.1], [-1.9, -1.7], [1.9, -1.7], [-0.8, -2.8], [0.8, -2.8], [-2.6, -0.8], [2.6, -0.8], [-1.8, -2.7], [1.8, -2.7]]);
const SAT = 8;
const NEAR = 3.5; // of where she stands, or of the rock's foot: the leader begins, and she may "come close" as far as she likes
const PAUSE = 2.5; // seconds between two lines
const READ = 8; // seconds after the title before anything else may speak
const SCENT = 0xbdf5d8;

// the gnawed stick, laid at her paws
function stick() {
  const group = new THREE.Group();
  group.name = 'longdry:gift';
  const length = 0.55;
  group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, length, 7).rotateZ(Math.PI / 2), litMaterial(0x8a6438, { emissive: 0x181008 })));
  const tip = new THREE.ConeGeometry(0.035, 0.08, 7);
  for (const side of [-1, 1]) {
    const end = new THREE.Mesh(tip, litMaterial(0xf0d9a8, { emissive: 0x403018 }));
    end.rotation.z = -side * Math.PI / 2;
    end.position.x = side * (length / 2 + 0.04);
    group.add(end);
  }
  group.traverse((o) => { o.userData.noCast = true; });
  group.visible = false;
  return group;
}

// The name the leader says: her made cat's shown name, or the one she gave a ready-made cat, or none.
function herName(/** @type {StoryHost} */ host) {
  const state = host.progression.state;
  const name = ownRole(state)?.name ?? activeCat(state).name;
  return validPetName(name) ? name : null;
}

/** @param {StoryHost} host */
export function buildCeremony(host) {
  const area = /** @type {keyof typeof STAND} */ (host.place);
  const L = campLayout(area);
  if (!L) return null;
  const rock = L.rock;
  const words = ceremonyWords();
  const walk = /** @type {{ audio?: { meow?: (volume?: number, pitch?: number) => void, findChime?: () => void }, camera?: THREE.Camera, player?: { setViewYaw?: (yaw: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const stars = /** @type {{ senses?: number }} */ (host.cat?.userData?.stars ?? {});
  const stand = STAND[area];
  const state = host.progression.state;
  const seasoned = (ownRecord(state)?.step ?? storedRank(state, walkedCatId(state))) === 2;

  const ring = new THREE.Group();
  ring.name = 'longdry:ceremony';
  host.add(ring);
  const cats = /** @type {{ group: THREE.Group, phase: number }[]} */ ([]);
  const sit = (/** @type {Member} */ member, /** @type {string} */ name, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    const group = buildCat(member.breed, undefined, { simple: true, style: member.style, scars: [] });
    group.name = name;
    group.scale.multiplyScalar(/** @type {Record<string, number>} */ (RANK_SCALE)[member.rank] ?? 1);
    group.position.set(x, y, z);
    group.rotation.y = Math.atan2(stand.x - x, stand.z - z) + Math.PI; // (the nose is at -z)
    group.traverse((o) => { o.userData.noCast = true; o.castShadow = false; });
    ring.add(group);
    cats.push({ group, phase: cats.length * 0.7 });
  };
  const clan = /** @type {Member[]} */ (castFor(area));
  const leader = clan.find((m) => m.rank === RANK_KEYS.leader) ?? clan[0];
  sit(leader, 'longdry:onrock', L.rock.x, host.ground.y(L.rock.x, L.rock.z) + L.rock.h, L.rock.z);
  const level = host.ground.y(stand.x, stand.z);
  const free = SEATS.map(([dx, dz]) => ({ x: stand.x + dx, z: stand.z + dz }))
    .filter((p) => isWalkableAt(/** @type {never} */ (host.areaData), p.x, p.z) && Math.abs(host.ground.y(p.x, p.z) - level) < 0.3);
  clan.filter((m) => m !== leader).slice(0, Math.min(SAT, free.length))
    .forEach((m, i) => sit(m, `longdry:seat${i + 1}`, free[i].x, host.ground.y(free[i].x, free[i].z), free[i].z));
  const camp = createCampHide(host.session, () => true); // (the camp's own are all here)
  const gift = host.add(stick());

  const way = createWay([{ x: host.cat.position.x, z: host.cat.position.z }, ...CAMP_WAYS[area], stand]);
  const ladder = createLadder({ ears: 4, steps: 8, scent: 12 });
  const reach = 6 + (stars.senses ?? 1);
  let said = 0, since = 0, sinceScent = 99, sinceCall = 5, best = 0, clock = 0, shown = true, over = false;

  const near = (/** @type {Point} */ p) => Math.min(Math.hypot(p.x - stand.x, p.z - stand.z), Math.hypot(p.x - L.rock.x, p.z - L.rock.z)) < NEAR;
  const call = (volume = 0.6, pitch = 0.8) => walk.audio?.meow?.(volume, pitch);
  // prints along the way, from where she is: the camera may be looking anywhere
  const scent = (/** @type {Point} */ from) => {
    if (sinceScent < 4) return;
    sinceScent = 0;
    const trail = /** @type {{ scent?: { trailTo?: (from: Point, to: Point, opts: object) => unknown } }} */ (/** @type {unknown} */ (host.session)).scent;
    trail?.trailTo?.(from, way.pointAt(way.along(from) + reach), { maxDist: reach, steps: 6, life: 3.5, peak: 0.85, color: SCENT, rand: host.rng });
  };
  const ready = (/** @type {Point} */ cat) => said > 0 && !over && near(cat) && since >= PAUSE;

  // the title and the stick: the story is over
  function name() {
    over = true;
    // beside her on the camera's side, where her own body does not hide it
    const x = host.cat.position.x + 0.35, z = host.cat.position.z + 0.65;
    gift.position.set(x, host.ground.y(x, z) + 0.06, z);
    gift.visible = true;
    host.rank(2); // (before the name is said: a made cat's name ending follows her rank)
    if (!seasoned) host.say(words.promoted(area, herName(host)));
    host.say(words.named(area, herName(host)));
    host.say(words.cheer());
    host.say(words.stick());
    // saved after the lines, so the pay is announced after the title
    host.keep(0);
    host.advance(STEP.ceremony);
    host.finish(words.award());
    for (let i = 0; i < 3; i++) call(0.7, 0.8 + i * 0.35);
    walk.audio?.findChime?.();
  }

  function next(/** @type {Point} */ cat) {
    if (!ready(cat)) return false;
    since = 0;
    call(0.8);
    if (said > 1) { name(); return true; }
    said += 1;
    host.say(words.deeds(area));
    if (seasoned) host.say(words.seasoned(area));
    return true;
  }

  // The camera never turns by itself, and she may have come up facing anywhere (a hedge): when the lines begin the view is turned, once,
  // to the leader on the rock, unless the leader is in the picture already.
  const ahead = new THREE.Vector3(), toRock = new THREE.Vector3();
  function showLeader(/** @type {Point} */ cat) {
    const camera = walk.camera;
    if (camera?.getWorldDirection) {
      camera.getWorldDirection(ahead).setY(0).normalize();
      toRock.set(rock.x - camera.position.x, 0, rock.z - camera.position.z).normalize();
      if (ahead.dot(toRock) > 0.9) return; // (a phone held upright sees little to the sides)
    }
    walk.player?.setViewYaw?.(Math.atan2(cat.x - rock.x, cat.z - rock.z)); // (the camera behind her, the rock beyond her)
  }

  function coming(/** @type {number} */ dt, /** @type {Point} */ cat) {
    if (near(cat)) { said = 1; since = 0; call(0.8); showLeader(cat); host.say(words.gather(area)); return; }
    const at = way.along(cat);
    if (at > best + 3) { best = at; ladder.progress(); }
    if (ladder.update(dt) >= 3) scent(cat);
    if (ladder.level >= 1 && sinceCall > 8) { sinceCall = 0; call(Math.max(0.2, 1 - Math.hypot(cat.x - stand.x, cat.z - stand.z) / 80)); }
  }

  const show = (/** @type {boolean} */ on) => {
    if (on === shown) return;
    shown = on;
    ring.visible = on;
    gift.visible = on && over;
    if (!on) camp.restore();
  };

  return {
    over: () => over,
    busy: () => !over || since < READ, // (the last lines are read before any card)
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {THREE.Vector3} */ cat) {
      show(true);
      camp.hide();
      clock += dt; since += dt; sinceScent += dt; sinceCall += dt;
      if (!said) coming(dt, cat);
      else if (!over && !near(cat)) scent(cat); // (walked off: the spots bring her back)
      for (const c of cats) animateCat(c.group, 'requestPet', clock + c.phase, 0);
    },
    soFar: () => (said && !over ? [words.now()] : null),
    settled: () => camp.hide(),
    prompt: (/** @type {THREE.Vector3} */ cat) => (ready(cat) ? (said > 1 ? words.listen() : words.step()) : null),
    interact() { next(host.cat.position); },
    meow(/** @type {THREE.Vector3} */ cat) {
      if (next(cat) || said) return;
      call(0.4);
      sinceScent = 99;
      scent(cat);
      host.say(words.wait());
    },
    paused: () => show(false),
    dispose: () => camp.restore(),
  };
}
