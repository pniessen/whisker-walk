// Every press answers with a reaction in the world: a sound, a visual, a line near the action.
// (docs/superpowers/specs/2026-12-12-every-press-answers-design.md)
// A lazy module, in the story host's chunk and the errands chunk, not start-up.

import { NOT_YET } from '../placestory/neighborhood/answers.js';

/** @typedef {{ x: number, z: number, y?: number }} At */

const FAMILIES = Object.freeze({
  take: { sound: 'peep' },
  give: { sound: 'chime' },
  accept: { sound: 'trill' },
  success: { sound: 'findChime' },
  look: { sound: 'peep' },
  use: { sound: 'tick' },
  notyet: { tune: 'NOT_YET' },
});

const COLOURS = Object.freeze({
  notyet: 0x88bce6,
});

/** @type {null | { count: number, lastKind: string | null, silent: Set<string> }} */
let ledger = null;

function initLedger() {
  if (!ledger) ledger = { count: 0, lastKind: null, silent: new Set() };
  return ledger;
}

/**
 * answer(kind, at, { who, line, emote, key, calm })
 * Answers a press with a reaction in the world: a sound, a burst or ring, and a line near the action.
 * @param {string} kind 'take' | 'give' | 'accept' | 'success' | 'look' | 'use' | 'notyet'
 * @param {At} at { x, z, y? } the thing pressed
 * @param {{ who?: unknown, line?: string | null, emote?: string | null, key?: string, calm?: boolean, session?: { walk?: unknown, fx?: unknown }, walk?: unknown }} opts
 */
export function answer(kind, at, opts = {}) {
  const session = /** @type {{ walk?: unknown, fx?: unknown }} */ (opts.session ?? {});
  const walk = /** @type {{ ground?: { y?(x: number, z: number): number }, walkTime?: number, audio?: Record<string, Function> } | undefined} */ (session.walk ?? opts.walk);
  if (!walk) return;
  const ley = initLedger();
  ley.count++;
  ley.lastKind = kind;

  const fam = /** @type {typeof FAMILIES[keyof typeof FAMILIES] | undefined} */ (FAMILIES[/** @type {keyof typeof FAMILIES} */ (kind)]);
  if (!fam) return;

  // World: burst or ring, with emote on who
  const y = at.y ?? (walk?.ground?.y?.(at.x, at.z) ?? 0) + 1.1;
  const p = { x: at.x, y, z: at.z };
  const fx = /** @type {{ burst?: Function } | undefined} */ (session.fx);
  if (kind === 'notyet') {
    // Still ring, cool-coloured, 60% gain in calm places
    const count = 4;
    fx?.burst?.(p, COLOURS.notyet, count);
  } else {
    // White and pink burst pair
    fx?.burst?.(p, 0xffffff, 16);
    fx?.burst?.(p, 0xff9fc8, 8);
  }

  // Emote on the character
  if (opts.who && opts.emote) {
    const who = /** @type {{ notice?: unknown } | undefined} */ (opts.who);
    if (who && who.notice !== undefined) {
      who.notice = { at: p, until: (walk?.walkTime ?? 0) + 0.3, kind: opts.emote };
    }
  }

  // Sound
  if (fam && 'tune' in fam) {
    walk?.audio?.playTune?.(fam.tune);
  } else if (fam && 'sound' in fam) {
    walk?.audio?.[fam.sound]?.();
  }

  return ley;
}

export function getLedger() {
  return ledger;
}

export function resetLedger() {
  ledger = null;
}
