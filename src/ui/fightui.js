// The fight on screen (Clan Life Part 2): the Fight / Back off pill and the
// bottom-sheet fight panel. Two pure renderers and one small DOM controller.
//
// The pill is a `div.hud-prompt.hud-fight-ask` in the prompt's place, so
// touchui.js's isPromptTarget lets its taps through to its own buttons. The
// sheet (`div.hud-fight`) exists only during a fight; while it shows, #hud
// carries the `fighting` class, which hides the touch action buttons and the
// zoom (style.css) so nothing but the three moves sits in the bottom third.
//
// Keys reach it only through key(k), which main.js calls: E / Q while the pill
// is up, 1 / 2 / 3 while the sheet is up. A desktop cat is pointer-locked and
// cannot click, so each button shows its key (.fight-key, hidden on touch). It listens to no document events of
// its own, so it can never answer a key twice.
//
// No progress lives here: this file imports nothing that stores anything.
import { BUTTONS, CLUES } from '../fight.js';
import { clanName } from '../clanhomes.js';
import { escapeHtml } from '../game/util.js';
import { PAW, pawify } from './pawicon.js';
import { FIGHT_MOVES, teachFor } from '../fightmoves.js';
import { phrase } from '../clanphrases.js';
import { tvState, padHtml } from '../tvseam.js';

export const FIGHT_TEACH = 'Crouch → Dodge · Paw up → Pounce · Backs up → Swipe';
export const FIGHT_READ = 'Read its move!';
export const FIGHT_LINES = Object.freeze({
  won: 'Nice one! 🐾',
  lost: 'It got that one!',
  secondLook: 'Steady… look again 👀',
});
/** @type {Record<string, string>} */
export const MOVE_LABELS = { pounce: 'Pounce', swipe: 'Swipe', dodge: 'Dodge' };

// The key the pill names: the pad's button picture in TV mode with the pad as the input
// (Square fights, Circle backs off), otherwise the keyboard letter.
const keyHint = (/** @type {string} */ token, /** @type {string} */ key) => (tvState.input === 'pad' && padHtml(`⟦${token}⟧`)) || `<span class="fight-key">${key}</span>`;

// `ask` and `off` (the border patrol, 2026-11-04) replace the pill's words;
// without them it is today's pill exactly.
export function renderChallengeHtml({ name, clan, ask = phrase('fight.homeAsk'), off = phrase('fight.homeOff') } = /** @type {any} */ ({})) {
  return `<span class="fight-ask-text">${phrase('fight.challenge', escapeHtml(name), escapeHtml(clanName(clan)), escapeHtml(ask))}</span>`
    + '<span class="fight-ask-buttons">'
    + `<button type="button" class="hud-prompt-btn fight-ask-go" data-fight="go">Fight! ${PAW}${keyHint('interact', 'E')}</button>`
    + `<button type="button" class="hud-prompt-btn fight-ask-off" data-fight="off">${escapeHtml(off)}${keyHint('meow', 'Q')}</button>`
    + '</span>';
}

const count = (/** @type {number} */ n) => (Number.isFinite(n) ? Math.max(0, Math.min(2, Math.floor(n))) : 0);
// One score paw: a main pad and four toes. Won = filled gold with a dark edge;
// empty = a bright gold outline only, so both read on the dark sheet.
const PAW_PARTS = '<ellipse cx="12" cy="16" rx="5.2" ry="4.4"/><ellipse cx="5.2" cy="11" rx="2.1" ry="2.7"/><ellipse cx="9.3" cy="6.6" rx="2.1" ry="2.8"/><ellipse cx="14.7" cy="6.6" rx="2.1" ry="2.8"/><ellipse cx="18.8" cy="11" rx="2.1" ry="2.7"/>';
const PAW_ON = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="#ffc93c" stroke="#5a3800" stroke-width="1.2">${PAW_PARTS}</svg>`;
const PAW_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#ffd45a" stroke-width="1.8">${PAW_PARTS}</svg>`;
const pips = (/** @type {number} */ n) => {
  const on = count(n);
  return [0, 1].map((i) => (i < on ? `<span class="pip on">${PAW_ON}</span>` : `<span class="pip">${PAW_OFF}</span>`)).join('');
};
const side = (/** @type {string} */ who, /** @type {number} */ n) => `<span class="fight-side" role="img" aria-label="${who}: ${count(n)} of 2">${who} ${pips(n)}</span>`;
export const fightScore = (/** @type {number} */ wins, /** @type {number} */ losses) => side('You', wins) + side('It', losses); // the ?flow=1 strip's score

