// Scene validator and timeline (docs/superpowers/specs/2026-12-12-cutscenes-design.md, sections 1.1, 1.2 and 2.5). Pure: no DOM, no
// camera, no THREE. A scene that fails validateScene() never starts (src/scenes/run.js); the contract tests of each place run it too.
// The timeline is the one arithmetic the player and the tests share: where each shot starts, how long it holds, and when the scene ends.

/** @typedef {import('../types/placestory.d.ts').Scene} Scene */
/** @typedef {import('../types/placestory.d.ts').SceneShot} SceneShot */
/** @typedef {{ kind?: unknown, who?: unknown, at?: unknown, name?: unknown, prop?: unknown, path?: unknown, id?: unknown }} Act */
/** @typedef {{ x?: unknown, z?: unknown }} Spot */

export const KINDS = Object.freeze(['walk', 'face', 'look', 'pose', 'move', 'sound']);
export const POSES = Object.freeze(['sit', 'call', 'hop', 'wave', 'stand']);
export const CAPTION_MAX = 90; // characters, the design's limit for one caption line
export const CAPTIONS_MAX = 3; // per scene
export const SHOTS = Object.freeze({ open: [2, 5], end: [2, 4] });
export const LENGTH = Object.freeze({ open: [8, 15], end: [6, 10] }); // seconds, the sum of the shots' spans
export const ACTIONS_MAX = 3; // at once in one shot
export const CAST_MAX = 4; // actors and props together
export const READ_S_PER_CHAR = 0.06; // reduced motion: how long a caption is held (proposed in the design)
export const STILL_MIN_S = 2.0; // reduced motion: no shot is held for less

/** @param {unknown} v @returns {boolean} */
const finite = (v) => typeof v === 'number' && Number.isFinite(v);
/** @param {Spot | null | undefined} s */
const isSpot = (s) => !!s && typeof s === 'object' && finite(s.x) && finite(s.z);
/** @param {Record<string, unknown> | null | undefined} c */
const camOk = (c) => !!c && ['x', 'y', 'z', 'lookX', 'lookY', 'lookZ'].every((k) => finite(c[k]));

/**
 * The caption's text, or null when the shot has none. undefined when the caption function throws: a bad caption is a problem the
 * validator reports, not a crash.
 * @param {SceneShot | null | undefined} shot @returns {string | null | undefined}
 */
function captionText(shot) {
  if (!shot || shot.caption === undefined) return null;
  try { return typeof shot.caption === 'function' ? shot.caption() : null; } catch { return undefined; }
}

/** Rounds a time to a tenth, for a message. @param {number} n */
const round = (n) => Math.round(n * 10) / 10;

/**
 * The problems with a scene, as short sentences. [] means the scene is fine.
 * @param {unknown} data @returns {string[]}
 */
