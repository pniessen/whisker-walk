// The host a place story runs in (docs/story-host.md): a lazy chunk, fetched with the story by hook.js. It hands the story the
// walk and its saved record, keeps count of what the story puts into the world so all of it goes at walk end, and stops a story
// that throws (the walk goes on without it).
import { storyRecord, writePlaceStory } from './change.js';
import { PLACE_STORIES } from './list.js';
import { pick as pickUp } from '../carry.js';
import { nearAny } from '../game/stepnear.js';
import { solo } from '../coopsolo.js';
import { cuesOn } from '../cues.js';
import { raiseRank } from '../catranks.js';
import { walkedCatId } from '../walkedcat.js';
import { refreshOwnTag } from '../game/owntag.js';
import { mulberry32 } from '../rng.js';
import { track } from '../diagnostics.js';
import { createSceneRun } from '../scenes/run.js';

/** @typedef {import('../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('../types/placestory.js').PlaceStoryChange} PlaceStoryChange */
/** @typedef {{ place: string, session: import('../types/placestory.js').StorySession, resumed: boolean, note: (where: string, err: unknown) => void, walk: Record<string, unknown>, cues?: typeof import('./cuestory.js') | null }} Start */
/**
 * @typedef {{ scene: import('three').Scene, areaData: import('../types/placestory.js').StoryAreaData, ground: { y(x: number, z: number): number },
 *   progression: { state: import('../types/save.js').State, savePlaceStory(apply: (state: import('../types/save.js').State) => boolean): boolean },
 *   audio?: unknown, hud: { toast(text: string, points?: number, opts?: { story?: boolean, onShown?: () => void }): void, setToastHold?(on: boolean): void }, log: { awardOnce(type: string, key: string, label: string): number }, reducedMotion: boolean, seed?: number }} Walk
 */

const PICK_UPS = new Set(['carry', 'collect', 'yarn-pick']);
// a nap, a scent over their mark, a gift spot, a nose to touch: after the part
const ASIDES = new Set(['rest', 'border-mark', 'gift-leave', 'stray', 'stray-feed', 'stray-gift', 'clan-greet', 'clan-boop', 'clan-patrol', 'ghost']);
const hash = (/** @type {string} */ s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const itemId = (/** @type {string} */ place, /** @type {string} */ id) => `story-${place}-${id}`;

function freeObject(/** @type {import('three').Object3D} */ object) {
  object.traverse((o) => {
    const mesh = /** @type {import('three').Mesh} */ (o);
    mesh.geometry?.dispose?.();
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) m?.dispose?.();
  });
}

