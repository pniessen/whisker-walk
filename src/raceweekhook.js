// DEFAULT: OFF (?raceweek=1 turns it on).
// The start-up side of "your best this week" for the daily race: the switch, today's finish line as it always
// was, and the fetch of src/raceweek.js (a lazy chunk), which holds the rest. Switch off: nothing is fetched or stored.
import { note } from './diagnostics.js';

/** @type {boolean | null} */ let forced = null;
/** @type {typeof import('./raceweek.js') | null} */ let mod = null;
/** @type {Promise<void> | null} */ let loading = null;

export function raceWeekOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('raceweek') === '1';
  } catch {
    return false;
  }
}

/** For tests: true or false forces it, null goes back to the address bar. @param {boolean | null} value */
export function setRaceWeek(value) {
  forced = value;
}

export function loadRaceWeek() {
  loading ??= import('./raceweek.js').then((m) => { mod = m; }).catch((err) => { loading = null; note('raceweek', err); });
  return loading;
}

/** The race card (the start pad's prompt). The first frame on the pad fetches the chunk; the week's best joins a moment later. */
export function weekCard(/** @type {string} */ prompt, /** @type {object} */ race, /** @type {string} */ area) {
  if (!raceWeekOn()) return prompt;
  if (!mod) { loadRaceWeek(); return prompt; }
  return mod.cardLine(prompt, race, area);
}

/**
 * The finish: today's line, then (switch on, not an errand's race) this week's.
 * @param {{ toast: (text: string, points?: number) => void }} hud
 * @param {{ areaId: string, race: { timeMs: number, pay?: unknown } }} session
 * @param {{ addPoints: (n: number) => void }} progression
 * @param {boolean} isBest today's best, from progression.recordRace
 */
export function raceResult(hud, session, progression, isBest) {
  const { timeMs, pay } = session.race;
  const secs = (timeMs / 1000).toFixed(1);
  hud.toast(isBest ? `🏁 ${secs}s — today’s best!` : `🏁 ${secs}s`);
  if (pay || !raceWeekOn()) return undefined;
  const area = session.areaId;
  return loadRaceWeek().then(() => mod?.weekResult(hud, progression, area, timeMs));
}
