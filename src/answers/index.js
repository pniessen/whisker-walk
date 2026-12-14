// Every press answers with a reaction in the world: a burst or a still ring at the thing, one small sound per family, and a short
// line at the bottom of the screen (docs/superpowers/specs/2026-12-12-every-press-answers-design.md). A lazy module: the story host's
// chunk, the errands chunk and the walk's own interactions (which fetch it once at walk start) hold it. No save write, no rng draw.
import { Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import { NOT_YET } from '../placestory/neighborhood/answers.js';
// (the id comes from a caller, so this reads it through the table under another name: the clanphrases scan wants literal ids at phrase( calls.
// Every id here is in words.js, which joins the table when this chunk arrives.)
import { phrase as lineWord } from '../clanphrases.js';
import './words.js';
import { walkRow } from './walkkinds.js';

/** @typedef {{ x: number, z: number, y?: number }} At */
/** @typedef {'take' | 'give' | 'accept' | 'success' | 'look' | 'use' | 'notyet'} Kind */
/**
 * What a press needs from its door. Every field is optional: a missing one is simply not done (a press is never an error).
 * fx: the burst pool; audio: the walk's sounds; scene: where a still ring goes; ground: the height the thing stands at;
 * reduced: reduced motion (a still ring, no burst); ring: a still ring even when not reduced (an errand's start, which bursts nothing); pose: the one who reacts turns or straightens (the actor's own hook);
 * line: the words, already read (a caller's own text); lineId: a phrase id (src/answers/words.js, or any id in the phrase table), read here through phrase();
 * session/walk: the older cuestory.js spelling of fx and audio.
 * @typedef {{ fx?: unknown, audio?: unknown, scene?: unknown, ground?: unknown, reduced?: boolean, ring?: boolean, pose?: (() => void) | null, line?: string | null, lineId?: string | null, key?: string, session?: unknown, walk?: unknown }} AnswerOpts
 */

const LINE_MS = 2500;
const RING_MS = 1100;
const RING_COLOUR = 0x88bce6; // the cool colour of "not yet" (the still ring)
const FAMILIES = Object.freeze({
  take: { sound: 'peep', burst: true },
  give: { sound: 'chime', burst: true },
  accept: { sound: 'trill', burst: true },
  success: { sound: 'findChime', burst: true },
  look: { sound: 'tick', ring: true },
  use: { sound: 'landThump', burst: true },
  notyet: { tune: NOT_YET, ring: true },
});

/** The count of answers, the last kind and the last line shown, the recent kinds (8), and the acts the net caught silent (slice 3). @typedef {{ count: number, lastKind: string | null, lastLine: string | null, recent: string[], silent: Set<string> }} Ledger */
/** @type {Ledger | null} */
let ledger = null;
/** @type {Element | null} */
let lineEl = null;
let lineTimer = 0;

function initLedger() {
  if (!ledger) ledger = { count: 0, lastKind: null, lastLine: null, recent: [], silent: new Set() };
  return ledger;
}

// The line's one style, put in once (the same way cuestory.js puts its cue card's).
/** @param {Document} doc */
function ensureLineStyle(doc) {
  const id = 'hud-answer-style';
  if (doc.getElementById(id)) return;
  const st = doc.createElement('style');
  st.id = id;
  st.textContent = '#hud-answer-line{position:fixed;left:50%;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 150px);transform:translateX(-50%);width:max-content;max-width:min(520px,calc(100vw - 48px));text-align:center;pointer-events:none;background:rgba(20,26,38,0.66);border-radius:12px;padding:8px 14px;font-size:18px;font-weight:700;text-shadow:0 1px 1px rgba(0,0,0,0.6);overflow-wrap:anywhere;opacity:0;transition:opacity 0.3s ease;z-index:4}#hud-answer-line.on{opacity:1}#hud-answer-line.reduced{transition:none}html.tv #hud-answer-line{bottom:calc(var(--tv-s,1)*120px);font-size:calc(30px*var(--tv-s,1));max-width:calc(900px*var(--tv-s,1))}';
  (doc.head ?? doc.documentElement ?? doc.body).appendChild(st);
}

/**
 * The line, at the bottom of the screen for 2.5 s. textContent only (never innerHTML). Replaces the one before it.
 * @param {string} text @param {boolean} reduced
 */
function showLine(text, reduced) {
  const doc = /** @type {Document | undefined} */ (globalThis.document);
  if (!doc || typeof doc.createElement !== 'function') return;
  try {
    const host = doc.body; // (the body, not the HUD box: a transformed HUD would make a fixed line sit inside it, at the top)
    if (!host) return;
    ensureLineStyle(doc);
    lineEl?.remove();
    globalThis.clearTimeout(lineTimer);
    const el = doc.createElement('div');
    el.id = 'hud-answer-line';
    el.className = reduced ? 'reduced' : '';
    el.textContent = text;
    host.appendChild(el);
    lineEl = el;
    if (!reduced) void el.offsetWidth; // (the fade starts from its first frame)
    el.classList.add('on');
    lineTimer = globalThis.setTimeout(() => { el.remove(); if (lineEl === el) lineEl = null; }, LINE_MS);
  } catch {
    // The line is a courtesy beside the sound and the world reaction: a page without the parts it wants shows no line, and the press goes on.
  }
}

/**
 * A still ring lying on the ground at p: drawn once, never moves, gone after RING_MS (reduced motion: the whole reaction).
 * @param {unknown} scene @param {{ x: number, y: number, z: number }} p @param {number} colour
 */
function stillRing(scene, p, colour) {
  if (!scene || typeof (/** @type {{ add?: unknown }} */ (scene)).add !== 'function') return;
  const geo = new RingGeometry(0.42, 0.52, 28);
  const mat = new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.85, depthWrite: false });
  const ring = new Mesh(geo, mat);
  ring.userData = { answerRing: true }; // (clearRings takes it down when its errand is disposed)
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(p.x, p.y, p.z);
  const s = /** @type {{ add(o: unknown): void, remove(o: unknown): void }} */ (scene);
  s.add(ring);
  globalThis.setTimeout(() => { s.remove(ring); geo.dispose(); mat.dispose(); }, RING_MS);
}