export function validateScene(data) {
  if (!data || typeof data !== 'object') return ['not a scene'];
  const scene = /** @type {Scene} */ (data);
  const bad = /** @type {string[]} */ ([]);
  const { id, place, story, when, bit, skipTo } = scene;
  const shots = Array.isArray(scene.shots) ? scene.shots : null;
  const cast = scene.cast ?? {};
  const end = scene.end ?? {};
  if (typeof place !== 'string' || typeof story !== 'string' || !place || !story) bad.push('place and story must be names');
  if (when !== 'open' && when !== 'end') bad.push('when must be open or end');
  if (typeof id !== 'string' || id !== `${place}-${when}`) bad.push('id must be <place>-<when>');
  if (!Number.isInteger(bit) || bit < 0 || bit > 29) bad.push('bit must be 0 to 29');
  if (skipTo !== 'end') bad.push("skipTo must be 'end'");
  if (!shots) return [...bad, 'shots must be a list'];
  const [minS, maxS] = when === 'open' || when === 'end' ? SHOTS[when] : [0, 0];
  if (shots.length < minS || shots.length > maxS) bad.push(`${when} needs ${minS} to ${maxS} shots, has ${shots.length}`);

  // the cast: at most four, each from the copy or the story (with a handle)
  const names = Object.keys(cast);
  if (names.length > CAST_MAX) bad.push(`at most ${CAST_MAX} cast members, has ${names.length}`);
  for (const n of names) {
    const c = /** @type {Record<string, unknown>} */ (cast[n] ?? {});
    if (c.from !== 'copy' && c.from !== 'story') bad.push(`cast ${n} must come from copy or story`);
    if (c.from === 'story' && typeof c.handle !== 'string') bad.push(`cast ${n} from story needs a handle`);
  }
  for (const n of Object.keys(end)) if (!names.includes(n)) bad.push(`end names ${n}, who is not in the cast`);

  let at = 0;
  let total = 0;
  let captions = 0;
  for (const [i, shot] of shots.entries()) {
    const where = `shot ${i + 1}`;
    if (!finite(shot?.dur) || shot.dur <= 0) bad.push(`${where}: dur must be a positive number`);
    else {
      if (!finite(shot.at) || Math.abs(shot.at - at) > 1e-6) bad.push(`${where}: at must be ${round(at)}, the sum of the shots before`);
      at += shot.dur;
      total += shot.dur;
    }
    if (!camOk(/** @type {Record<string, unknown> | undefined} */ (shot?.cam))) bad.push(`${where}: cam needs six finite numbers`);
    const raw = /** @type {unknown} */ (shot?.action);
    const acts = /** @type {Act[]} */ (raw === undefined ? [] : Array.isArray(raw) ? raw : [raw]);
    if (acts.length > ACTIONS_MAX) bad.push(`${where}: at most ${ACTIONS_MAX} actions at once`);
    for (const a of acts) {
      if (!KINDS.includes(/** @type {string} */ (a?.kind))) { bad.push(`${where}: unknown action ${String(a?.kind)}`); continue; }
      if (a.kind === 'sound' && typeof a.id !== 'string') bad.push(`${where}: a sound needs an id`);
      if ('who' in a && !names.includes(/** @type {string} */ (a.who))) bad.push(`${where}: ${String(a.kind)} names ${String(a.who)}, who is not in the cast`);
      if (typeof a.at === 'string' && !names.includes(a.at)) bad.push(`${where}: ${String(a.kind)} aims at ${a.at}, who is not in the cast`);
      if (a.kind === 'pose' && !POSES.includes(/** @type {string} */ (a.name))) bad.push(`${where}: unknown pose ${String(a.name)}`);
      if (a.kind === 'move') {
        const pathOk = Array.isArray(a.path) ? a.path.every((p) => isSpot(p)) : !!(a.path && typeof a.path === 'object' && 'ring' in a.path);
        if (!names.includes(/** @type {string} */ (a.prop)) || !pathOk) bad.push(`${where}: move needs a cast prop and a path`);
        else if (!(/** @type {string} */ (a.prop) in end)) bad.push(`${where}: prop ${String(a.prop)} moves, so it needs an end state`);
      }
      if ('who' in a && !(/** @type {string} */ (a.who) in end)) bad.push(`${where}: ${String(a.who)} moves, so it needs an end state`);
    }
    const text = captionText(shot);
    if (text === undefined) bad.push(`${where}: the caption did not read`);
    else if (text !== null) {
      captions++;
      if (typeof text !== 'string' || text.length === 0 || text.length > CAPTION_MAX) bad.push(`${where}: a caption is 1 to ${CAPTION_MAX} characters`);
    }
  }
  if (captions > CAPTIONS_MAX) bad.push(`at most ${CAPTIONS_MAX} captions, has ${captions}`);
  const [minL, maxL] = when === 'open' || when === 'end' ? LENGTH[when] : [0, 0];
  if (total < minL || total > maxL) bad.push(`${when} runs ${round(total)} s: it must be ${minL} to ${maxL} s`);
  return bad;
}

/**
 * Where each shot starts and how long it holds, in seconds from the scene's start. Motion: the spans as declared. Reduced motion: each
 * shot is a still held for the longer of STILL_MIN_S and its caption's reading time (no fades, no walks); no total limit applies.
 * @param {Scene} scene @param {{ reduced?: boolean }} [opts] @returns {{ starts: number[], holds: number[], total: number }}
 */
export function sceneTimeline(scene, { reduced = false } = {}) {
  const shots = Array.isArray(scene?.shots) ? scene.shots : [];
  const holds = shots.map((s) => {
    if (!reduced) return Number(s?.dur) || 0;
    const text = captionText(s);
    const reading = typeof text === 'string' ? text.length * READ_S_PER_CHAR : 0;
    return Math.max(STILL_MIN_S, reading);
  });
  const starts = [];
  let t = 0;
  for (const h of holds) { starts.push(t); t += h; }
  return { starts, holds, total: t };
}

/**
 * The index of the shot that is on screen at time t (the last one once the timeline is over).
 * @param {{ starts: number[], holds: number[] }} tl @param {number} t
 */
export function shotAt(tl, t) {
  let i = 0;
  for (let k = 0; k < tl.starts.length; k++) if (t >= tl.starts[k]) i = k;
  return i;
}
