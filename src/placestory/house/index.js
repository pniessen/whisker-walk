// THE OLD HOUSE: "Drawings from Strange Corners" (docs/story-host.md is the host.) A lazy chunk on the place story host.
// Old Thimble sits on a cushion in the hall with a child's drawing of part of the house. The child finds where the artist sat, faces the same way and meows.
// Five corners, then a torn drawing of two little doors whose latch opens a jump between the kitchen and the attic, and on later walks the drawings she
// dreams of. Saved: only state.placeStories.house (step, done, flags, keeps, slot[0]); hints and misses are for one walk.
import { animateCat } from '../../cat/animator.js';
import { aimNotice } from '../../cat/headaim.js';
import { aimEars } from '../../cat/earaim.js';
import { cameraOffset } from '../../catcam.js';
import { zoomView, DEFAULT_ZOOM_STEP } from '../../camzoom.js';
import { buildHouseThings } from './things.js';
import { createDrawingCard } from './card.js';
import { createFade } from './fade.js';
import { WORDS } from './words.js';
import { houseCue } from './cue.js';
import { cuesOn } from '../../cues.js';
import {
  CAT_AT, CAT_YAW, SPOT, SEAT, LOOKS, DOORS, DOOR, CORNERS, NAPS, BIT, TORN, NAP_SLOT, nextCorner, cleanSlot, spotOfSlot, onSpot, rightCorner, facingOf, yawOf, hintFor,
} from './spots.js';

