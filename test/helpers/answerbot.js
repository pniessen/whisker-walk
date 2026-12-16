// A press bot for the every-press-answers rows (test/market.contract.test.js, test/fair.contract.test.js): a real walk on a harness
// (walkharness.js), the walk's own interactions and the story's frames, so a row presses E exactly as a child does and reads what the
// press answered (src/answers/index.js, the ledger). Like the walk tests' bots, but short: only what those rows need.
import * as THREE from 'three';
import { createInteractions } from '../../src/game/interactions.js';
import { createInteractActions } from '../../src/game/interactactions.js';

const DT = 1 / 20;

/**
 * @param {ReturnType<typeof import('./walkharness.js').walkHarness>} h the harness the walk runs on
 * @param {string} area the place
 * @param {object} [player] the walk's player (the one the harness was given); a plain one when none
 */
export function pressBot(h, area, player = { speed: 0, perchY: 0, inputActive: false, stalking: false, zooming: false, inWater: false, swimming: false, canFloat: false, speedFactor: 1 }) {
  h.w.startWalk({ areaOverride: area });
  const session = h.getSession();
  const prompts = /** @type {string[]} */ ([]);
  Object.assign(/** @type {Record<string, unknown>} */ (player), {
    speed: 0, perchY: 0, inputActive: false,
    forward: () => new THREE.Vector3(0, 0, -1), halt() { /** @type {{ speed: number }} */ (player).speed = 0; }, startClimb() {}, setViewYaw() {}, pounce() {},
  });
  const common = {
    player: /** @type {never} */ (player), progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (/** @type {string} */ t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} },
    audio: { trill() {}, pounceWhoosh() {}, landThump() {}, whiskerPing() {}, meow() {}, tick() {}, peep() {}, chime() {}, findChime() {} },
    catVoice() {}, petNameFor: () => 'x',
  };
  const api = createInteractions(/** @type {never} */ ({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, ...common }));
  const acts = createInteractActions(/** @type {never} */ ({ getSession: () => session, ...common }));
  // nobody else's prompt in the bot's way
  session.strayCats.nearest = () => null;
  session.critters.list.length = 0;
  session.gnome = null;
  session.secrets.list.length = 0;
  let t = 0;
  const frames = (/** @type {number} */ seconds = DT) => {
    for (let s = 0; s < seconds - 1e-9; s += DT) {
      t += DT;
      /** @type {{ update?: (...a: unknown[]) => void } | undefined} */ (/** @type {unknown} */ (session.market))?.update?.(DT, t, { cat: session.cat, player, session });
      /** @type {{ update?: (...a: unknown[]) => void } | undefined} */ (/** @type {unknown} */ (session.story))?.update?.(DT, t, session.cat.position);
      /** @type {{ items?: { update?: (dt: number) => void } } | undefined} */ (/** @type {unknown} */ (session.carry))?.items?.update?.(DT);
    }
  };
  const go = (/** @type {{ x: number, z: number }} */ p, /** @type {number} */ y = 0) => { session.perched = null; /** @type {{ perchY: number }} */ (player).perchY = 0; session.cat.position.set(p.x, y, p.z); frames(); };
  /** The prompt line the walk shows for her now, or null. */
  const line = () => { api.updateInteractions(/** @type {never} */ (session)); return session.prompt ? prompts.at(-1) ?? null : null; };
  /** Presses E (the walk's own handler) on the prompt that is showing, and lets the frames run. */
  const press = (/** @type {string} */ expected) => {
    if (line() !== expected) throw new Error(`expected the prompt "${expected}", got "${line()}"`);
    api.handleInteract(/** @type {never} */ (session));
    frames();
  };
  return { h, session, player, frames, go, line, press, acts, end: () => h.w.endWalk() };
}

/** The ledger's count now (0 when no answer has been given yet). */
export function answersSoFar(/** @type {{ count: number } | null} */ ledger) {
  return ledger?.count ?? 0;
}
