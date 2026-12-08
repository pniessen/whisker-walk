// The walk's cards and their words: the pause / Ready? card, its hint lines, the
// start and chat hints, and the summary's banked lines. Pure functions of a
// session (or of plain values) with no closure state, lifted out of walk.js,
// which re-exports every name so no importer moves.

import { escapeHtml } from './util.js';
import { phrase } from '../clanphrases.js';
import { jobsOn } from '../jobs/jobflag.js';
import { storyRow } from '../placestory/hook.js';
import { PAW } from '../ui/pawicon.js';
import { carryLabel } from '../carry.js';
import { clampZoomStep, maxZoomStep } from '../camzoom.js';
import { jobPauseProps, jobPauseHtml } from './walkjobs.js';
import { pauseSoundHtml, pauseSoundOf } from './pausebits.js';
import { tvState, padHtml } from '../tvseam.js';
import { line as tutorialLine } from '../tutorialwords.js';

// The pause / Ready? card, rebuilt on demand (the crossing card puts it back).
// It sits on a panel like the home screen's, her cat on top when there is a
// portrait (session.portrait; none without WebGL). The buttons hold plain
// text only: main.js routes overlay clicks by e.target.id and rewrites
// #btn-resume's text on the first touch.
//
// One card, three moments (`mode`), so the card says what state the walk is in:
//   'ready'   before the walk has begun: "Ready?" (desktop always, where the
//             first click is what takes the mouse; touch starts walking at once)
//   'back'    a walk picked up again, before it goes on: "Welcome back!"
//   'paused'  any time after the walk has begun: "Paused"
const CARD_TITLE = { ready: 'Ready?', back: 'Welcome back!', paused: 'Paused' };
export function resumeLabel(/** @type {string} */ mode, /** @type {boolean} */ touch) {
  if (mode === 'ready') return touch ? 'Tap to explore' : 'Start exploring (click)';
  return touch ? 'Keep exploring' : 'Keep exploring (click)';
}
// Which moment a session is in. `started` is set by main.js on the first
// engage; `resumed` by startWalk for a walk picked up again.
/** @returns {keyof typeof CARD_TITLE} */
export function cardMode(/** @type {import('../types/gamewalkparts.js').CardSession | null | undefined} */ s) {
  return s?.started ? 'paused' : s?.resumed ? 'back' : 'ready';
}
// The card for a session as it stands. Once the walk has begun the welcome
// line has been read (or toasted) and is left off.
// A lesson on the walk (game/guidewalk.js) adds two things: while it can
// still be skipped, a third, quiet button, "Skip the lesson"; and on the
// guided first walk's Ready? card (a keyboard, before the walk has begun) one
// line of controls in place of the list, which the pause card keeps.
// `sound` ({ sound, music }: each on or off, from settings; pauseSoundOf
// below) adds the Sound and Music switches under the resume button, so a
// child on a touch screen can turn the sound down without ending the walk.
// Not on the Ready? card: nothing has been heard yet.
// With them (controls review, 2026-11-19) the camera's four View steps, as
// chips: the + and − buttons left the walk screen (pinch and the wheel stay),
// and this is where the view is picked now. The den stops at Middle
// (camzoom.js), so Far and Farther are greyed there. In a walk together the
// key list adds the chat keys.
// `note`: one line why she is back on the card (a walk-on that could not
// go). A toast would sit under the card, so the card carries it; it is drawn
// only when passed, so the next time the card is drawn it is gone.
export function pauseCardFor(s, /** @type {boolean} */ touch, sound = /** @type {ReturnType<typeof pauseSoundOf>} */ (null), note = /** @type {string | null} */ (null)) {
  const mode = cardMode(s);
  const L = s.lesson;
  const max = maxZoomStep(s.areaId);
  const view = sound && Number.isInteger(sound.zoom) ? { step: clampZoomStep(sound.zoom, max), max } : null;
  return pauseCardHtml({
    welcome: mode === 'paused' ? null : s.welcome, touch, portrait: s.portrait, mode,
    skip: !!L && !L.finished && !L.skipped,
    oneLine: mode === 'ready' && !touch && L?.kind === 'first' && !L.skipped,
    story: !!s.storyOn, rank: s.rankTitle, sound, view, room: !!s.net, note,
    // Back to where she came from: only after a gate or a gateway, started walk, solo or a room's host.
    back: mode === 'paused' && s.arrivedVia && s.backName && (!s.net || s.net.isHost?.()) ? s.backName : null, ...jobPauseProps(s), // (a job walk adds its premise and the day's extras)
  });
}
export function pauseCardHtml(/** @type {import('../types/gamewalkparts.js').PauseCardOpts} */ { welcome, touch, portrait = /** @type {string | null} */ (null), mode = 'ready', skip = false, oneLine = false, sound = /** @type {ReturnType<typeof pauseSoundOf>} */ (null), view = /** @type {{ step: number, max: number } | null} */ (null), room = false, note = /** @type {string | null} */ (null), back = /** @type {string | null} */ (null), story = false, extras = null, premise = null, extrasLabel = '', rank = '' }) {
  // TV mode with the pad as the input: the pad's words, with button pictures (src/tv/padwords.js).
  const pad = (/** @type {string} */ id) => (tvState.input === 'pad' ? tvState.padLine?.(id) : null);
  const padSegs = pad(oneLine ? 'ready.keys' : 'pad.pause.controls')?.split(' · ');
  const go = pad(mode === 'ready' ? 'pad.go' : 'pad.keep');
  return `<div class="pause-card" role="dialog" aria-modal="true" aria-labelledby="pause-title"><div class="screen-panel">
    ${portrait ? `<img class="screen-cat" src="${escapeHtml(portrait)}" alt="">` : ''}
    <div class="screen-body"><h1 id="pause-title">${CARD_TITLE[mode] ?? CARD_TITLE.ready}</h1>
    ${welcome ? `<p class="home-welcome">${escapeHtml(tvState.on && mode === 'back' ? welcome.replace(/^Welcome back!\s*/, '') : welcome)}</p>` : ''}${note ? `
    <p class="pause-note" role="status">${escapeHtml(note)}</p>` : ''}${rank && mode === 'paused' ? `<p class="pause-rank">🏆 ${escapeHtml(rank)}</p>` : ''}${jobPauseHtml({ mode, premise, extras, extrasLabel })}
    <div class="screen-actions">
      <button id="btn-resume" class="${mode === 'ready' ? 'primary' : 'choice choice-stay'}">${(go && padHtml(go)) || resumeLabel(mode, touch)}</button>${sound && mode !== 'ready' ? pauseSoundHtml(sound, view) : ''}
      ${back ? `<button id="btn-back" class="secondary">${escapeHtml(phrase('walk.back', back))}</button>` : ''}${story ? '<button id="btn-story" class="secondary">Story so far</button>' : ''}<button id="btn-end" class="${mode === 'ready' ? 'secondary' : 'choice choice-home'}">Head home</button>${skip ? `
      <button id="${SKIP_LESSON_ID}" class="quiet">${escapeHtml(tutorialLine('guide.skip'))}</button>` : ''}
    </div>
    <p class="controls-hint">${hintHtml(padSegs ?? (oneLine ? [tutorialLine('ready.keys')] : touch ? TOUCH_HINT : room ? [...KEYS_HINT, ...ROOM_KEYS_HINT] : KEYS_HINT))}</p></div></div></div>`;
}
export const SKIP_LESSON_ID = 'btn-skip-lesson';
// The places with a story card (ui/storycard.js, a lazy chunk; test/storycards.test.js checks the list against the catalog there).
const STORY_PLACES_RE = /^(moon|reef|crystal|jungle|snowville|treehouse|greenhouse|lighthouse|farm|market|house|fair)$/;
const JOB_CARD_RE = /^(neighborhood|park|seaside|docks|woods|river|moor|pines|gorge|roofs)$/; // the ten places with only a welcome card, on a walk with jobs (job sets)
export const hasStoryCard = (/** @type {string} */ areaId) => STORY_PLACES_RE.test(areaId) || (JOB_CARD_RE.test(areaId) && jobsOn());
// At walk start (walk.js): session.storyOn, then session.storyCard once its chunk has come (null until then, and where there is
// none). `cardOpts()` is read when it comes, so the lesson and the visits are the walk's own then.
/** @param {{ storyOn?: boolean, storyCard?: unknown }} session @param {string} areaId @param {{ isCurrent(s: unknown): boolean }} sessionStore @param {(where: string, err: unknown) => void} note @param {() => Record<string, unknown>} cardOpts */
export function startStoryCard(session, areaId, sessionStore, note, cardOpts) {
  session.storyOn = hasStoryCard(areaId);
  session.storyCard = null;
  if (!(session.storyOn ||= !!storyRow(areaId))) return; // (a new place story has its card without jobs too)
  import('../ui/storycard.js').then((m) => {
    if (sessionStore.isCurrent(session)) session.storyCard = m.createStoryCard(cardOpts());
  }, (err) => note('area', err));
}

