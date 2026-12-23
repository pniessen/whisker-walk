// A real walk in a real place (walkharness.js) with couch play's chunk and two fake pads: cat two joins, and each frame runs in the order
// src/boot/walkframe.js runs it. For what cat two DOES (src/coop/acts.js); how it moves is couchrig.js / couchplace.js.
import * as THREE from 'three';
import { walkHarness } from './walkharness.js';
import { fakeDoc, pad, PAD_BUTTONS, SECOND_ID } from './couchrig.js';
import { coop } from '../../src/coopseam.js';
import { start } from '../../src/coop/index.js';
import { createPlayer } from '../../src/player.js';
import { createInteractions } from '../../src/game/interactions.js';
import { createDiscoveryLog } from '../../src/discoveries.js';
import { CATALOG } from '../../src/progression.js';
import '../../src/coop/acts.js'; // (warm: index.js fetches it by itself)
import { settled } from '../../src/coop/lazyload.js';
import './couchwarm.js';

export const DT = 1 / 20;
/** The same dice on every run: Math.random replaced by a seeded one until the returned function is called. */
export function sameDice(seed = 7) {
  const was = Math.random; let n = seed;
  Math.random = () => { n = (n + 0x6d2b79f5) | 0; let x = Math.imul(n ^ (n >>> 15), 1 | n); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  return () => { Math.random = was; };
}
const quiet = () => new Proxy({}, { get: () => () => {} });

export async function couchWalk(areaId, { save = () => {}, two = true, split = true } = {}) {
  const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 500);
  const player = createPlayer(camera, { addEventListener() {} });
  const h = walkHarness({ player, save: (p) => { p.setTutorialFirst('done'); p.setArea(areaId); save(p); } });
  h.w.startWalk({ areaOverride: areaId });
  const session = h.getSession();
  const log = createDiscoveryLog(h.progression);
  log.startWalk();
  const prompts = [], toasts = [], pads = [], asked = [];
  const hud = { setPrompt: (t) => { if (prompts.at(-1) !== t) prompts.push(t); }, toast: (t) => toasts.push(t), setObjective() {}, setBadges() {}, setCamera() {}, setPoints() {} };
  const api = createInteractions({
    MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {},
    player, progression: h.progression, log, hud, audio: quiet(), catVoice() {}, petNameFor: () => 'x',
    askGate: (s, data) => asked.push({ kind: 'gate', data }), askGateBuy: (s, data) => asked.push({ kind: 'gate-buy', data }), askCrossing: (s, data) => asked.push({ kind: 'border', data }),
  });
  player.enable(); player.setTouchEngaged(true);
  const handle = start({
    storage: { getItem: () => '{}' }, nav: { getGamepads: () => pads }, getSession: h.getSession, player, camera, doc: fakeDoc(), profile: () => 'tv', getState: () => h.progression.state,
    catalog: CATALOG, progression: h.progression, log, audio: {}, toast: (t) => toasts.push(t), act() {}, voice() {}, resume() {}, canResume: () => true, split: () => split,
  });
  if (split) coop.splitRes = { mode: 'split', active: true, t: 1, dividerX: 0.5 }; // each cat its own half (splitrule.js), as when they stand far apart
  let t = 0, speed = [0, 0];
  const held = [[], []];
  let axes = [0, 0, 0, 0];
  const pace = (p, i) => { const d = Object.getOwnPropertyDescriptor(p, 'speed'); Object.defineProperty(p, 'speed', { ...d, get: () => speed[i] }); };
  pace(player, 0);
  const frame = (seconds = DT) => {
    for (let s = 0; s < seconds - 1e-9; s += DT) {
      t += DT;
      pads.length = 0; pads.push(pad(0, held[0]), pad(1, held[1], axes));
      coop.poll(DT);
      const a = session.areaData;
      const move = { cat: session.cat, player, session };
      session.traversal?.update(DT, t, move);
      player.update(DT, a.colliders, a.bounds, a.waters);
      player.speedFactor = 1; // (game/avatar.js writes it after player.update)
      coop.frame?.(DT);
      session.critters.update(DT, t, session.cat.position, session.cat.position, session.cat);
      session.strayCats.update(DT, t, session.cat.position, { stalking: false, catSpeed: 0, toy: session.toy });
      session.areaLife.update(DT, t, session.cat.position, camera, session);
      session.job?.update(DT, t, session.cat.position, camera, session); session.errands?.update(DT, t);
      session.story?.update(DT, t, session.cat.position);
      session.race?.update(DT, session.cat.position, camera);
      session.job?.afterCamera?.(DT); session.story?.afterCamera?.(DT);
      session.carry.items.update(DT);
      session.remotes.update(DT, performance.now() / 1000, a.waters, null);
      api.updateInteractions(session);
      coop.late?.(DT);
    }
  };
  const mover = () => handle.mover;
  const cats = [
    { at: () => session.cat, prompt: () => (session.prompt ? prompts.at(-1) : null) },
    { at: () => mover().body, prompt: () => acts()?.offer?.line ?? null },
  ];
  const acts = () => handle.acts;
  /** Puts cat i at (x, z), `up` metres over the ground, walking at `v` for `seconds`. */
  const go = (i, p, seconds = DT, v = 0) => {
    speed[i] = v;
    const o = cats[i].at();
    o.position.set(p.x, session.ground.y(p.x, p.z), p.z);
    frame(seconds);
    speed[i] = 0;
  };
  /** The action button of cat i, on whatever its half offers. */
  const press = (i) => {
    if (i === 0) { api.updateInteractions(session); if (session.prompt) api.handleInteract(session); frame(); return; }
    held[1] = [PAD_BUTTONS.X]; frame(); held[1] = []; frame();
  };
  /** The jump button of cat i. */
  const hop = (i) => { if (i === 0) { api.doPounceOrClimb(); return frame(); } held[1] = [PAD_BUTTONS.A]; frame(); held[1] = []; return frame(); };
  const up = (i) => (i ? mover().player : player).perchY;
  const setSplit = (v) => { split = v; };
  /** Cat i's stick pushed toward the world direction (wx, wz) and held so, as a thumb would; push(i) lets go. */
  const push = (i, wx = 0, wz = 0) => {
    const y = (i ? mover().player : player).viewYaw(), d = Math.hypot(wx, wz), k = d || 1, cs = Math.cos(y), sn = Math.sin(y);
    const x = (wx / k) * cs - (wz / k) * sn, z = (wx / k) * sn + (wz / k) * cs;
    if (i) axes = d ? [x, z, 0, 0] : [0, 0, 0, 0]; else player.setTouchMove(d ? { x, z, mag: 1 } : null);
  };
  /** Walks cat i by its stick to (x, z), at most `seconds`: true when it is within `r`. */
  const walkTo = (i, x, z, { r = 0.35, seconds = 12 } = {}) => {
    const far = () => Math.hypot(x - cats[i].at().position.x, z - cats[i].at().position.z);
    for (let s = 0; s < seconds && far() > r; s += DT) { const p = cats[i].at().position; push(i, x - p.x, z - p.z); frame(); }
    push(i); frame();
    return far() <= r + 0.3;
  };
  const moves = (i) => (i ? acts().slots.traversal : session.traversal);
  const c = { push, walkTo, moves, camera, hop, up, setSplit, h, session, player, log, progression: h.progression, handle, frame, go, press, cats, held, prompts, toasts, asked, api, speed, hud, acts, mover, SECOND_ID,
    end() { h.w.endWalk(); frame.done = true; handle.stop(); } };
  await Promise.resolve();
  if (session.story?.host) session.story.host.walk.log = log;
  frame(); frame();
  if (two) {
    held[0] = [PAD_BUTTONS.X]; frame(0.1); held[0] = []; frame(0.1);
    held[1] = [PAD_BUTTONS.A]; frame(0.1); held[1] = []; frame(0.1);
    await handle.ready; await settled();
    frame(0.2);
    pace(mover().player, 1);
  }
  return c;
}
