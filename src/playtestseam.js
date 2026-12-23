// The play-test seam: what the play-test harness (scripts/playtest/, docs/playtest.md) asks a running walk. Loaded by one line
// in main.js only when the address has ?playtest=1 AND the harness's own page script is there (window.__ptClock), so no player's
// page ever fetches it. It captions the game's sounds (a player hears them; the player agent cannot) and gives the judge the
// job's step and the cat's spot. It writes only when the judge moves a stuck job past a step.

import { bus } from './events.js';
import { findPath } from './pathfind.js';
import { isWadeableAt } from './player.js';

/** @typedef {import('./types/session.js').WalkSession} Walk */
/** @typedef {{ update?: (dt: number, t: number, p: unknown) => void, cue?: () => { key?: string, goal?: Pt & { level?: number } | null, cueText?: string | null, take?: readonly Pt[] | null } | null, state?: { told?: boolean, beat?: number, step?: number, idle?: number } }} StoryLive */
/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {{ job?: string, step: number, two?: boolean }} Credit */
/** @typedef {{ recipe?: { id?: string, steps?: { kind?: string, kidSays?: string, where?: Pt, itemAt?: Pt }[] } | null, run?: { index?: number } | null, active?: boolean, done?: boolean, troubles?: string[], credit?: (ev: Credit) => void, claim?: (id: string) => boolean, release?: (id: string) => void }} Job */

// What each sound of src/audio.js is to the ear. A sound not here (footsteps, ticks, music) gets no caption.
export const SOUND_WORDS = Object.freeze({
  meow: 'a cat meows', purr: 'purring', chime: 'a chime', findChime: 'a "found it" chime', bell: 'a bell', rideBell: 'a ride bell', creak: 'a creak',
  waterSplash: 'a splash', bark: 'a dog barks', hiss: 'a hiss', cluck: 'a hen clucks', crow: 'a rooster crows', moo: 'a cow moos', bleat: 'a bleat',
  peep: 'a peep', trill: 'a trill', firework: 'a firework', landThump: 'a soft thud', fanfare: 'a happy fanfare', unlockFanfare: 'a big fanfare',
  collectArp: 'a collecting jingle', whiskerPing: 'a whisker ping', shutter: 'a camera click', zoomWind: 'wind rushing past', pounceWhoosh: 'a whoosh',
});
export const CUE_WORDS = Object.freeze({
  mew: 'a small mew', rattle: 'a rattling noise', gull: 'a gull crying', bubble: 'bubbles', squeak: 'a squeak', call: 'a cat calling',
  chime: 'a soft chime', thump: 'a thump-thump', snore: 'snoring', quack: 'a duck quacking',
});

/** The caption of a placed sound: only what stereo and loudness tell an ear. -> null when too quiet to hear. */
export function cueCaption(/** @type {string} */ voice, /** @type {number} */ pan, /** @type {number} */ gain) {
  if (!(gain > 0.01)) return null;
  const side = pan < -0.35 ? 'to your left' : pan > 0.35 ? 'to your right' : 'ahead or behind';
  const loud = gain < 0.12 ? 'faint, ' : gain > 0.6 ? 'close, ' : '';
  return `${CUE_WORDS[/** @type {keyof typeof CUE_WORDS} */ (voice)] ?? 'a sound'} (${loud}${side})`;
}

const spot = (/** @type {Pt | null | undefined} */ p) => (p && Number.isFinite(p.x) && Number.isFinite(p.z) ? { x: p.x, z: p.z } : null);