// A touch walk starts without the Ready? card, so its first few walks say
// how to move in one toast (takeStartLines, given by main.js on the engage).
export const TOUCH_HINT_WALKS = 3;
// The words are in tutorialwords.js. They never say left or right: the move
// side swaps in left-handed mode (guided-first-walk design, 2026-11-15).
export const TOUCH_START_HINT = tutorialLine('start.touch', { touch: true });
export function takeStartLines(/** @type {{ startLines?: string[] | null } | null | undefined} */ session) {
  const lines = Array.isArray(session?.startLines) ? session.startLines : [];
  if (session) session.startLines = null;
  return lines;
}

// The controls hint, one unbreakable piece per control: a line wraps only
// between the dots, never inside "E interact/sniff".
// The full key list (controls review, 2026-11-19); the walk's own strip
// (hud.js KEY_STRIP) has only six. Yarn has no key: the balls lie around.
// Touch: each piece is "Control: what it does", in sentence case, so it reads as a list in TV mode's two-column grid
// (the Board console) and as one line between dots elsewhere. No slashes: a 9-year-old reads them as one word.
const TOUCH_HINT = ['Joystick: walk', 'Drag: look around', 'Pinch: zoom', 'Buttons: pounce, meow, photo', 'Tap a prompt: use it'];
const KEYS_HINT = ['Arrows/WASD move', 'Shift creep', 'Space jump/climb/pounce', 'E do it/sniff', 'V meow', 'C photo', '+/− or wheel zoom', 'M sound', 'Esc pause'];
const ROOM_KEYS_HINT = ['Enter chat', '1–9 say a line'];
// The walk's chat hint. Phones have no number keys, so they're pointed at
// the 💬 button (in the zoom row) instead.
export function chatHintLine(/** @type {boolean} */ touch) {
  return touch ? 'Tap 💬 to chat' : 'Press 1–9 to chat · Enter for phrases';
}