// The clue icon a special answers, shown on its own button so the hint is
// always there (Rolling Tumble answers anything).
function iconOf(/** @type {string} */ id) {
  const m = FIGHT_MOVES.find((x) => x.id === id);
  if (!m) return '';
  return m.answers === 'any' ? '✨' : (CLUES[/** @type {keyof typeof CLUES} */ (m.answers)]?.icon ?? '');
}

// The specials worth drawing: at most four (keys 4-7), plain-letter ids that
// are not one of the three basic buttons, each once.
const MAX_SPECIALS = 4;
function cleanSpecials(/** @type {unknown} */ list) {
  if (!Array.isArray(list)) return [];
  const out = /** @type {import('../types/ui-hud.js').FightSpecial[]} */ ([]);
  for (const s of list) {
    if (out.length >= MAX_SPECIALS) break;
    if (!s || typeof s.id !== 'string' || !/^[A-Za-z]{2,24}$/.test(s.id)) continue;
    if (BUTTONS.includes(s.id) || out.some((o) => o.id === s.id)) continue;
    out.push({ id: s.id, name: typeof s.name === 'string' ? s.name : s.id, used: s.used === true });
  }
  return out;
}

// The short name a short screen shows (FIGHT_MOVES' `short`); an unknown id
// keeps its full name.
function shortOf(/** @type {import('../types/ui-hud.js').FightSpecial} */ m) {
  const known = FIGHT_MOVES.find((x) => x.id === m.id);
  return known ? known.short : m.name;
}

export function renderFightHtml({ phase, clue, wins, losses, line, specials = [] } = /** @type {any} */ ({})) {
  const sp = cleanSpecials(specials);
  const showClue = phase === 'clue' && clue && typeof clue.icon === 'string';
  const head = typeof line === 'string' && line ? line : showClue ? '' : FIGHT_READ;
  const idle = phase === 'clue' ? '' : ' idle';
  return '<div class="fight-top">'
    + `<div class="fight-pips">${side('You', wins)}${side('It', losses)}</div>`
    + (head ? `<div class="fight-line">${pawify(escapeHtml(head))}</div>` : '')
    + (showClue
      ? `<div class="fight-clue"><span class="fight-clue-icon">${escapeHtml(clue.icon)}</span><span class="fight-clue-text">${escapeHtml(clue.text)}</span></div>`
      : '')
    + '</div>'
    + (sp.length
      ? '<div class="fight-specials">'
        + sp.map((m, i) => `<button type="button" class="fight-special${m.used ? ' used' : ''}" data-move="${m.id}"${m.used ? ' disabled' : ''}>${iconOf(m.id) ? `<span class="fight-special-icon">${iconOf(m.id)}</span> ` : ''}<span class="fight-special-name">${escapeHtml(m.name)}</span><span class="fight-special-short">${escapeHtml(shortOf(m))}</span><span class="fight-key">${BUTTONS.length + 1 + i}</span></button>`).join('')
        + '</div>'
      : '')
    + `<div class="fight-moves${idle}">`
    + BUTTONS.map((b, i) => `<button type="button" class="fight-move" data-move="${b}">${MOVE_LABELS[b]}<span class="fight-key">${i + 1}</span></button>`).join('')
    + '</div>'
    + `<div class="fight-teach">${escapeHtml(FIGHT_TEACH + (sp.length ? teachFor(sp.map((m) => m.id)) : ''))}</div>`;
}

export { answerChallenge } from './fightanswer.js'; // a leaf: start-up needs it, the fight's UI does not come with it