/** @param {{ audio: object, player: { addOrbit(dx: number, dy: number): void, setTouchEngaged(on: boolean): void, viewYaw?: () => number }, getSession: () => Walk | null }} deps */
export function install({ audio, player, getSession }, target = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (globalThis))) {
  /** @type {string[]} */ const heard = [];
  const hear = (/** @type {string | null} */ line) => { if (line && heard.length < 400) heard.push(line); };
  const a = /** @type {Record<string, unknown> & { isMuted?: () => boolean }} */ (audio);
  for (const [name, words] of Object.entries(SOUND_WORDS)) {
    const play = a[name];
    if (typeof play !== 'function') continue;
    a[name] = (/** @type {unknown[]} */ ...args) => { if (!a.isMuted?.()) hear(words); return play.apply(audio, args); };
  }
  target.__ptHear = (/** @type {string} */ voice, /** @type {number} */ pan, /** @type {number} */ gain) => hear(cueCaption(voice, pan, gain));
  let start = /** @type {{ x: number, z: number } | null} */ (null); // where the walk began
  // A job's own code may hold the one-job-at-a-time gate (src/jobgate.js): who does, so the judge can see it and let go.
  const owners = /** @type {Set<string>} */ (new Set());
  const watched = new WeakSet();
  const job = () => {
    const j = /** @type {Job | null} */ (/** @type {unknown} */ (getSession()?.job ?? null));
    const claim = j?.claim;
    if (j && claim && !watched.has(j)) {
      watched.add(j);
      owners.clear();
      j.claim = (id) => { const ok = claim.call(j, id); if (ok) owners.add(id); return ok; };
      const release = j.release;
      j.release = (id) => { owners.delete(id); release?.call(j, id); };
    }
    return j;
  };
  // what an errand, a story or a hand-built job moves: the awards paid this walk, the errands' own states and the saved record
  const awards = /** @type {{ type: string, key: string }[]} */ ([]);
  bus.on('discovery', (/** @type {{ type: string, key: string }} */ e) => { awards.push({ type: e.type, key: e.key }); });
  const saved = () => { try { return JSON.parse(/** @type {Storage | undefined} */ (target.localStorage)?.getItem('whisker-walk-save') ?? '{}'); } catch { return {}; } };
  const errandStates = (/** @type {Walk | null} */ s) => {
    const all = /** @type {Record<string, { state?: string } | null | undefined>} */ (/** @type {unknown} */ (s?.errands ?? {}));
    return Object.fromEntries(['race', 'hop', 'stalk', 'sniff', 'brave', 'lend'].map((k) => [k, (k === 'race' ? /** @type {{ state?: string } | null} */ (s?.race ?? null) : all[k])?.state ?? null]));
  };
  /** The running race's next hoop (for the control's guide). */
  const raceNext = (/** @type {Walk | null} */ s) => { const r = /** @type {{ state?: string, currentRing?: number, rings?: Pt[] } | null | undefined} */ (/** @type {unknown} */ (s?.race)); return r?.state === 'running' && r.rings ? spot(r.rings[(r.currentRing ?? 1) - 1]) : null; }; // (currentRing counts from 1, as the HUD does)
  // The place story running on this walk: its open step (the cue's key, goal and words) and its state. A story that takes a step by
  // itself (Castle Hill's 90 idle seconds) is noted, so the judge never counts that step as the player's.
  const nudged = /** @type {string[]} */ ([]);
  const wrapped = new WeakSet();
  let seenKey = false, noCue = 0;
  /** Scent Meadow's three finds and the family at the rug (read only), or null elsewhere. */
  const scentNow = (/** @type {Walk | null} */ s) => { const st = /** @type {{ found?: Record<string, boolean>, gathered?: boolean } | undefined} */ (/** @type {{ areaLife?: { trails?: { state?: unknown } } } | null} */ (s)?.areaLife?.trails?.state); return st?.found ? { found: { ...st.found }, gathered: !!st.gathered } : null; };
  const storyNow = (/** @type {Walk | null} */ s) => {
    const live = /** @type {StoryLive | null} */ (/** @type {{ live?: () => unknown } | null | undefined} */ (s?.story)?.live?.() ?? null);
    if (!live) return null;
    const update = live.update;
    if (update && !wrapped.has(live)) {
      wrapped.add(live);
      live.update = (dt, t, p) => { const key = live.cue?.()?.key ?? null, idle = live.state?.idle ?? 0; update.call(live, dt, t, p); const after = live.cue?.()?.key ?? null; if (after !== key && idle + Math.min(dt, 0.25) >= 89.9) nudged.push(String(key)); };
    }
    let cue = /** @type {ReturnType<NonNullable<StoryLive['cue']>> | null} */ (null);
    try { cue = live.cue?.() ?? null; } catch { cue = null; }
    const st = live.state ?? {};
    seenKey = seenKey || !!cue?.key; noCue = cue?.key ? 0 : noCue + 1; // Silverleaf and the Great Wall end with no cue and no `told`: three empty reads after a step is "told"
    return { key: cue?.key ?? null, goal: spot(cue?.goal), level: cue?.goal?.level ?? null, words: cue?.cueText ?? null, take: (cue?.take ?? []).map(spot), told: (st.told ?? st.beat === 5) === true || (seenKey && noCue >= 3) || (cue === null && typeof st.beat === 'number' && st.beat >= 4), step: typeof st.step === 'number' ? st.step : null, nudged: nudged.slice() };
  };
  const api = {
    sounds: () => heard.splice(0),
    /** The control player's guide: the corners of a walkable way from the cat to (x, z), by the game's own route-finder (the sniff trail's), or null. */
    route(/** @type {number} */ x, /** @type {number} */ z) {
      const s = getSession(), p = s?.cat?.position, area = /** @type {{ bounds?: { minX: number, maxX: number, minZ: number, maxZ: number } } | null} */ (s?.areaData ?? null);
      if (!s || !p || !area?.bounds) return null;
      const g = /** @type {{ flat?: boolean, canStep?: (ax: number, az: number, bx: number, bz: number) => boolean }} */ (s.ground);
      const span = Math.max(area.bounds.maxX - area.bounds.minX, area.bounds.maxZ - area.bounds.minZ);
      const way = findPath((/** @type {number} */ wx, /** @type {number} */ wz) => isWadeableAt(/** @type {never} */ (area), wx, wz), area.bounds, { x: p.x, z: p.z }, { x, z }, { cell: Math.max(1, Math.ceil(span / 190)), canStep: typeof g.canStep === 'function' ? g.canStep : null, maxCells: 60000 });
      return way?.map((w) => ({ x: Math.round(w.x * 10) / 10, z: Math.round(w.z * 10) / 10 })) ?? null;
    },
    /** The judge puts the cat at a spot (a story step it moves her past). */
    place(/** @type {number} */ x, /** @type {number} */ z) { const s = getSession(); if (!s) return false; s.cat.position.set(x, s.ground.y(x, z), z); return true; },
    engage() { player.setTouchEngaged(true); },
    turn(/** @type {number} */ radians) { player.addOrbit(radians / 0.0045, 0); }, // (what a mouse moved sideways does)
    state() {
      const s = getSession(), j = job(), p = s?.cat?.position;
      const index = j?.run?.index ?? 0;
      const step = j?.recipe?.steps?.[index];
      if (p && !start) start = { x: p.x, z: p.z };
      const mouth = /** @type {{ held?: { id?: string } | null } | undefined} */ (/** @type {{ mouth?: unknown } | undefined} */ (/** @type {unknown} */ (s?.carry))?.mouth);
      return {
        gate: [...owners], holding: mouth?.held?.id ?? null,
        awards: awards.slice(), save: saved(), errands: errandStates(s), raceNext: raceNext(s), sniffTo: spot(/** @type {{ sniff?: { target?: () => Pt | null } }} */ (/** @type {unknown} */ (s?.errands ?? {})).sniff?.target?.()), story: storyNow(s), scent: scentNow(s), view: player.viewYaw?.() ?? null,
        walking: !!s, cat: p ? { x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, z: Math.round(p.z * 10) / 10 } : null,
        job: j?.recipe?.id ?? null, index, steps: j?.recipe?.steps?.map((x) => x.kind ?? '?') ?? null, done: !!j?.done,
        meant: j?.recipe?.steps?.map((x) => x.kidSays ?? '') ?? null, // what a child is meant to think at each step, for the report
        aim: spot(step?.where) ?? spot(step?.itemAt), items: /** @type {{ items?: Pt[] } | undefined} */ (step)?.items?.map((p) => spot(p)) ?? null, mover: spot(/** @type {{ mover?: Pt | null }} */ (/** @type {unknown} */ (j))?.mover), waiting: j?.troubles ?? [], prompt: s?.prompt ? true : false,
      };
    },
    // The judge's "move on": the job counts step `step` of job `id` as done (a job not yet noticed starts instead), and the cat is set where that step ends.
    skip(/** @type {string} */ id, /** @type {number | null} */ step) {
      const s = getSession(), j = job();
      if (!s || !j?.credit) return false;
      // Not noticed yet: the job starts, and she is put back where the walk began, as if she had just found it.
      const to = step === null ? start : spot(j.recipe?.steps?.[step]?.where);
      if (step === null) { for (const owner of [...owners]) j.release?.(owner); j.credit({ job: id, step: 0, two: false }); }
      else j.credit({ job: id, step });
      if (to) s.cat.position.set(to.x, s.ground.y(to.x, to.z), to.z);
      return true;
    },
  };
  target.__ptGame = Object.freeze(api);
  return api;
}