const TURN = 1.4; // rad/s: how fast she turns on her cushion
const HINT_S = 6;
const ANSWER_S = 3;
const PUZZLES = CORNERS.length;
const wrap = (/** @type {number} */ a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// What the story reads of the walk and the session beyond what the host names.
/** @typedef {{ player?: { halt?(): void, setViewYaw?(yaw: number): void, forward?(): { x: number, z: number } }, camera?: import('three').Camera, log?: { count?(key: string): number } | null, audio?: { purr?(secs: number): void, meow?(loud: number, pitch: number, opts: object, kind: string): void, findChime?(): void } | null }} Walk */
/** @typedef {{ kind: string, level: string, id: string, x0: number, z0: number, x1: number, z1: number }} Section */
/** @typedef {{ sections?: Section[], sectionMeshes: Map<string, import('three').Object3D> }} House */
/** @typedef {{ areaLife?: { settle?(pos: unknown, camera: unknown): void, drawing?: { full?: Set<string>, near?: Set<string> } }, perched?: boolean, traversal?: { busy?: boolean } }} Sess */

export const story = {
  /** @param {import('../../types/placestory.js').StoryHost} host */
  start(host) {
    const { ground } = host;
    const session = /** @type {Sess} */ (/** @type {unknown} */ (host.session));
    const walk = /** @type {Walk} */ (host.walk);
    const house = /** @type {{ house?: House }} */ (host.areaData).house;
    const cat = () => host.cat.position;
    const things = buildHouseThings((x, z) => ground.y(x, z));
    for (const o of things.all) host.add(o);
    host.addCollider({ x: CAT_AT.x, z: CAT_AT.z, r: SEAT.r, level: 'ground', oldCat: true });
    const old = things.cat;
    const card = createDrawingCard();
    const fade = createFade();

    // ---- the record ----
    const flags = () => host.record().flags;
    const slot = () => host.slot(0);
    const setSlot = (/** @type {number} */ v) => host.setSlot(0, v);
    const open = () => !!(flags() & BIT.passage);
    // A merged save may name a drawing already solved: the flags win.
    if (cleanSlot(slot(), flags()) !== slot()) setSlot(cleanSlot(slot(), flags()));
    // (a passage opened on the other device before the story finished there: done and the ribbon follow the flag)
    if (open() && !host.isDone()) { host.keep(0); host.finish(WORDS.finish); }

    // Her dreams, on about every second walk once the passage is open. A dream she has already shown comes back until it is found.
    let napIndex = -1;
    if (open()) {
      const pending = slot() >= NAP_SLOT ? slot() - NAP_SLOT : -1;
      if (pending >= 0 || host.rng() < 0.5) {
        const left = NAPS.findIndex((_, i) => !(flags() & BIT.nap(i)));
        napIndex = pending >= 0 ? pending : left >= 0 ? left : Math.min(NAPS.length - 1, Math.floor(host.rng() * NAPS.length));
      }
    }
    let asleep = napIndex >= 0;

    // ---- this walk only ----
    const misses = /** @type {Record<number, number>} */ ({});
    let hinted = false;
    let hintAt = /** @type {{ x: number, y: number, z: number } | null} */ (null);
    let hintT = 0;
    let purrT = 0;
    let mewIn = -1;
    let upT = 0, chirpIn = -1; // a right meow while a job runs: seconds left of her looking up, and till she chirps
    let belowIn = -1;
    let rattle = 0;
    let t = 0;
    let armed = true;
    let going = /** @type {'kitchen' | 'attic' | null} */ (null);
    let heard = false; // she has meowed at the attic door and heard it below

    const audio = () => walk.audio;
    const purr = (/** @type {number} */ secs = 1.4) => { purrT = secs; audio()?.purr?.(secs); };
    const busy = () => host.jobBusy();
    const catNear = (/** @type {number} */ r) => dist(cat(), CAT_AT) <= r && Math.abs(cat().y - CAT_AT.y) < 1;

    // The drawing waiting at the cushion: its slot number, or 0 when there is none.
    function waiting() {
      if (!open()) {
        const next = nextCorner(flags());
        return next >= 0 ? next + 1 : TORN;
      }
      return napIndex >= 0 ? NAP_SLOT + napIndex : 0;
    }
    const pictureOf = (/** @type {number} */ n) => /** @type {import('./pictures.js').PictureId} */ (n === TORN ? 'torn' : spotOfSlot(n)?.id);

    function showDrawing() {
      const n = waiting();
      if (!n) return;
      if (asleep) { asleep = false; purr(1); }
      setSlot(n);
      card.open(pictureOf(n));
    }

    function solve(/** @type {number} */ n) {
      setSlot(0);
      purr(2);
      audio()?.findChime?.();
      if (n >= NAP_SLOT) {
        host.setFlags(BIT.nap(n - NAP_SLOT));
        napIndex = -1;
      } else {
        host.setFlags(BIT.corner(n - 1));
        let count = 0;
        for (let i = 0; i < PUZZLES; i++) if (flags() & BIT.corner(i)) count += 1;
        host.advance(count);
      }
      host.say(WORDS.solved);
    }

    function openPassage() {
      host.setFlags(BIT.passage);
      host.advance(PUZZLES + 1);
      host.keep(0);
      setSlot(0);
      host.finish(WORDS.finish);
      host.say(WORDS.done);
      audio()?.findChime?.();
      armed = false; // she is standing by the door: she steps away before it takes her
    }

    // ---- the little doors ----
    const doorNear = (/** @type {'kitchen' | 'attic'} */ id, /** @type {number} */ r) => dist(cat(), DOORS[id].step) <= r && Math.abs(cat().y - DOORS[id].y) < SPOT.high;
    const torn = () => !open() && nextCorner(flags()) < 0;

    function through(/** @type {'kitchen' | 'attic'} */ from) {
      const to = DOORS[from === 'kitchen' ? 'attic' : 'kitchen'];
      const p = host.cat;
      const yaw = yawOf(to.out[0], to.out[1]);
      p.position.set(to.land.x, ground.y(to.land.x, to.land.z), to.land.z);
      p.rotation.y = yaw;
      walk.player?.halt?.();
      walk.player?.setViewYaw?.(yaw);
      const view = zoomView(DEFAULT_ZOOM_STEP);
      walk.camera?.position?.copy(p.position).add(cameraOffset(yaw, 0.18, view.dist, view.height));
      // the house draws the level she is on, and sinks the walls in the way, at once
      session.areaLife?.settle?.(p.position, walk.camera);
    }

    function passage(/** @type {number} */ dt) {
      if (going) {
        if (fade.update(dt) === 'middle') { through(going); }
        if (!fade.active) going = null;
        return;
      }
      if (!open()) return;
      let inside = /** @type {'kitchen' | 'attic' | null} */ (null);
      if (doorNear('kitchen', DOOR.through)) inside = 'kitchen';
      else if (doorNear('attic', DOOR.through)) inside = 'attic';
      if (!inside) { armed = true; return; }
      if (!armed || busy() || session.perched || session.traversal?.busy) return;
      const d = DOORS[inside];
      const f = facingOf(host.cat.rotation.y);
      if (f.x * d.out[0] + f.z * d.out[1] > -0.5) return; // she must be walking into it
      armed = false;
      going = inside;
      walk.player?.halt?.();
      fade.start(DOOR.fade);
    }

    // ---- Old Thimble ----
    function poseOldCat(/** @type {number} */ dt) {
      const child = cat();
      const close = catNear(SPOT.leave + 2);
      const n = waiting();
      let look = /** @type {{ x: number, y: number, z: number } | null} */ (null);
      if (!asleep) {
        const pointAt = n && n !== TORN && (misses[n] ?? 0) >= 2 ? LOOKS[/** @type {keyof typeof LOOKS} */ (/** @type {{ floor: string }} */ (spotOfSlot(n)).floor)] : null;
        if (hintT > 0) hintT -= dt;
        if (upT > 0) { upT -= dt; look = { x: child.x, y: child.y + 1.5, z: child.z }; }
        else if (pointAt) look = pointAt;
        else if (hintT > 0) look = hintAt;
        else if (close) look = { x: child.x, y: child.y + 0.3, z: child.z };
      }
      // she turns on her cushion toward what she looks at, and settles back to face the front door
      const want = look ? yawOf(look.x - CAT_AT.x, look.z - CAT_AT.z) : CAT_YAW;
      const turn = wrap(want - old.rotation.y);
      const step = host.reducedMotion ? turn : Math.sign(turn) * Math.min(Math.abs(turn), TURN * dt);
      if (!asleep) old.rotation.y += step;
      const pose = asleep ? 'nap' : 'requestPet';
      animateCat(old, pose, t, 0, host.reducedMotion);
      const w = aimNotice(old, look, dt, 0, { kind: 'look', pose });
      aimEars(old, look, w);
    }

    // The story's things are drawn with their level, as the house draws its own: nothing of the ground floor while a wing doorway is near.
    function show() {
      const drawing = session.areaLife?.drawing;
      const shown = (/** @type {string} */ level) => !drawing?.full || (drawing.full.has(level) && !(level === 'ground' && (drawing.near?.size ?? 0) > 0));
      old.visible = things.cushion.visible = shown('ground');
      things.paper(waiting() > 0);
      for (const d of Object.values(things.doors)) {
        d.group.visible = shown(d.door.level);
        // a little door goes down and up with its wall
        const wall = wallOf(d.door);
        d.group.scale.y = wall ? Math.max(0.001, wall.scale.y) : 1;
        if (wall && (!wall.visible || wall.scale.y < 0.5)) d.group.visible = false;
      }
      for (const m of things.marks) {
        m.set(flags());
        m.mesh.visible = !!m.mesh.userData.drawn && shown(m.level);
      }
    }
    const walls = new Map();
    function wallOf(/** @type {typeof DOORS.kitchen} */ d) {
      if (!walls.has(d)) {
        const s = house?.sections?.find((q) => q.kind === 'wall' && q.level === d.level && segDist(d.wall, q) < 0.15);
        walls.set(d, s ? house?.sectionMeshes.get(s.id) ?? null : null);
      }
      return walls.get(d);
    }

    function hint() {
      if (hinted || asleep || !catNear(SPOT.hint)) return;
      hinted = true;
      const log = walk.log;
      const where = hintFor((key) => log?.count?.(key) ?? 0, host.progression.state.golden ?? [], () => host.rng());
      if (!where) { purr(1.6); host.say(WORDS.purr); return; }
      hintAt = LOOKS[/** @type {keyof typeof LOOKS} */ (where)];
      hintT = HINT_S;
      host.say(WORDS.hint(where));
    }

    show();
    poseOldCat(0);

    return {
      update(/** @type {number} */ dt) {
        t += dt;
        if (card.isOpen && !catNear(SPOT.leave)) card.close();
        hint();
        if (mewIn >= 0 && (mewIn -= dt) < 0) audio()?.meow?.(0.9, 0.78, {}, 'mew'); // from the hall, heard on every floor
        if (chirpIn >= 0 && (chirpIn -= dt) < 0) audio()?.meow?.(0.9, 1.2, {}, 'chirp'); // her answer to a right meow during a job
        if (belowIn >= 0 && (belowIn -= dt) < 0) { audio()?.meow?.(0.3, 1.1, {}, 'mew'); host.say(WORDS.below); }
        if (purrT > 0) purrT -= dt;
        passage(dt);
        // the doors: shut until the latch is lifted, then ajar (shut again while a job runs); a tried one rattles
        rattle = Math.max(0, rattle - dt);
        for (const [id, d] of Object.entries(things.doors)) {
          d.open(open() && !busy());
          const shake = id === 'kitchen' && rattle > 0 && !host.reducedMotion ? 0.025 * Math.sin(rattle * 40) : 0;
          d.group.position.z = d.door.wall.z + shake * d.door.out[0];
          d.group.position.x = d.door.wall.x + shake * d.door.out[1];
        }
        show();
        poseOldCat(dt);
      },

      prompt() {
        if (card.isOpen) return WORDS.away;
        if (going) return null;
        if (catNear(SPOT.ask)) {
          if (asleep) return WORDS.wake;
          return waiting() ? WORDS.look : null;
        }
        if (torn()) {
          if (doorNear('attic', DOOR.ask) && heard) return WORDS.lift;
          if (doorNear('kitchen', DOOR.ask)) return WORDS.latched;
        }
        return null;
      },

      interact() {
        if (card.isOpen) { card.close(); return; }
        if (catNear(SPOT.ask)) { showDrawing(); return; }
        if (!torn()) return;
        if (doorNear('attic', DOOR.ask) && heard) openPassage();
        else if (doorNear('kitchen', DOOR.ask)) {
          rattle = 0.6;
          audio()?.meow?.(0.15, 1.5, {}, 'chirp');
          host.say(WORDS.stuck);
        }
      },

      meow() {
        if (card.isOpen) { card.close(); return; } // (the meow button puts the drawing away: it is no guess)
        if (catNear(SPOT.greet)) { purr(1.2); return; }
        // while a place job runs the story waits (the meow is the job's; the drawing stays in hand), but the right place is answered in the world: she looks up and chirps, no words
        if (busy()) { if (torn() ? doorNear('attic', DOOR.ask) : rightCorner(slot(), flags(), cat(), facingOf(host.cat.rotation.y), walk.player?.forward?.())) { upT = ANSWER_S; chirpIn = 0.7; } return; }
        if (torn() && doorNear('attic', DOOR.ask)) {
          heard = true;
          belowIn = 0.9;
          return;
        }
        const n = slot(), target = spotOfSlot(n);
        if (!target || cleanSlot(n, flags()) !== n) return;
        if (onSpot(target.spot, cat(), facingOf(host.cat.rotation.y), walk.player?.forward?.())) { solve(n); return; }
        if (cuesOn() && !nearLike(target, cat())) return; // (?cues=1: the meow is asking; only the look-alike corner is a wrong guess)
        misses[n] = (misses[n] ?? 0) + 1;
        setSlot(0);
        mewIn = 0.7;
        host.say(WORDS.wrong);
      },

      cue: () => (busy() ? null : houseCue({ slot: slot(), waiting: waiting(), torn: torn(), heard, done: host.isDone() })),
      // the walk's view is settled where she stands: a walk picked up in the attic shows its card with the house drawn for there
      settled: show,

      // (the jump button puts the drawing away)
      jump() {
        if (!card.isOpen) return false;
        card.close();
        return true;
      },

      dispose() {
        card.close();
        fade.dispose();
        things.dispose();
      },

      // a second cat on this screen: the story waits, Old Thimble is not in a walk of two, and the doors she opened stay shut
      paused() {
        card.close();
        fade.dispose();
        going = null;
        for (const d of Object.values(things.doors)) d.open(false);
        show();
        old.visible = false;
      },
    };
  },
};

// Is she at the drawing's look-alike corner? (A dream's drawing has none: its own corner, faced wrong, is the near miss.)
function nearLike(/** @type {{ spot: { x: number, z: number, y: number }, like?: { x: number, z: number, y: number } }} */ c, /** @type {{ x: number, y: number, z: number }} */ p) {
  return [c.spot, c.like].some((s) => !!s && dist(p, s) <= SPOT.near * 2 && Math.abs(p.y - s.y) <= SPOT.high);
}

// Metres from a point to a wall section's line.
function segDist(/** @type {{ x: number, z: number }} */ p, /** @type {{ x0: number, z0: number, x1: number, z1: number }} */ s) {
  const dx = s.x1 - s.x0, dz = s.z1 - s.z0;
  const t = Math.max(0, Math.min(1, ((p.x - s.x0) * dx + (p.z - s.z0) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - s.x0 - dx * t, p.z - s.z0 - dz * t);
}