/** @param {HTMLElement | null} root */
export function createFightUi(root, { onFight = () => {}, onBackOff = () => {}, onMove = () => {} } = /** @type {any} */ ({})) {
  let ask = /** @type {HTMLElement | null} */ (null);
  let sheet = /** @type {HTMLElement | null} */ (null);
  let lastSheetHtml = /** @type {string | null} */ (null);
  let showing = /** @type {string | null} */ (null);
  let shownSpecials = /** @type {import('../types/ui-hud.js').FightSpecial[]} */ ([]);   // [{ id, used }] on the sheet now: the only specials a tap or key can play

  const onClick = (/** @type {Event} */ e) => {
    const el = /** @type {HTMLElement | null | undefined} */ (e?.target)?.closest?.('[data-fight], [data-move]');
    if (!el) return;
    const go = el.getAttribute('data-fight');
    const move = el.getAttribute('data-move');
    if (go === 'go' && showing === 'challenge') onFight();
    else if (go === 'off' && showing === 'challenge') onBackOff();
    else if (move && showing === 'fight') {
      if (BUTTONS.includes(move)) onMove(move);
      else if (shownSpecials.some((m) => m.id === move && !m.used)) onMove(move);
    }
  };

  // The body gets `fight-asking` / `fighting` too: the chat wheel is fixed in
  // <body> above #hud's layer, and it must not cover the pill or a move button
  // (style.css). #hud never gets `fighting` for the pill: the kid still needs
  // the action buttons and the zoom while deciding.
  const body = () => globalThis.document?.body ?? null;
  function dropAsk() {
    if (ask) ask.remove();
    ask = null;
    /** @type {HTMLElement} */ (root).classList.remove('fight-asking');
    body()?.classList?.remove('fight-asking');
  }
  function dropSheet() {
    if (sheet) sheet.remove();
    sheet = null;
    lastSheetHtml = null;
    shownSpecials = [];
    /** @type {HTMLElement} */ (root).style?.removeProperty?.('--fight-sheet-h');
    /** @type {HTMLElement} */ (root).classList.remove('fighting');
    body()?.classList?.remove('fighting');
  }

  return {
    get showing() { return showing; },
    showChallenge(/** @type {import('../types/ui-hud.js').FightAsk} */ model) {
      dropSheet();
      if (!ask) {
        ask = document.createElement('div');
        ask.className = 'hud-prompt hud-fight-ask';
        ask.addEventListener('click', onClick);
        /** @type {HTMLElement} */ (root).appendChild(ask);
      }
      ask.innerHTML = renderChallengeHtml(model);
      /** @type {HTMLElement} */ (root).classList.add('fight-asking');
      body()?.classList?.add('fight-asking');
      showing = 'challenge';
    },
    showFight(/** @type {import('../types/ui-hud.js').FightSheetModel} */ model) {
      dropAsk();
      if (!sheet) {
        sheet = document.createElement('div');
        sheet.className = 'hud-fight';
        // The pad's menu navigator owns the sheet while it is up (gamepad.js): its buttons are pressable and A answers.
        sheet.setAttribute?.('data-pad-layer', '');
        sheet.addEventListener('click', onClick);
        /** @type {HTMLElement} */ (root).appendChild(sheet);
      }
      // Redrawn only when it changes: a button replaced between a finger
      // going down and coming up would lose the tap.
      const html = renderFightHtml(model);
      shownSpecials = cleanSpecials(model?.specials);
      if (html !== lastSheetHtml) {
        sheet.innerHTML = html;
        sheet.classList.toggle('has-specials', shownSpecials.length > 0);
        sheet.querySelector?.('.fight-move')?.setAttribute?.('data-pad-default', '');
        lastSheetHtml = html;
      }
      // The fight toasts sit just above the sheet, whatever height it has:
      // measured on every show.
      const h = sheet.offsetHeight;
      if (h > 0) /** @type {HTMLElement} */ (root).style?.setProperty?.('--fight-sheet-h', `${Math.round(h)}px`);
      /** @type {HTMLElement} */ (root).classList.add('fighting');
      body()?.classList?.add('fighting');
      showing = 'fight';
    },
    hide() {
      dropAsk();
      dropSheet();
      showing = null;
    },
    // A key while the pill or the sheet shows. True when it was the pill's or
    // the sheet's to answer.
    key(/** @type {unknown} */ k) {
      const key = typeof k === 'string' ? k.toLowerCase() : '';
      if (showing === 'challenge') {
        if (key === 'e') { onFight(); return true; }
        if (key === 'q') { onBackOff(); return true; }
        return false;
      }
      if (showing === 'fight') {
        const i = ['1', '2', '3'].indexOf(key);
        if (i >= 0) onMove(BUTTONS[i]);
        else {
          const s = shownSpecials['4567'.indexOf(key)];
          if (key.length === 1 && s && !s.used) onMove(s.id);
        }
        return true;
      }
      return false;
    },
  };
}
