// The play-fight dance, the fight every walk gets (docs/research/2026-12-07-fluid-fights.md, direction A). Settings
// "Fights: Buttons" (or ?flow=0) gives the panel instead; ?flow=1 gives the dance whatever the setting. A stand-in for the fight panel: the same `ui` object clanfight.js draws through (showChallenge,
// showFight, hide, key), so the rules (fight.js), the pill, the wire events and the save are the panel's own.
//
// What differs while a fight is on:
//   - no sheet: a small score strip at the top, and a badge over the other cat with the clue and what to press (the
//     walking key bar is hidden until the fight ends). Its body shows the clue too (flowTell, read by clanfightstage.js);
//   - the walk's own controls answer: touch paw / meow / photo buttons are Pounce / Swipe / Dodge, a pad's
//     A / X / B, the keys Space / E / Q (1 2 3 still work), and a sideways push of the stick or keys is a Dodge;
//   - an answer counts only once the tell has fully shown (TELL_SHOWN), and speed never matters after that;
//   - results are short (fightactions.js flowActionTime, FLOW_BEAT), and each reply runs on into the next square-off;
//   - a cat past kit gets a combo (fight.js `combo`): a second tell after the first round won;
//   - Senses stars lengthen the window, as on the panel (fight.js `look`);
//   - two kids are a tag-team (flowteam.js): couch cat two's pad (src/coop/fightmate.js, 'mate:' keys), and on a
//     Board a second row of buttons facing the far side of the glass ("Two players").
// Under "Show buttons" (the Easy assist) the right button pulses once the tell has shown.
// "Show buttons" (H, L1) brings the panel back for the rest of the walk: the easy way, today's fight sheet.
//
// While it is the fight's, <body> carries `flow-fighting`: answerChallenge (fightanswer.js) reads it to send the
// touch and pad actions here as key('touch:meow') / key('pad:interact'), and main.js to leave the pad on the walk.
// Like fightui.js it imports nothing that stores anything.
import * as THREE from 'three';
import './flowfight.css';
import './flowfightwords.js';
import { createFightUi, fightScore, MOVE_LABELS, FIGHT_LINES } from './fightui.js';
import { flowActionTime, FLOW_BEAT } from '../fightactions.js';
import { phrase } from '../clanphrases.js';
import { escapeHtml } from '../escapehtml.js';
import { pawify } from './pawicon.js';
import { moveById } from '../fightmoves.js';
import { tvState, padHtml } from '../tvseam.js';
import { coop } from '../coopseam.js';
import { setFightTell } from '../cat/animator.js';
import { BUTTONS, CLUES } from '../fight.js';
import { RANK_KEYS } from '../wordids.js';
import { bendTell } from './flowtell.js';
import { createTeam, moveOf, beats } from './flowteam.js';

export const flowOn = (search = globalThis.location?.search ?? '', buttons = false) => (/[?&]flow=1(?:&|$)/.test(search) || (!buttons && !/[?&]flow=0(?:&|$)/.test(search)));

/** @typedef {{ id: string, name: string, used?: boolean }} Special */
/** @typedef {{ phase: string, round: number, wins: number, losses: number, line?: string | null, clue?: { icon: string, text: string } | null, specials?: Special[], combo?: boolean }} FightModel */
/** @typedef {import('../fightactions.js').Round} Round */
/** @typedef {{ reducedMotion?: boolean, ground?: { flat?: boolean, y: (x: number, z: number) => number } | null }} FrameSession */

export const TELL_SHOWN = 0.5;   // s of the clue before an answer counts: the tell has fully shown
export const SIDESTEP_PUSH = 0.6; // a stick or key push this far sideways is a Dodge...
const SIDESTEP_REST = 0.3;        // ...once it has been this near rest since the last one
const TELL_UP = 1.12;             // m above the ground the icon floats
const BODY_UP = 0.3;              // m: the middle of the other cat, for reduced motion's sparkle ring
const FOE_NEAR = 1.1;             // m from the other cat's own spot: the cat the tell bends (mine is further off)
const onBoard = () => typeof __BOARD__ !== 'undefined' && !!__BOARD__;