/**
 * answer(kind, at, opts): one press answered. Counts it in the ledger first, always (the guard reads the count), then the world
 * reaction at `at`, the sound and the line. Synchronous, and it never throws into the press.
 * @param {Kind} kind @param {At} at @param {AnswerOpts} [opts]
 * @returns {Ledger}
 */
export function answer(kind, at, opts = {}) {
  const ley = initLedger();
  ley.count++;
  ley.lastKind = kind;
  ley.recent.push(kind);
  if (ley.recent.length > 8) ley.recent.shift();
  const fam = /** @type {(typeof FAMILIES)[Kind] | undefined} */ (FAMILIES[kind]);
  if (!fam) return ley;
  const fx = opts.fx ?? /** @type {{ fx?: unknown } | undefined} */ (opts.session)?.fx;
  const audio = /** @type {Record<string, unknown> | null | undefined} */ (opts.audio ?? /** @type {{ audio?: unknown } | undefined} */ (opts.walk)?.audio);
  const ground = /** @type {{ y?(x: number, z: number): number } | null | undefined} */ (opts.ground);
  const reduced = !!opts.reduced;
  const p = { x: at.x, y: at.y ?? (ground?.y?.(at.x, at.z) ?? 0) + 1.1, z: at.z };

  // The world: a still ring (look, notyet, a press that asks for one, and everyone under reduced motion), else the white and pink burst pair.
  if ('ring' in fam || reduced || opts.ring) {
    stillRing(opts.scene, p, kind === 'notyet' ? RING_COLOUR : 0xffffff);
  } else if ('burst' in fam) {
    const burst = /** @type {{ burst?: (at: unknown, colour: number, n: number) => void } | undefined} */ (fx);
    burst?.burst?.(p, 0xffffff, 16);
    burst?.burst?.(p, 0xff9fc8, 8);
  }
  if (opts.pose) { try { opts.pose(); } catch { /* the one who reacts is a story's own hook: a throw there never stops the press */ } }

  // The sound: a family's own, or the not-yet two falling notes (playTune takes the notes, not a name).
  if ('tune' in fam) {
    const play = /** @type {{ playTune?: (notes: unknown) => void } | null | undefined} */ (audio);
    play?.playTune?.(fam.tune);
  } else if ('sound' in fam) {
    const sound = audio?.[fam.sound];
    if (typeof sound === 'function') sound.call(audio);
  }

  const line = opts.lineId ? String(lineWord(/** @type {never} */ (opts.lineId))) : opts.line ?? null;
  if (line) { ley.lastLine = line; showLine(line, reduced); } // (a press with no line keeps the last line shown)
  return ley;
}

