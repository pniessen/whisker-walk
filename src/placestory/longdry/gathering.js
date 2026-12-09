// The Long Dry's Gathering (docs/superpowers/plans/2026-12-05-long-dry.md, M7), on a solo Pines walk once the other four clans
// trust her. Cats of all five clans sit round the Watch Rock on the island, in the birthday Gathering's own plan
// (world/birthdaygathering.js), with no cake and no candles. The way in ends south of the rock, where a camera that still faces
// north (it never turns by itself) has the rock and the cat on it ahead. Each meow (or the button) there lays one clue picture in
// front of her, wherever the camera looks; the fifth says "beavers". That saves step 2, and the dam walk is due on the Moor. A walk left half way saves nothing.
import * as THREE from 'three';
import { buildCat } from '../../cat/model.js';
import { animateCat } from '../../cat/animator.js';
import { castFor, RANK_SCALE } from '../../clancast.js';
import { RANK_KEYS } from '../../wordset.js';
import { createLadder, createWay } from './core.js';
import { createCampHide } from './actors.js';
import { STEP } from './rules.js';
import { gatheringWords } from './gatheringwords.js'; import { themeCue } from '../../music.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */
/** @typedef {{ id: string, breed: string, rank: string, style: object }} Member */

// the way in from where the walk starts: the sandy path to the lake, the plank bridge, round the Old Ash to the south of the rock
export const WAY = Object.freeze([[-26, 34], [-10, 18], [-4, 2], [10.4, 2.4], [10, 4], [20.56, 18.08], [24, 22.8], [31, 25.8], [35.2, 30.8], [37.4, 32.6]].map(([x, z]) => Object.freeze({ x, z })));
/** the Watch Rock (world/island.js), where the leader sits */
export const ROCK = Object.freeze({ x: 38, z: 28 });
const NEAR = 3.5; // of the way's end: the clues can be laid
const RING = 6.5; // of the rock: anywhere among the cats will do too (they sit up to 5.3 m out)
const PAUSE = 2.5; // seconds between two clues: each has its line to itself
const KEPT = 8; // seconds the five pictures stay after the last
const PICTURES = Object.freeze(['🪵', '🦶', '💦', '🌊', '🏞️']); // (the journal page's own)
const SCENT = 0xbdf5d8;

// One clue picture: a pale card with the journal's mark for it, always turned to the camera.
function picture(/** @type {number} */ i) {
  const canvas = globalThis.document?.createElement?.('canvas');
  const ctx = canvas?.getContext?.('2d');
  let map = /** @type {THREE.CanvasTexture | null} */ (null);
  if (canvas && ctx) {
    canvas.width = canvas.height = 128;
    ctx.fillStyle = '#fbf3dc';
    ctx.fillRect?.(4, 4, 120, 120);
    ctx.font = '84px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText?.(PICTURES[i], 64, 70);
    map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
  }
  // (drawn over everything: from some sides the row would lie inside the rock)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ ...(map ? { map } : { color: 0xfbf3dc }), depthTest: false }));
  sprite.renderOrder = 5;
  sprite.name = `longdry:clue${i + 1}`;
  sprite.scale.setScalar(0.4);
  sprite.visible = false;
  return sprite;
}