/** @param {import('../types/placestory.js').PlaceStory} story @param {Start & { scenes?: import('../types/placestory.d.ts').Scene[] | null, replay?: string | null }} start */
export function createPlaceStory(story, { place, session, resumed, note, walk, cues: cueMod, scenes, replay = null }) {
  const w = /** @type {Walk} */ (/** @type {unknown} */ (walk));
  const added = /** @type {import('three').Object3D[]} */ ([]);
  const pushed = /** @type {[object[], object][]} */ ([]);
  const items = new Set();
  const rng = mulberry32((((w.seed ?? 0) >>> 0) ^ hash(place)) >>> 0);
  const key = PLACE_STORIES[place]?.record ?? place; // (rows may share one record: the Long Dry's five territories)
  const rec = () => storyRecord(w.progression.state, key);
  const write = (/** @type {PlaceStoryChange} */ change) => w.progression.savePlaceStory((state) => writePlaceStory(state, key, change));
  const deed = (/** @type {1 | 2} */ rank) => {
    const raised = w.progression.savePlaceStory((state) => raiseRank(state, walkedCatId(state), rank));
    if (raised) refreshOwnTag(session.cat, w.progression.state); // (her name tag follows her new rank)
    return raised;
  };
  const push = (/** @type {object[]} */ into, /** @type {object} */ thing) => { into.push(thing); pushed.push([into, thing]); };
  const held = () => session.carry?.mouth.held?.id ?? null;
  const drop = (/** @type {string} */ id) => {
    const mouth = session.carry?.mouth;
    if (mouth && mouth.held?.id === id) { mouth.held = null; mouth.grip = 0; }
    session.carry?.items.take(id);
  };

  // The pay waits for the lines the story has said: the counter moves with the last line shown, not before it. What is still owed is
  // paid when the walk ends or the page is hidden, so it is never lost (it is paid once: awardOnce).
  let queued = 0;
  const owed = /** @type {string[]} */ ([]);
  const payOwed = () => { for (const label of owed.splice(0)) w.log.awardOnce('quest', `placestory-${place}`, label); };
  const shown = () => { if (--queued <= 0) { queued = 0; payOwed(); } };
  const pay = (/** @type {string} */ label) => { if (queued > 0) owed.push(label); else w.log.awardOnce('quest', `placestory-${place}`, label); };
  const onHide = () => payOwed();

  /** @type {StoryHost} */
  const host = {
    place, resumed, session, rng, walk,
    scene: w.scene, areaData: w.areaData, ground: w.ground, progression: w.progression, reducedMotion: w.reducedMotion,
    get cat() { return session.cat; },
    get marks() { return !!cues; }, // (the new cue marks are really here: only then does a story put its old glints away)
    record: rec,
    step: () => rec().step,
    isDone: () => rec().done === 1,
    advance: (step) => { const before = rec().step; const ok = write({ step }); if (ok && before !== step) track('story', { id: place, step, out: 'step' }); return ok; },
    // The story is told: saved, and paid once ever (only the first write says true). It pays as a neighbour's quest does: an award
    // type of its own would put a new lifetime tally in the save, beyond the record.
    finish(label) {
      if (!write({ done: true })) return false;
      track('story', { id: place, step: rec().step, out: 'done' });
      pay(label);
      run?.ended(); // (its ending scene, if the place has one, plays from the next frame: after the reward is saved)
      return true;
    },
    // One part of a story told in parts (a Long Dry chapter): its bit saved and paid once ever, the story NOT done.
    part(bit, label, change = {}) {
      if ((rec().flags & bit) === bit || !write({ ...change, flags: bit | (change.flags ?? 0) })) return false;
      track('story', { id: place, part: bit, out: 'part' });
      pay(label);
      if (key === 'longdry' && change.step === 1) deed(1); // (her prologue: the cat she walks is an apprentice)
      return true;
    },
    // A deed that raises the rank of the cat she walks (src/catranks.js): 1 apprentice, 2 warrior. Never lowers.
    rank: deed,
    setFlags: (flags) => write({ flags }),
    hasFlags: (flags) => (rec().flags & flags) === flags,
    keep: (bit) => write({ keeps: 1 << bit }),
    best: (i, score) => write({ best: [i, score] }),
    time: (i, ms) => write({ time: [i, Math.round(ms)] }),
    slot: (i) => rec().slot[i] ?? 0,
    setSlot: (i, value) => write({ slot: [i, value] }),
    say(text) { queued++; w.hud.toast(text, 0, { story: true, onShown: shown }); },
    jobBusy: () => !!session.job?.active,
    add(object) { w.scene.add(object); added.push(object); return object; },
    addPerch: (perch) => push((w.areaData.perches ??= []), perch),
    addCollider: (collider) => push((w.areaData.colliders ??= []), collider),
    // A thing of the story's own, lying in the world for her mouth: never slips in rain, never kept as a den keepsake.
    addItem({ id, kind, label, mesh, x, z, reach }) {
      const full = itemId(place, id);
      const it = session.carry?.items.addHidden({ id: full, kind, label, mesh });
      if (!it) return false;
      it.story = true;
      if (reach) it.reach = reach;
      items.add(full);
      session.carry?.items.placeAt(full, x, z);
      return true;
    },
    holding: () => { const id = held(); return id && items.has(id) ? id.slice(itemId(place, '').length) : null; },
    // Straight into her mouth (a walk begun with the slot saying she holds it).
    hold(id) {
      const full = itemId(place, id);
      const it = session.carry?.items.list.find((i) => i.id === full);
      if (!it || !session.carry || !pickUp(session.carry.mouth, it)) return false;
      session.carry.items.hold(full, session.cat);
      if (live) /** @type {{ findChime?(): void } | undefined} */ (w.audio)?.findChime?.(); // (not a walk picked up with it already in her mouth)
      return true;
    },
    removeItem: (id) => drop(itemId(place, id)),
  };

  // the walk's goals chip and skill badges are put away while a part of the Long Dry is played (the tips are held by
  // game/tips.js): the story's gold arrows were hidden behind the badges
  const chipsHidden = /** @type {Set<string>} */ (new Set());
  const goalsChip = (/** @type {boolean} */ hide) => {
    for (const id of ['hud-goals', 'hud-badges']) {
      if (hide === chipsHidden.has(id)) continue;
      const chip = globalThis.document?.getElementById?.(id);
      if (!chip) continue;
      if (hide) chipsHidden.add(id); else chipsHidden.delete(id);
      chip.style.visibility = hide ? 'hidden' : '';
    }
  };

  globalThis.addEventListener?.('pagehide', onHide);
  let live = /** @type {import('../types/placestory.js').StoryLive | null} */ (null);
  let run = /** @type {ReturnType<typeof createSceneRun> | null} */ (null); // the place's cut scenes (?scenes=1 only; src/scenes/run.js)
  /** @type {{ update(dt: number, cat: { x: number, z: number }, live: unknown): void, afterCamera(dt: number): void, dispose(): void, open: string | null } | null} */ let cues = null;
  let gone = false;
  function dispose() {
    if (gone) return;
    gone = true;
    try { if (rec().done !== 1) track('story', { id: place, step: rec().step, out: 'left' }); } catch { /* a report is never a failure */ }
    payOwed();
    globalThis.removeEventListener?.('pagehide', onHide);
    goalsChip(false);
    w.hud.setToastHold?.(false);
    try { cues?.dispose(); } catch (err) { note('area', err); }
    run?.dispose();
    try { live?.dispose?.(); } catch (err) { note('area', err); }
    for (const id of items) drop(String(id));
    for (const [from, thing] of pushed) { const i = from.indexOf(thing); if (i >= 0) from.splice(i, 1); }
    for (const object of added) { object.removeFromParent(); freeObject(object); }
  }
  // Every call into the story: a throw ends the story for this walk, never the walk.
  /** @template T @param {() => T} fn @param {T} otherwise @returns {T} */
  const safe = (fn, otherwise) => {
    if (gone) return otherwise;
    try { return fn(); } catch (err) { note('area', err); dispose(); return otherwise; }
  };
  // A second cat on this screen that cannot play it (src/coop/acts.js not in) pauses the story; what it has put in the world stays.
  const on = solo;

  // The shared marks and help ladder for the open step (cuestory.js; hook.js fetched it, null with ?cues=0). Without them the story keeps its old glints (host.marks).
  try { cues = (cuesOn() ? cueMod?.createStoryCues(host) : null) ?? null; } catch (err) { note('area', err); }
  live = safe(() => story.start(host), null);
  if (!live) { dispose(); return null; }
  // Cut scenes: only with ?scenes=1 and the place's scene data (hook.js loads it then). Nothing here runs without them.
  if (scenes?.length) run = createSceneRun({ scenes, place, session: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (session)), reducedMotion: !!w.reducedMotion, camera: /** @type {{ camera?: unknown }} */ (/** @type {unknown} */ (w)).camera, replay, onSeen: (scene) => { write({ seen: 1 << scene.bit }); } });

  let offeredBefore = false;
  const api = {
    host,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('three').Vector3} */ catPos) {
      if (run && !on()) run.dispose(); // a second cat on this screen ends a scene at once (its end path)
      safe(() => (on() ? live?.update?.(dt, t, catPos) : live?.paused?.()), undefined);
      safe(() => cues?.update(dt, catPos, on() ? /** @type {never} */ (live) : null), undefined);
      if (run && on()) { try { run.update(dt, t, rec()); } catch (err) { note('scene', err); run.dispose(); } }
      if (key === 'longdry') { const busy = api.busy(); goalsChip(busy); w.hud.setToastHold?.(busy); }
    },
    // The interact line, offered over whatever else was chosen (game/interactions.js): a story speaks only by its own things.
    offer(/** @type {{ cat: { position: import('three').Vector3 }, prompt: unknown }} */ s, /** @type {(text: string) => void} */ setPrompt) {
      const line = on() ? safe(() => live?.prompt?.(s.cat.position) ?? null, null) : null;
      if (!line) {
        if (offeredBefore) { // (its line is withdrawn: never left up, for tapping)
          offeredBefore = false;
          if (/** @type {{ data?: unknown } | null} */ (s.prompt)?.data === api) { s.prompt = null; setPrompt(/** @type {never} */ (null)); }
        }
        // while a part is played nothing else is picked up over it (a treasure, a pebble, the wool: it stays where it lies)
        // (nor a thing of the story's own that only the story may hand her: the walk's scan knows nothing of its rules)
        const held = /** @type {{ kind?: string, data?: { story?: boolean } } | null} */ (s.prompt);
        const kind = held?.kind ?? '';
        const away = PICK_UPS.has(kind) ? (held?.data?.story ? live?.ownItems : api.busy()) : ASIDES.has(kind) && api.busy();
        if (away) { s.prompt = null; setPrompt(/** @type {never} */ (null)); }
        return;
      }
      offeredBefore = true;
      s.prompt = { kind: 'story', data: api };
      setPrompt(line);
    },
    // After player.update has placed the follow camera: a story's cut sequence writes the camera last (the apprentice ceremony).
    // (while a cut scene plays the camera is the scene's: the story's own camera writes wait for it)
    afterCamera(/** @type {number} */ dt) { if (on()) safe(() => { if (run?.busy) run.afterCamera(dt); else live?.afterCamera?.(dt); cues?.afterCamera(dt); }, undefined); },
    // The walk has settled its view (walk.js, before the Ready and "Welcome back!" cards, which run no update).
    settled() { if (on()) safe(() => live?.settled?.(), undefined); },
    interact() { if (on()) safe(() => live?.interact?.(), undefined); },
    meow(/** @type {import('three').Vector3} */ catPos) { if (on()) safe(() => live?.meow?.(catPos), undefined); },
    jump: () => on() && safe(() => live?.jump?.() === true, false),
    busy: () => on() && safe(() => live?.busy?.() === true, false),
    // a step's target in reach (game/stepnear.js): the story offers a line here, a thing of its own lies by her, or what it points at is near
    near: (/** @type {import('three').Vector3} */ p) => on() && safe(() => !!live?.prompt?.(p) || nearAny(p, [...(live?.targets?.() ?? []),
      ...(session.carry?.items.list.filter((i) => i.onGround && items.has(i.id)).map((i) => /** @type {{ mesh?: { position: unknown } }} */ (i).mesh?.position) ?? [])]), false),
    // the paw would not climb here just now (the story takes it): no jump tip or badge
    noClimb: () => on() && safe(() => live?.noClimb?.() === true, false),
    // a story may let a cat who crept up to the yard dog stop there unnoticed (src/yarddog.js)
    softPaws: () => on() && safe(() => live?.softPaws?.() === true, false),
    // what the jump button would do by one of the story's things, for the paw's badge (game/tips.js), else null
    paw: () => (on() ? safe(() => live?.paw?.() ?? null, null) : null),
    cueOpen: () => !!cues?.open,
    live: () => live, // (read only by the play-test seam, src/playtestseam.js: the open step's cue and the story's state)
    dispose,
  };
  return api;
}
