// LANTERN NIGHT'S CUES (?cues=1; placestory/areacues.js and cuestory.js). What each open step of the mission (snowvillemission.js nextGoal) wants of her:
//   meet     Tilly: Call rings from her, the goal is her
//   candle   the wanted candle: a Twinkle on it
//   deliver  its lantern
//   warm     the village hearth, where Tilly has gone to wait
//   glow     the village fir, where Tilly waits to begin Lantern Night
// While she follows (the candles) she calls for a few seconds as each step opens; where she waits, she calls all the while. Nothing while the show runs or
// once the story is told. A warm-up answers with a purr, Tilly's heart and a flare at the hearth (snowvillewinglive.js warm(), flag or not). Lazy: imported only with the flag.
import { createAreaStoryCues } from '../placestory/areacues.js';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import * as M from './snowvillemission.js';
import * as S from './snowvillestory.js';
import { snowY } from './snowvilleplan.js';
import { ST } from './snowvillestages.js';

export const CALL_SECS = 8; // how long she calls as a step opens, while she is following
const WAITING = new Set(['meet', 'warm', 'glow']);
// one existing line each, said on the second ask (no new words)
const LINE = Object.freeze({
  meet: () => phrase('snowville.tilly.hello'), candle0: () => phrase('snowville.candle.find'), candle1: () => phrase('snowville.pond.find'), candle2: () => phrase('snowville.hill.find'),
  deliver0: () => phrase('snowville.candle.got'), deliver1: () => phrase('snowville.pond.got'), deliver2: () => phrase('snowville.hill.got'),
  warm: () => phrase('snowville.hearth.stand'), glow: () => phrase('snowville.show.prompt'),
});

/**
 * What the open step wants, before Tilly's call and line are added: { key, cueText, icon, goal, take? }, or null when no step is open. Pure.
 * @param {unknown} record state.snowville
 * @param {number | null} carrying the candle in her mouth
 * @param {{ x: number, z: number }} tilly where Tilly is
 */
export function snowvilleStep(record, carrying, tilly) {
  const g = M.nextGoal(record, carrying);
  const i = g.candle ?? 0;
  if (g.kind === 'tilly') return { key: 'meet', cueText: LINE.meet(), icon: g.icon, goal: { x: tilly.x, z: tilly.z } };
  if (g.kind === 'candle') {
    const c = /** @type {{ x: number, z: number, up?: number } | undefined} */ (S.allCandles()[i]);
    return c ? { key: 'candle' + i, cueText: LINE[/** @type {'candle0'} */ ('candle' + i)](), icon: g.icon, goal: { x: c.x, z: c.z }, take: [{ x: c.x, z: c.z, up: c.up ?? 0 }] } : null;
  }
  if (g.kind === 'deliver') {
    const l = S.allLanterns()[i];
    return l ? { key: 'deliver' + i, cueText: LINE[/** @type {'deliver0'} */ ('deliver' + i)](), icon: g.icon, goal: { x: l.x + 0.5, z: l.z } } : null;
  }
  const spot = g.kind === 'warm' || g.kind === 'glow' ? ST.b?.story?.spots?.[g.kind] : null;
  return spot ? { key: g.kind, cueText: LINE[/** @type {'warm'} */ (g.kind)](), icon: g.icon, goal: { x: spot.x, z: spot.z } } : null;
}

/**
 * @param {{ scene: import('three').Scene, progression?: { state?: { snowville?: unknown } } | null, audio?: unknown, reducedMotion?: boolean }} ctx the area life's own
 * @param {{ tilly: { x: number, z: number }, carrying: number | null, show(icon: string): void }} tilly world/snowvillelife.js's
 * @param {{ showOn(): boolean } | null | undefined} wing world/snowvillewinglive.js's
 */
export function createSnowvilleCues(ctx, tilly, wing) {
  let key = /** @type {string | null} */ (null);
  let age = 0;
  // The answer, the caller and the line are made once and filled each frame. The engine reads them at once; of an old step it keeps only the goal, which stays a new object.
  let icon = '';
  const caller = { x: 0, z: 0 };
  const line = () => {
    tilly.show(icon);
    bus.emit('discovery', { type: 'greenhousenote', key: 'snowville-cue-' + key, label: LINE[/** @type {keyof typeof LINE} */ (key)](), points: 0, repeat: false });
  };
  const held = /** @type {import('../placestory/areacues.js').Cue} */ ({ key: '', cueText: null, goal: null, take: null, caller: null, paused: false, line });
  function cue(/** @type {number} */ dt, /** @type {unknown} */ session) {
    const want = wing?.showOn() ? null : snowvilleStep(ctx.progression?.state?.snowville, tilly.carrying, tilly.tilly);
    const next = want?.key ?? null;
    if (next !== key) {
      key = next;
      age = 0;
    } else age += dt;
    if (!want) return null;
    icon = want.icon;
    caller.x = tilly.tilly.x; caller.z = tilly.tilly.z;
    held.key = want.key; held.cueText = want.cueText; held.goal = want.goal; held.take = want.take; // (the step's own existing words stay up while it is open)
    held.caller = WAITING.has(want.key) || age < CALL_SECS ? caller : null;
    held.paused = !!(/** @type {{ fair?: { riding?: unknown } } | null} */ (session)?.fair?.riding);
    return held;
  }
  return createAreaStoryCues({ place: 'snowville', scene: ctx.scene, ground: { y: snowY }, reducedMotion: !!ctx.reducedMotion, audio: ctx.audio, cue });
}