// The guided first walk's own summary lines, in place of the goals tile (bankWalk). `walks` is the save's walk counts with this walk
// in them: a walk left before the finish brings the guide back on the second one, which is no longer the first trip (the den is none).
export function guideSummaryLines(/** @type {import('../types/guidewalk.js').GuideLesson} */ lesson, /** @type {Record<string, number>} */ walks = {}) {
  const firstTrip = Object.entries(walks).reduce((n, [area, w]) => n + (area === 'den' ? 0 : w), 0) <= 1;
  const name = lesson.stray?.name ?? '';
  return [firstTrip ? tutorialLine('guide.summary-first') : null, lesson.tutorial.did.hello ? tutorialLine('guide.summary-friend', { name }) : null, /** @type {number} */ (lesson.gift) > 0 ? tutorialLine('guide.summary-gift', { name }) : null].filter(Boolean);
}

// The summary's own lines for what a walk banked (bankWalk's numbers): the
// one source of their words. Plain text by default, which a walk-on toasts
// (walkOn's onWalkedOn); endWalk's summary card asks for its HTML pieces
// (`html`: the item's name escaped, the light paw, a non-breaking space as
// an entity) and wraps each line in its own tag. Every other character is a
// literal or a number, so nothing else needs escaping. null where a line
// does not apply.
export function bankedLines(/** @type {import('../types/gamewalkparts.js').BankedWalk} */ { isRecord, streak, mochiArrived, broughtHome, winterLines = /** @type {string[]} */ ([]) }, { html = false } = {}) {
  const name = html ? escapeHtml(carryLabel(broughtHome)) : carryLabel(broughtHome);
  const paw = html ? PAW : '🐾';
  const nbsp = html ? '&nbsp;' : '\u00a0';
  return {
    best: isRecord ? 'NEW BEST! 🏆' : null,
    streak: streak.bonus > 0 ? `🔥 day ${streak.count} streak — +${streak.bonus} bonus ${paw}` : null,
    mochi: mochiArrived ? 'Mochi the kitten followed you home! 🐱' : null,
    winter: winterLines.length ? winterLines.map((l) => (html ? escapeHtml(l) : l)).join(html ? '<br>' : ' ') : null, // Light the Lights (game/winterlights.js)
    brought: broughtHome ? `You brought the ${name} home. It's in the den now.${nbsp}🏠` : null,
  };
}

export const HINT_DOT = '<span class="hint-dot"> · </span>';
function hintHtml(/** @type {string[]} */ segs) {
  // TV mode lays the pieces out as a grid of pairs: no dots between them. The dots are elements of their own, so
  // TV mode's CSS hides them wherever it lays out that grid without TV mode's script (the Board console build); as
  // bare text they would each take a grid cell, every hint in the left column and every dot in the right.
  return segs.map((/** @type {string} */ t) => `<span class="hint-seg">${padHtml(t) ?? escapeHtml(t)}</span>`).join(tvState.on ? '' : HINT_DOT);
}