// ---- the tell in the other cat's body ---------------------------------------
const TELL_BUILD = 0.5;  // s the shape takes to build (TELL_SHOWN)
const CREEP = 0.45;      // m a crouching cat creeps toward her
const WIGGLE = 0.22;     // rad of its hindquarter wiggle
const REAR = 0.48;       // rad nose-up of a raised paw
const ROCK = 0.12;       // m a backing cat rocks as it gathers itself
const ease = (/** @type {number} */ u) => { const k = u > 0 ? Math.min(1, u) : 0; return k * k * (3 - 2 * k); };

// `frame` is the intruder's clue frame (fightactions.js makeFrame), already in
// its clue pose and, for a charge, backed up. `t` is seconds of the clue.
// Reduced motion: a held pose, with the charge already backed up.
export function flowTell(/** @type {{ along: number, roll: number, pitch: number }} */ frame, /** @type {string | null} */ move, /** @type {number} */ t, /** @type {boolean} */ reducedMotion, /** @type {number} */ backUp) {
  if (reducedMotion) {
    if (move === 'charge') frame.along = -backUp;
    return frame;
  }
  const k = ease(t / TELL_BUILD);
  const s = Math.max(0, Number.isFinite(t) ? t : 0);
  if (move === 'pounce') {
    frame.along = CREEP * ease(s / 2);
    frame.roll = WIGGLE * k * Math.sin(14 * s);
  } else if (move === 'swipe') {
    frame.pitch = k * (REAR + 0.1 * Math.sin(7 * s));
  } else if (move === 'charge') {
    frame.along += ROCK * k * Math.sin(9 * s);
  }
  return frame;
}

/** Apprentice, warrior and every later role: the combo. A kit, or no rank, has the one reply. @param {unknown} rank */
export const hasCombo = (rank) => typeof rank === 'string' && rank !== '' && rank !== RANK_KEYS.kit;
// The reply carries into the next square-off: its action runs on through the beat instead of ending before it. Not
// when the fight is decided or a combo's clue follows at once, and not with reduced motion (the still pose).
function carry(/** @type {{ ev?: unknown, len?: number, carry?: boolean }} */ act, /** @type {{ wins: number, losses: number, comboNext: boolean }} */ fight, /** @type {boolean} */ reducedMotion) {
  if (reducedMotion || !act.ev || fight.comboNext || fight.wins >= 2 || fight.losses >= 2) return;
  act.carry = true;
  act.len = /** @type {number} */ (act.len) + FLOW_BEAT;
}
const TIMING_FLOW = (/** @type {boolean} */ reducedMotion, /** @type {unknown} */ rank) => ({ actionTime: (/** @type {object} */ e) => flowActionTime(/** @type {Round} */ (e), reducedMotion), beatTime: FLOW_BEAT, combo: hasCombo(rank) });
export const FLOW = Object.freeze({ timing: TIMING_FLOW, actionTime: flowActionTime, beatTime: FLOW_BEAT, tell: flowTell, carry });

// ---- the controls -------------------------------------------------------------
const PRESS = Object.freeze({
  touch: Object.freeze({ pounce: 'pounce', meow: 'swipe', camera: 'dodge' }),
  pad: Object.freeze({ pounce: 'pounce', interact: 'swipe', meow: 'dodge' }),
  key: Object.freeze({ ' ': 'pounce', e: 'swipe', q: 'dodge', 1: 'pounce', 2: 'swipe', 3: 'dodge' }),
  // the tag-team partner: cat two's pad, or the far side of a Board
  mate: Object.freeze({ pounce: 'pounce', swipe: 'swipe', dodge: 'dodge', sidestep: 'dodge' }),
});
// The walk's touch buttons while a fight is on: [data-action, move, picture].
const TOUCH_BUTTONS = Object.freeze([['pounce', 'pounce', '⬆️'], ['meow', 'swipe', '💥'], ['camera', 'dodge', '💨']]);

