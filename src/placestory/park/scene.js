// The Blackbirds' Tree in the world: the pair, the nest and what is in it, the fledglings, the magpie, the things she can carry and
// the glints. index.js and the stages say what happens; this holds the shapes, puts each bird at its home for the step the story is
// at, and keeps their sounds. Nothing here saves.
import * as THREE from 'three';
import { withLocalUuids } from '../../world/localuuids.js';
import { createMagpie } from '../roofs/magpie.js';
import { createBird, createNest, twig, wool, moss, grey, blackFeather, egg, glint, magpieIcon } from './birds.js';
import { STEP, nestLook } from './rules.js';
import { NEST, SONG, HIGH, OAK, LIES, BUSHES, FAMILY, FLEDGE } from './spots.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {ReturnType<typeof createBird>} Bird */

const GLINTS = 4;
export const GLINT_R = 16;
const POP_S = 1.1;
const ITEM_MESH = { wool, moss, feather: grey };

/** @param {StoryHost} host */
export function createParkScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`blackbirds:${key}`, fn));
  const root = local('group', () => host.add(new THREE.Group()));
  root.name = 'blackbirds';
  const put = (/** @type {string} */ key, /** @type {() => THREE.Object3D} */ make) => { const o = local(key, make); o.name = `blackbirds:${key}`; root.add(o); return o; };
  const y = (/** @type {{ x: number, z: number }} */ p) => host.ground.y(p.x, p.z);

  const cock = local('cock', () => createBird('cock'));
  const hen = local('hen', () => createBird('hen'));
  const fledges = [0, 1].map((i) => local(`fledge${i}`, () => createBird('fledge')));
  const magpie = local('magpie', createMagpie);
  const birds = [cock, hen, ...fledges];
  for (const b of birds) { b.group.name = `blackbirds:${b.kind}`; root.add(b.group); }
  magpie.group.name = 'blackbirds:magpie';
  root.add(magpie.group);
  magpie.group.visible = false;
  const nest = local('nest', createNest);
  nest.group.position.set(NEST.x, NEST.y, NEST.z);
  root.add(nest.group);
  const twigMesh = put('twig', twig);
  twigMesh.visible = false;
  const prize = put('prize', blackFeather);
  prize.visible = false;
  const thought = put('thought', () => new THREE.Group());
  thought.visible = false;
  const icons = /** @type {Record<string, THREE.Object3D>} */ ({ twig: twig(), egg: egg(), magpie: magpieIcon() });
  for (const [k, o] of Object.entries(icons)) { o.name = `blackbirds:icon-${k}`; o.visible = false; thought.add(o); }
  const glints = Array.from({ length: GLINTS }, (_, i) => put(`glint${i}`, glint));

  // what she can carry: the three soft things, hidden until they are laid out
  const ids = /** @type {const} */ (['wool', 'moss', 'feather']);
  for (const id of ids) {
    local(`item:${id}`, () => {
      host.addItem({ id, kind: 'ribbon', label: { wool: 'a tuft of wool', moss: 'a pad of moss', feather: 'a soft feather' }[id], mesh: ITEM_MESH[id](), ...LIES[id] });
      host.removeItem(id);
    });
  }

  /** each bird's rest pose when nothing drives it */
  const rest = /** @type {Map<unknown, string>} */ (new Map(birds.map((b) => [b, 'perch'])));
  rest.set(magpie, 'sit');
  const later = /** @type {{ t: number, fn: () => void }[]} */ ([]);
  const homes = /** @type {Map<Bird, { p: At, r: import('./birds.js').Rest }>} */ (new Map());
  const pops = /** @type {{ o: THREE.Object3D, t: number, s: number }[]} */ ([]);
  let t = 0, songAt = 3, notes = /** @type {number[]} */ ([]), clock = 0;

  /** Everything at its home for this step. `open`: a stage is open today (what it shows has changed in view). */
  function sync(/** @type {number} */ step, /** @type {number} */ flags, /** @type {boolean} */ open, place = true) {
    nest.sync(nestLook(step, flags, open));
    const home = (/** @type {Bird} */ b, /** @type {At} */ p, /** @type {import('./birds.js').Rest} */ r) => { if (place) { b.place(p); rest.set(b, r); } homes.set(b, { p, r }); };
    home(cock, SONG, 'sing');
    if (place) for (const f of fledges) f.group.visible = false;
    if (step < STEP.NEST) home(hen, { x: OAK.x + 0.6, y: y(OAK), z: OAK.z - 1.7 }, 'peck');
    else if (step <= STEP.EGGS) home(hen, { x: NEST.x, y: NEST.y + 0.2, z: NEST.z }, 'perch');
    else if (step === STEP.CHICKS) home(hen, { x: NEST.x + 0.5, y: NEST.y + 0.12, z: NEST.z + 0.2 }, 'perch');
    else if (step === STEP.FLEDGED && !open) { // both fledglings under their bushes, a parent feeding each
      FLEDGE.forEach((f, i) => { const b = BUSHES[f.bush]; if (place) fledges[i].group.visible = true; home(fledges[i], { x: b.x - 0.7, y: y(b), z: b.z + 0.3 }, 'peck'); });
      home(hen, { x: BUSHES[0].x - 1.5, y: y(BUSHES[0]), z: BUSHES[0].z + 0.2 }, 'peck');
      home(cock, { x: BUSHES[1].x + 1.5, y: y(BUSHES[1]), z: BUSHES[1].z }, 'peck');
    } else if (step === STEP.FLEDGED) {
      fledges.forEach((f, i) => { if (place) f.group.visible = true; home(f, { x: FAMILY[i + 2].x, y: y(FAMILY[i + 2]), z: FAMILY[i + 2].z }, 'peck'); });
      home(hen, { x: FAMILY[0].x, y: y(FAMILY[0]), z: FAMILY[0].z }, 'peck');
      home(cock, { x: FAMILY[1].x, y: y(FAMILY[1]), z: FAMILY[1].z }, 'peck');
    } else { // flown: the family lives in the oak
      fledges.forEach((f, i) => { if (place) f.group.visible = true; home(f, { x: HIGH.x - i * 0.7, y: HIGH.y - 0.3, z: HIGH.z + i * 0.3 }, 'perch'); });
      home(hen, { x: NEST.x + 0.5, y: NEST.y + 0.12, z: NEST.z + 0.2 }, 'perch');
    }
    if (place) twigMesh.visible = false;
  }
  /** a thing appears in view: it grows in, with a sparkle */
  function pop(/** @type {THREE.Object3D} */ o, /** @type {number} */ s = 1) { pops.push({ o, t: 0, s }); o.scale.setScalar(host.reducedMotion ? s : 0.05); }
  function sparkle(/** @type {At} */ p, color = 0xfff2b0, n = 10) { /** @type {{ fx?: { burst(at: At, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); }

  /** The cock's song (a few bright notes, softer the further she is) and the chinks, as the walk's own trill. */
  const audio = /** @type {{ trill?: (v?: number, p?: number) => void, cluck?: (v?: number, p?: number) => void } | undefined} */ (host.walk.audio);
  const near = (/** @type {number} */ d) => Math.max(0, 1 - d / 42);
  const voice = {
    chink(/** @type {number} */ d = 0) { audio?.trill?.(0.32 * near(d), 3.6); },
    song(/** @type {number} */ d = 0) { notes = [0, 0.16, 0.34, 0.62, 0.8, 1.05].map((n) => clock + n); songAt = clock + 10; pending = near(d); },
    chatter(/** @type {number} */ d = 0) { for (let i = 0; i < 6; i++) chat.push(clock + i * 0.28); chatLoud = near(d); },
  };
  let pending = 0, chatLoud = 0;
  const chat = /** @type {number[]} */ ([]);
  const PITCH = [2.4, 2.9, 2.6, 3.2, 2.7, 3.4];

  return {
    cock, hen, fledges, magpie, nest, twigMesh, prize, birds, thought, icons, rest, voice,
    sync, pop, sparkle, local, y,
    /** a thing to do in a while (it is dropped with the walk) */
    later(/** @type {number} */ secs, /** @type {() => void} */ fn) { later.push({ t: secs, fn }); },
    /** a bird flies back to where the story has it live (and takes up its pose there) */
    send(/** @type {Bird} */ b, secs = 1.6) {
      const h = homes.get(b);
      if (!h) return;
      b.fly(h.p, secs, 1.1);
      rest.set(b, h.r);
    },
    /** the glints: what is worth a look now */
    glint(/** @type {{ x: number, z: number, h?: number }[]} */ targets, /** @type {{ x: number, z: number }} */ cat) {
      let n = 0; // (each frame: counted, not filtered into a new list)
      for (let j = 0; j < targets.length && n < GLINTS; j++) {
        const p = targets[j];
        if (Math.hypot(p.x - cat.x, p.z - cat.z) >= GLINT_R) continue;
        const g = glints[n];
        g.visible = true;
        g.position.set(p.x, y(p) + (p.h ?? 0.5) + (host.reducedMotion ? 0 : Math.sin(t * 3 + n) * 0.05), p.z);
        g.rotation.y = host.reducedMotion ? 0 : t * 2;
        n++;
      }
      for (; n < GLINTS; n++) glints[n].visible = false;
    },
    /** Takes hold of a bird: nothing but the caller moves it until it is sent home. */
    update(/** @type {number} */ dt, /** @type {number} */ catDist) {
      t += dt;
      clock += dt;
      if (clock >= songAt && rest.get(cock) === 'sing' && !cock.flying) voice.song(catDist);
      while (notes.length && notes[0] <= clock) { notes.shift(); audio?.trill?.(0.22 * pending, 2.1 + (clock * 7) % 1.4); }
      while (chat.length && chat[0] <= clock) { chat.shift(); audio?.cluck?.(0.5 * chatLoud, PITCH[Math.floor(clock * 4) % 6]); }
      for (const b of birds) b.update(dt, /** @type {import('./birds.js').Rest} */ (rest.get(b) ?? 'perch'), host.reducedMotion);
      magpie.update(dt, /** @type {'sit'} */ (rest.get(magpie) ?? 'sit'), host.reducedMotion);
      for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) later.splice(i, 1)[0].fn(); }
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i];
        p.t += dt;
        const k = Math.min(1, p.t / POP_S);
        p.o.scale.setScalar(p.s * (host.reducedMotion ? 1 : 0.05 + 0.95 * (k < 0.7 ? (k / 0.7) * 1.15 : 1.15 - 0.15 * ((k - 0.7) / 0.3))));
        if (k >= 1) pops.splice(i, 1);
      }
    },
    dispose() { for (const id of ids) host.removeItem(id); },
  };
}