/** @param {StoryHost} host */
export function buildGathering(host) {
  const session = /** @type {{ birthday?: unknown, scent?: { trailTo?: (from: Point, to: Point, opts: object) => unknown } }} */ (/** @type {unknown} */ (host.session));
  if (session.birthday) return null; // (her birthday's Gathering has the island today)
  const mine = host.progression.state.clanPick?.mine ?? '';
  const speaker = /** @type {Member | undefined} */ (/** @type {Member[]} */ (castFor(mine)).find((m) => m.rank === RANK_KEYS.leader)) ?? null;
  const words = gatheringWords();
  const walk = /** @type {{ audio?: { meow?: (volume?: number, pitch?: number) => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const rock = ROCK;

  // the cats, seated when the birthday Gathering's plan has come (the Pines' own chunk, on every Pines walk; it must stay that
  // place's lazy chunk, so it is reached by import() alone)
  const ring = new THREE.Group();
  ring.name = 'longdry:ring';
  host.add(ring);
  const cats = /** @type {{ group: THREE.Group, phase: number }[]} */ ([]);
  const sit = (/** @type {Member} */ member, /** @type {string} */ name, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Point} */ look) => {
    const group = buildCat(member.breed, undefined, { simple: true, style: member.style, scars: [] });
    group.name = name;
    group.scale.multiplyScalar(/** @type {Record<string, number>} */ (RANK_SCALE)[member.rank] ?? 1);
    group.position.set(x, y, z);
    group.rotation.y = Math.atan2(look.x - x, look.z - z) + Math.PI; // (the nose is at -z)
    group.traverse((o) => { o.userData.noCast = true; o.castShadow = false; });
    ring.add(group);
    cats.push({ group, phase: cats.length * 0.7 });
  };
  // the Pines' own who have come are not in their camp as well
  const going = new Set(/** @type {string[]} */ ([]));
  const camp = createCampHide(host.session, (c) => going.has(c.id));
  // the island's fallen log lies right where she stands to speak, and hides her: not drawn while the Gathering is here
  const log = host.scene.getObjectByName?.('islandLog');
  const clearLog = (/** @type {boolean} */ on) => { if (log) log.visible = !on; };
  // the walk camera fades the Watch Rock away when it is in or behind it (src/treefade.js): the cat on top goes with it,
  // never left sitting in mid-air
  const tall = /** @type {{ material?: { opacity: number } } | undefined} */ (/** @type {unknown} */ (host.scene.getObjectByName?.('watchRock')));
  const rideRock = () => { const top = ring.getObjectByName('longdry:gather-rock'); if (top) top.visible = (tall?.material?.opacity ?? 1) > 0.5; };
  import('../../world/birthdaygathering.js').then(({ planGathering }) => {
    const plan = planGathering(host.areaData, { speaker, perClan: 2 });
    if (!plan) return;
    const open = { x: rock.x - 8, z: rock.z }; // (the ring's open side)
    if (speaker) sit(speaker, 'longdry:gather-rock', rock.x, host.ground.y(rock.x, rock.z) + plan.rock.y, rock.z, open);
    /** @type {Member[]} */ (plan.cats).forEach((m, i) => {
      const seat = plan.seats[i];
      sit(m, `longdry:gather${i + 1}`, seat.x, host.ground.y(seat.x, seat.z), seat.z, rock);
    });
    for (const m of [speaker, .../** @type {Member[]} */ (plan.cats)]) if (m) going.add(m.id);
  }).catch(() => {}); // (the chunk did not come: nobody there, and nothing is saved)

  // the five clues, in a row ahead of her as the camera looks, placed again if she has moved off
  const clues = PICTURES.map((_, i) => host.add(picture(i)));
  const rowAt = new THREE.Vector3(Infinity, 0, Infinity), ahead = new THREE.Vector3();
  function lineUp(/** @type {THREE.Vector3} */ cat) {
    if (Math.hypot(cat.x - rowAt.x, cat.z - rowAt.z) < 1) return;
    rowAt.copy(cat);
    const camera = /** @type {{ camera?: { getWorldDirection?: (v: THREE.Vector3) => THREE.Vector3 } }} */ (host.walk).camera;
    ahead.set(0, 0, -1);
    camera?.getWorldDirection?.(ahead);
    ahead.y = 0;
    if (ahead.lengthSq() < 1e-6) ahead.set(0, 0, -1);
    ahead.normalize();
    clues.forEach((sprite, i) => {
      const x = cat.x + ahead.x * 1.7 - ahead.z * (i - 2) * 0.42;
      const z = cat.z + ahead.z * 1.7 + ahead.x * (i - 2) * 0.42;
      sprite.position.set(x, host.ground.y(x, z) + 0.95 + (i % 2) * 0.12, z);
    });
  }

  const way = createWay([{ x: host.cat.position.x, z: host.cat.position.z }, ...WAY]);
  const ladder = createLadder({ ears: 4, steps: 8, scent: 12 });
  let laid = 0, spoken = false, since = PAUSE, sinceScent = 99, sinceCall = 5, best = 0, clock = 0, shown = true;
  const call = (volume = 0.6) => walk.audio?.meow?.(volume, 0.8);
  const front = WAY[WAY.length - 1];
  const near = (/** @type {Point} */ p) => Math.hypot(p.x - front.x, p.z - front.z) < NEAR || Math.hypot(p.x - rock.x, p.z - rock.z) < RING;
  // prints along the way, from where she is: the camera may be looking anywhere
  const scent = (/** @type {Point} */ from) => {
    if (sinceScent < 4) return;
    sinceScent = 0;
    session.scent?.trailTo?.(from, way.pointAt(way.along(from) + 7), { maxDist: 8, steps: 6, life: 3.5, peak: 0.85, color: SCENT, rand: host.rng });
  };

  function lay(/** @type {THREE.Vector3} */ cat) {
    if (laid >= clues.length || !spoken || !cats.length || !near(cat) || since < PAUSE) return false;
    since = 0;
    call(0.8);
    lineUp(cat);
    clues[laid].visible = true;
    host.say(words.clue(laid));
    laid += 1;
    walk.audio?.findChime?.();
    if (laid < clues.length) return true;
    host.advance(STEP.gathering); themeCue('hook');
    host.say(words.beavers());
    host.say(words.go());
    return true;
  }

  function coming(/** @type {number} */ dt, /** @type {THREE.Vector3} */ cat) {
    if (cats.length && near(cat)) { spoken = true; since = PAUSE; call(0.8); host.say(words.truce(mine)); host.say(words.how()); return; }
    const at = way.along(cat);
    if (at > best + 3) { best = at; ladder.progress(); }
    if (ladder.update(dt) >= 3) scent(cat);
    const far = Math.hypot(cat.x - rock.x, cat.z - rock.z);
    if (ladder.level >= 1 && sinceCall > 8) { sinceCall = 0; call(Math.max(0.2, 1 - far / 80)); }
  }

  const show = (/** @type {boolean} */ on) => {
    if (on === shown) return;
    shown = on;
    ring.visible = on;
    clues.forEach((s, i) => { s.visible = on && i < laid && !(laid >= clues.length && since > KEPT); });
    if (!on) { camp.restore(); clearLog(false); }
  };

  return {
    over: () => laid >= clues.length,
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {THREE.Vector3} */ cat) {
      show(true);
      camp.hide();
      clearLog(true);
      rideRock();
      clock += dt; since += dt; sinceScent += dt; sinceCall += dt;
      if (!spoken) coming(dt, cat);
      else if (laid && laid < clues.length && near(cat)) lineUp(cat);
      if (laid >= clues.length && since > KEPT) for (const s of clues) s.visible = false;
      for (const c of cats) animateCat(c.group, 'requestPet', clock + c.phase, 0);
    },
    cue: () => (spoken ? null : { key: 'come', goal: front, caller: rock }), // (the cue marks, ?cues=1)
    // (until she is there the card keeps its own two lines, which say the way: ../cards.js)
    soFar: () => (spoken && laid < clues.length ? [words.nowLay(clues.length - laid)] : null),
    prompt: (/** @type {THREE.Vector3} */ cat) => (spoken && laid < clues.length && near(cat) ? words.lay() : null),
    interact() { lay(host.cat.position); },
    meow(/** @type {THREE.Vector3} */ cat) {
      if (lay(cat) || spoken) return;
      call(0.4);
      sinceScent = 99;
      scent(cat);
      host.say(words.wait());
    },
    paused: () => show(false),
    dispose: () => { camp.restore(); clearLog(false); },
  };
}