// What to press to answer `move`, in the words of whoever is playing: the badge over the other cat says it. `line` is
// the same words with the pad's button as a token, which a TV draws as its picture (padHtml).
const KEY_NAMES = Object.freeze({ pounce: 'Space', swipe: 'E', dodge: 'Q' });
const PAD_NAMES = Object.freeze({ pounce: ['⟦jump⟧', 'A / ✕'], swipe: ['⟦interact⟧', 'X / □'], dodge: ['⟦meow⟧', 'B / ○'] });
function pressFor(/** @type {string} */ move, /** @type {boolean} */ board) {
  const button = /** @type {keyof typeof KEY_NAMES} */ (BUTTONS.find((b) => beats(b, move))); // fight.js COUNTER
  if (tvState.input === 'pad') {
    const [token, name] = PAD_NAMES[button];
    return { text: `${name} · ${button}!`, line: `${token} · ${button}!` };
  }
  const touch = board || globalThis.document?.body?.classList?.contains?.('touch-mode');
  const picture = TOUCH_BUTTONS.find((t) => t[1] === button)?.[2] ?? '';
  const text = touch ? `${phrase('flow.tap')} ${picture} ${button}!` : `${KEY_NAMES[button]} · ${button}!`;
  return { text, line: text };
}

// Does this special answer the tell showing?
function fits(/** @type {string} */ id, /** @type {string | null} */ move) {
  const answers = moveById(id)?.answers;
  return !!move && (answers === 'any' || answers === move);
}

// The strip's HTML. `picked` is the special a pad has picked (or null). No key list and no tips: the walking key bar
// is hidden for the fight (flowfight.css), and the badge over the other cat says the one thing to press now.
export function renderFlowHtml(/** @type {FightModel} */ { phase, clue, wins, losses, line, specials = [] }, picked = /** @type {string | null} */ (null), team = /** @type {{ on?: boolean, offer?: boolean }} */ ({})) {
  const showing = phase === 'clue' ? clue : null;
  const head = typeof line === 'string' && line ? line : showing?.text ?? phrase('flow.watch');
  const move = moveOf(showing);
  const pad = tvState.input === 'pad';
  return '<div class="flow-score">' + fightScore(wins, losses) + '</div>'
    + `<div class="flow-line">${pawify(escapeHtml(head))}</div>`
    + '<div class="flow-extra">'
    + specials.map((/** @type {Special} */ m, /** @type {number} */ i) => `<button type="button" class="flow-special${m.id === picked ? ' picked' : ''}${!m.used && fits(m.id, move) ? ' fits' : ''}" data-move="${escapeHtml(m.id)}"${m.used ? ' disabled' : ''}>${escapeHtml(m.name)}<span class="fight-key">${escapeHtml(String(BUTTONS.length + 1 + i))}</span></button>`).join('')
    + (team.offer ? `<button type="button" class="flow-panel" data-flow-team>${escapeHtml(phrase('flow.two'))}</button>` : '')
    + `<button type="button" class="flow-panel" data-flow-panel>${escapeHtml(phrase('flow.panel'))}<span class="fight-key">${pad ? 'L1' : 'H'}</span></button>`
    + '</div>'
    + (team.on ? `<div class="flow-hint">${escapeHtml(phrase('flow.team'))}</div>` : '')
    + (pad && specials.length ? `<div class="flow-hint">${escapeHtml(phrase('flow.padSpecial'))}</div>` : '');
}

// The Board's second row, turned to face the kid across the glass.
export function renderMateHtml(/** @type {boolean} */ hadGo) {
  return BUTTONS.map((b) => `<button type="button" class="flow-key" data-mate="${escapeHtml(b)}"${hadGo ? ' disabled' : ''}>${escapeHtml(MOVE_LABELS[/** @type {keyof typeof MOVE_LABELS} */ (b)])}</button>`).join('');
}