/**
 * A story's say(kind, at, words): answer() with the story's own session, scene, ground and reduced motion, and the walk's audio read at each press.
 * @param {{ session?: unknown, scene?: unknown, ground?: unknown, reducedMotion?: boolean }} host @param {{ audio?: unknown }} walk
 */
export function storyAnswers(host, walk) {
  return (/** @type {Kind} */ kind, /** @type {At} */ at, /** @type {{ lineId?: string, line?: string, pose?: (() => void) | null }} */ words = {}) =>
    answer(kind, at, { session: host.session, audio: walk.audio, scene: host.scene, ground: host.ground, reduced: !!host.reducedMotion, ...words });
}

/**
 * answerWalk(s, ok, audio): the walk's own E press (interacthandle.js) answered by its prompt kind (walkkinds.js). The reaction goes at the thing
 * (its group, or the cat), the family's sound unless the press makes its own, and the line. ok false: the press could not work (not yet).
 * @param {{ prompt?: { kind?: string, data?: unknown } | null, cat?: { position: { x: number, y: number, z: number } }, fx?: unknown, scene?: unknown, ground?: unknown, reducedMotion?: boolean }} s
 * @param {boolean} ok @param {Record<string, unknown> | null | undefined} audio
 * @returns {Ledger | null}
 */
export function answerWalk(s, ok, audio) {
  const data = /** @type {Record<string, unknown> | null | undefined} */ (s.prompt?.data);
  const row = walkRow(String(s.prompt?.kind ?? ''), data, ok !== false);
  if (!row || !s.cat) return null;
  const group = /** @type {{ group?: { position?: At } } | null | undefined} */ (data)?.group;
  const at = group?.position ?? s.cat.position;
  return answer(/** @type {Kind} */ (row.family), { x: at.x, z: at.z }, {
    fx: s.fx, audio: row.own && row.family !== 'notyet' ? null : audio, scene: s.scene, ground: s.ground, reduced: !!s.reducedMotion, lineId: row.lineId, // (a press that has its own sound keeps it on success; a not-yet always has the falling notes)
  });
}

/**
 * Takes down the answer rings still in a scene (an errand's own dispose: a ring lasts about a second, but a freed errand must leave nothing behind).
 * @param {unknown} scene
 */
export function clearRings(scene) {
  const s = /** @type {{ children?: { userData?: { answerRing?: boolean }, geometry?: { dispose?(): void }, material?: { dispose?(): void } }[], remove?(o: unknown): void } | null | undefined} */ (scene);
  for (const o of [...(s?.children ?? [])]) {
    if (!o.userData?.answerRing) continue;
    s?.remove?.(o);
    o.geometry?.dispose?.();
    o.material?.dispose?.();
  }
}

export function getLedger() {
  return ledger;
}

export function resetLedger() {
  ledger = null;
}