// The strip (the words of the moves, a click plays one) and the badge over the other cat, added to the HUD.
function makeStrip(/** @type {HTMLElement} */ root, /** @type {(e: Event) => void} */ onClick) {
  const strip = document.createElement('div');
  strip.className = 'hud-flow';
  strip.addEventListener('click', onClick);
  root.appendChild(strip);
  const tell = document.createElement('div');
  tell.className = 'flow-tell';
  tell.setAttribute('role', 'img');
  root.appendChild(tell);
  return { strip, tell };
}

/**
 * @param {HTMLElement} root the #hud element
 * @param {{ onFight?: () => void, onBackOff?: () => void, onMove?: (m: string) => void,
 *   player?: { engaged?: boolean, stickInput?: (out: { x: number, z: number }) => { x: number, z: number } } | null, camera?: THREE.Camera | null,
 *   board?: boolean }} opts
 */
export function createFlowFightUi(root, opts = {}) {
  const { onMove = () => {}, player = null, camera = null, board = onBoard() } = opts;
  const panel = createFightUi(root, opts);
  let easy = false;       // "Show buttons": the panel, for the rest of the walk
  let model = /** @type {FightModel | null} */ (null); // the latest showFight model, while a fight is on
  let strip = /** @type {HTMLElement | null} */ (null);
  let tell = /** @type {HTMLElement | null} */ (null);
  let lastHtml = '';
  let lastTell = '';
  let age = 0;            // s the clue now shown has been up
  let ageRound = -1;
  let rested = false;     // the stick has been at rest since the last sidestep
  let picked = /** @type {string | null} */ (null);
  const relabelled = /** @type {{ el: HTMLElement, label: string | null }[]} */ ([]);
  const stick = { x: 0, z: 0 };
  const at = new THREE.Vector3();
  // The part of the screen the fight is drawn in: all of it, or the fighting cat's half of a split screen.
  let cam = /** @type {THREE.Camera | null} */ (null);
  let leftEdge = 0;       // % of the screen
  let wide = 1;           // of the screen
  let stretch = 1;        // the camera's aspect over the part's: the split draw gives each half its own
  const team = createTeam();
  let boardPair = false;  // "Two players" on a Board, for the rest of the walk
  let mates = /** @type {HTMLElement | null} */ (null);
  let ring = /** @type {HTMLElement | null} */ (null);
  let mateHtml = '';
  let looked = false;     // a second look has already given both another go
  let foe = /** @type {{ x: number, z: number } | null} */ (null);
  let mine = /** @type {unknown} */ (null); // my cat's drawn group
  let still = false;      // reduced motion
  let sess = /** @type {FrameSession | null} */ (null); // the last frame's, for place()

  const paired = () => boardPair || !!coop.mate; // a second player who can answer now

  // The stretch and tail lash (flowtell.js), on the cat standing at the other cat's spot in its clue pose.
  setFightTell((cat, state) => {
    if (!model || easy || model.phase !== 'clue' || cat === mine || !foe) return;
    const move = moveOf(model.clue);
    if (!move || state !== CLUES[/** @type {keyof typeof CLUES} */ (move)].pose) return;
    if (Math.hypot(cat.position.x - foe.x, cat.position.z - foe.z) > FOE_NEAR) return;
    bendTell(cat, move, age, still);
  });

  const body = () => globalThis.document?.body ?? null;
  const unused = () => (model?.specials ?? []).filter((/** @type {Special} */ m) => !m.used);

  function play(/** @type {string} */ move, who = 'one') {
    if (!model || easy || model.phase !== 'clue' || age < TELL_SHOWN) return;
    if (!paired()) { onMove(move); return; }
    const verdict = team.judge(who, move, moveOf(model.clue));
    if (verdict === 'play') onMove(move);
    else if (verdict === 'hold') draw();
  }

  const label = (/** @type {string} */ move) => MOVE_LABELS[/** @type {keyof typeof MOVE_LABELS} */ (move)];

  function relabel() {
    if (relabelled.length) return;
    for (const [action, move, picture] of TOUCH_BUTTONS) {
      const el = /** @type {HTMLElement | null} */ (root.querySelector?.(`.tui-btn[data-action="${action}"]`) ?? null);
      if (!el) continue;
      relabelled.push({ el, label: el.getAttribute('aria-label') });
      el.setAttribute('data-flow', `${picture}\n${label(move)}`);
      el.setAttribute('aria-label', label(move));
    }
  }

  function drop() {
    strip?.remove();
    tell?.remove();
    mates?.remove();
    ring?.remove();
    mates = null;
    ring = null;
    mateHtml = '';
    strip = null;
    tell = null;
    lastHtml = '';
    lastTell = '';
    for (const { el, label } of relabelled) {
      el.removeAttribute('data-flow');
      if (label !== null) el.setAttribute('aria-label', label);
    }
    relabelled.length = 0;
    root.classList.remove('flow-fighting');
    root.classList.remove('flow-pair');
    body()?.classList?.remove('flow-fighting');
  }

  function showPanel() {
    if (!model) return;
    easy = true;
    drop();
    panel.showFight(model);
  }

  function onClick(/** @type {Event} */ e) {
    const target = /** @type {Element | null} */ (e?.target);
    const el = target?.closest?.('[data-flow-panel], [data-move]');
    if (!el) { if (target?.closest?.('[data-flow-team]')) { boardPair = true; draw(); } return; }
    const move = el.getAttribute('data-move');
    if (move === null) showPanel();
    else if (unused().some((/** @type {Special} */ m) => m.id === move)) play(move);
  }

  // The far side's buttons. A second finger on the glass makes no click, so a touch answers at once.
  function onMate(/** @type {Event} */ e) {
    const el = /** @type {Element | null} */ (e?.target)?.closest?.('[data-mate]');
    if (!el) return;
    e.preventDefault?.();
    play(/** @type {string} */ (el.getAttribute('data-mate')), 'mate');
  }

  function drawMates() {
    if (!boardPair) return;
    if (!mates) {
      mates = document.createElement('div');
      mates.className = 'flow-mates';
      mates.addEventListener('touchstart', onMate);
      mates.addEventListener('click', onMate);
      root.appendChild(mates);
    }
    const html = renderMateHtml(team.has('mate'));
    if (html !== mateHtml) { mates.innerHTML = html; mateHtml = html; }
  }

  function draw() {
    if (!strip) ({ strip, tell } = makeStrip(root, onClick));
    const shown = /** @type {FightModel} */ (model);
    const tried = (team.has('one') || team.has('mate')) && shown.phase === 'clue';
    const html = renderFlowHtml(tried ? { ...shown, line: phrase('flow.tried') } : shown, picked, { on: paired(), offer: board && !paired() });
    if (html !== lastHtml) { strip.innerHTML = html; lastHtml = html; }
    drawMates();
    root.classList.toggle?.('flow-pair', boardPair);
    relabel();
    root.classList.add('flow-fighting');
    body()?.classList?.add('flow-fighting');
  }

  // A pad's special: Y picks the next unused one, R1 plays it.
  function pickNext() {
    const left = unused();
    if (!left.length) return;
    picked = left[(left.findIndex((/** @type {Special} */ m) => m.id === picked) + 1) % left.length].id;
    draw();
  }

  function press(/** @type {string} */ k) {
    const cut = k.indexOf(':');
    const source = cut > 0 ? k.slice(0, cut) : 'key';
    const name = cut > 0 ? k.slice(cut + 1) : k.toLowerCase();
    if (source === 'pad' && name === 'camera') return pickNext();
    if (source === 'pad' && name === 'zoomIn') {
      if (unused().some((/** @type {Special} */ m) => m.id === picked)) play(/** @type {string} */ (picked));
      return;
    }
    if ((source === 'pad' && name === 'zoomOut') || (source === 'key' && name === 'h')) return showPanel();
    const table = /** @type {Record<string, Record<string, string>>} */ (PRESS)[source];
    if (table && Object.hasOwn(table, name)) { play(table[name], source === 'mate' ? 'mate' : 'one'); return; }
    if (source === 'pad' && name === 'sidestep') return play('dodge');
    if (source === 'key' && name.length === 1) {
      const s = (model?.specials ?? [])['4567'.indexOf(name)];
      if (s && !s.used) play(s.id);
    }
  }

  // Which camera draws the fight, and where on the screen (couch split: src/coop/splitview.js, side by side).
  function view() {
    const half = coop.fightHalf?.() ?? -1;
    const divider = coop.splitRes?.dividerX ?? 1;
    const split = half >= 0 && divider < 1;
    cam = split && half === 1 ? coop.second?.() ?? null : camera;
    leftEdge = split && half === 1 ? divider * 100 : 0;
    wide = !split ? 1 : half === 1 ? 1 - divider : divider;
    stretch = split && cam ? /** @type {THREE.PerspectiveCamera} */ (cam).aspect / (/** @type {THREE.PerspectiveCamera} */ (camera).aspect * wide) : 1;
    cam?.updateMatrixWorld?.(); // lookAt leaves the inverse a move behind
  }
  // `x` (% of the fight's part) as % of the screen, kept `edge` inside the part.
  const across = (/** @type {number} */ x, /** @type {number} */ edge) => leftEdge + wide * Math.max(edge, Math.min(100 - edge, x));

  // The icon over the other cat, kept on screen whatever the camera does.
  function placeTell(/** @type {FrameSession} */ s, /** @type {{ x: number, z: number } | null} */ foeAt) {
    if (!tell || !model) return;
    const clue = model.phase === 'clue' ? model.clue : null;
    const move = moveOf(clue);
    const say = move ? pressFor(move, board) : null;
    const key = clue ? `${model.round}|${clue.icon}|${model.combo ? 2 : 1}|${say?.line}|${tvState.input}` : '';
    if (key !== lastTell) {
      lastTell = key;
      tell.innerHTML = clue && say ? `<span aria-hidden="true">${escapeHtml(clue.icon)}</span><b class="flow-do">${padHtml(say.line) ?? escapeHtml(say.text)}</b>` : '';
      tell.setAttribute('aria-label', clue ? `${clue.text} ${say?.text ?? ''}`.trim() : '');
      tell.className = `flow-tell${clue ? ' on' : ''}${s.reducedMotion ? ' still' : ''}${clue && model.combo ? ' combo' : ''}`;
    }
    view();
    placeRing(s, clue ? foeAt : null);
    if (!clue || !cam || !foeAt) return;
    const y = s.ground && !s.ground.flat ? s.ground.y(foeAt.x, foeAt.z) : 0;
    at.set(foeAt.x, y + TELL_UP, foeAt.z).project(cam);
    if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) return;
    // Kept clear of the strip's words at the top and of the screen's sides: the badge's words are wider than its icon.
    // In a split half the icon stays in that half (across), with a wider margin: a half is narrow.
    tell.style.left = wide < 1
      ? `${across(50 + at.x * stretch * 50, 12)}%`
      : `clamp(100px, ${(50 + at.x * 50).toFixed(2)}%, 100% - 100px)`;
    tell.style.top = `clamp(var(--tell-min, 180px), ${(50 - at.y * 50).toFixed(2)}%, 76%)`;
  }

  // Reduced motion: the held pose gets a still ring of sparkles round the cat.
  function placeRing(/** @type {FrameSession} */ s, /** @type {{ x: number, z: number } | null} */ foeAt) {
    if (!s.reducedMotion || !foeAt || !cam) { ring?.remove(); ring = null; return; }
    const y = s.ground && !s.ground.flat ? s.ground.y(foeAt.x, foeAt.z) : 0;
    at.set(foeAt.x, y + BODY_UP, foeAt.z).project(cam);
    if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) return;
    if (!ring) {
      ring = document.createElement('div');
      ring.className = 'flow-ring';
      ring.setAttribute('aria-hidden', 'true');
      ring.innerHTML = '<span>✦</span><span>✦</span><span>✦</span><span>✦</span><span>✦</span><span>✦</span><span>✦</span><span>✦</span>';
      root.appendChild(ring);
    }
    const x = 50 + at.x * stretch * 50;
    ring.style.left = `${wide < 1 ? across(x, 16) : x}%`; // never over the divider
    ring.style.top = `${50 - at.y * 50}%`;
  }

  // The Easy assist: once the tell has shown, the panel's right button pulses.
  function hintRight(/** @type {boolean} */ calm) {
    const move = moveOf(model?.clue);
    if (!model || model.phase !== 'clue' || !move || age < TELL_SHOWN) return;
    const right = BUTTONS.find((b) => beats(b, move));
    const el = root.querySelector?.(`.hud-fight .fight-move[data-move="${right}"]`);
    el?.classList.add('flow-pulse');
    if (calm) el?.classList.add('still'); // the game's own Reduced motion: a steady ring
  }

  // A push that starts sideways is a Dodge. Screen left or right, whatever the
  // camera does, from the touch circle, a pad's stick or the A / D / arrow keys.
  function sidestep() {
    if (!player?.stickInput || player.engaged === false) return; // never from the pause card
    player.stickInput(stick);
    if (Math.hypot(stick.x, stick.z) < SIDESTEP_REST) { rested = true; return; }
    if (!rested || Math.abs(stick.x) < SIDESTEP_PUSH || Math.abs(stick.x) <= Math.abs(stick.z)) return;
    rested = false;
    play('dodge');
  }

  return {
    flow: FLOW,
    get showing() { return model && !easy ? 'fight' : panel.showing; },
    get easy() { return easy; },
    showChallenge(/** @type {Parameters<typeof panel.showChallenge>[0]} */ m) {
      model = null;
      drop();
      panel.showChallenge(m);
    },
    showFight(/** @type {FightModel} */ m) {
      if (!model) { picked = null; age = 0; ageRound = -1; rested = false; }
      if (m.phase !== 'clue' || m.round !== model?.round) { team.reset(); looked = false; }
      else if (!looked && m.line === FIGHT_LINES.secondLook) { team.reset(); looked = true; }
      model = m;
      if (easy) { panel.showFight(m); return; }
      if (panel.showing) panel.hide(); // the pill
      draw();
    },
    hide() {
      model = null;
      drop();
      panel.hide();
    },
    // Each frame of the rounds (clanfight.js), after the cats are placed.
    frame(/** @type {number} */ dt, /** @type {FrameSession} */ s, /** @type {{ x: number, z: number } | null} */ foeAt) {
      if (!model) return;
      foe = foeAt;
      mine = /** @type {{ cat?: unknown }} */ (s).cat;
      still = !!s.reducedMotion;
      if (model.phase !== 'clue' || model.round !== ageRound) {
        age = 0;
        ageRound = model.phase === 'clue' ? model.round : -1;
        if (model.phase !== 'clue') rested = false;
      }
      if (model.phase === 'clue') age += dt;
      if (easy) { hintRight(still); return; }
      sess = s;
      sidestep();
    },
    // After the fight camera, each frame (walkframe.js, through clanfight.js).
    place() { if (model && sess && !easy) placeTell(sess, foe); },
    key(/** @type {string} */ k) {
      if (!model || easy) return panel.key(k);
      if (typeof k === 'string') press(k);
      return true;
    },
  };
}

// What the walk builds: the dance, or the panel where the player chose it (`buttons`, the setting) or ?flow=0 asks.
export function createFightUiFor(/** @type {HTMLElement} */ root, /** @type {NonNullable<Parameters<typeof createFlowFightUi>[1]> & { buttons?: boolean }} */ opts) {
  return flowOn(undefined, opts.buttons) ? createFlowFightUi(root, opts) : createFightUi(root, opts);
}
