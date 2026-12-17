// The Hayloft (Mochi's first First, slice 2; docs/mochi.md): the hay-bale set piece at Appletree Farm. A lazy chunk of its own,
// fetched by mochi/index.js on a Farm walk while the Hayloft waits.
//
//   card     two lines, once: "Something is mewing up in the barn. Mochi has heard it too." (a small card that never blocks)
//   glimpse  three skippable seconds at the hay door: an orange kitten looks out and mews
//   foot     Mochi trots to the foot of the bales and looks back; the goat comes to stand by the stack
//   climb    the goat backs up two steps, lowers its head and bleats (the tell), then butts and the stack shudders. Mochi hops a beat
//            behind the cat; a hop in the air on a shudder ends in the soft hay (hayrules.js). Four landings, the highest 1.2 m
//   payoff   the kittens tumble over each other at the hay door, the barn cat touches noses with the cat, the view opens over the
//            Farm; she carries the corn-husk mouse for the rest of the walk. No tumble: a gold rim on the Up bead
//   want     a barn mouse, the orange kitten creeping up on it slowly and well, Mochi barging in: her first Hush "can't"
//
// The cat is never moved or shaken. Nothing is saved inside the climb (it restarts at the foot). The camera is asked for, never
// forced: a drag takes it back at once (camera.js).
import * as THREE from 'three';
import * as R from './hayrules.js';
import * as P from './pose.js';
import { HAYLOFT, KEEP_MOUSE } from './next.js';
import { makeHusk } from './corner.js';
import { stillMotion } from '../../reducedmotion.js';

const STRAW_Y = 0.17; // on her head
const EAR_Y = 0.03;
const FOOT = Object.freeze({ x: 4.6, z: -8.5 }); // where she waits, at the foot of the bales (world/farm.js BARN_BALES)
const GOAT_AT = Object.freeze({ x: 8.2, z: -9.4 }); // where the goat stands, at the east end of the stack
const GOAT_BACK = 1.7; // its two steps back
const BEHIND = Object.freeze({ x: 0.45, z: 0.1 }); // she shares a landing with the cat, a little to the side
const TROT = 3.4;
const NEAR_FOOT_M = 14; // the cat this near the stack: the Hayloft is offered
const FAR_M = 22; // this far from it for this long: she goes back to following
const FAR_S = 15;
const CARD_S = 9;
const GLIMPSE_S = 3.65; // the view eases to the hay door (about 0.6 s, camera.js IN_RATE), then holds 3 s
const PAYOFF_A_S = 3.6; // the tumble at the hay door, seen from the yard
const PAYOFF_B_S = 3; // the view over the Farm, held
const WANT_S = 7;
const LINES = Object.freeze(['Something is mewing up in the barn.', 'Mochi has heard it too.']);
const STACK_SHOT = Object.freeze({ pos: { x: 10.2, y: 4.6, z: -3.2 }, look: { x: 4, y: 2, z: -10 } });
const GLIMPSE_SHOT = Object.freeze({ pos: { x: 3.6, y: 3.9, z: -4.2 }, look: { x: 0.9, y: 3.5, z: -11 } });
const TUMBLE_SHOT = Object.freeze({ pos: { x: 5.2, y: 4.8, z: -5.4 }, look: { x: 1.0, y: 3.3, z: -11.2 } });
const OVER_SHOT = Object.freeze({ pos: { x: 1.4, y: 4.2, z: -11.6 }, look: { x: 2.6, y: 1.8, z: 5 } });

/** @typedef {{ x: number, y: number, z: number }} V3 */
/** @typedef {{ x: number, y: number, z: number, yaw: number | null, pose: import('./pose.js').Pose, shot: { pos: V3, look: V3 } | null, hold: boolean, held: boolean }} Out */

const ease = (/** @type {number} */ x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const dist2 = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
const face = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI;
const mat = (/** @type {number} */ c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });

/**
 * @typedef {{ scene: THREE.Scene, ground: { y(x: number, z: number): number }, areaData?: { anchors?: { baleRoute?: V3[] } }, audio?: { bleat?(v: number): void }, player?: { viewYaw?(): number }, reducedMotion?: boolean }} FarmWalk
 * @typedef {{ x: number, z: number, y: number, yaw: number, moving?: boolean, head?: number, script: unknown, mode: string, timer: number, plan: unknown[], hop: unknown }} Goat
 * @typedef {{ perched?: V3 | null, farm?: { sim?: { goats?: Goat[] }, loft?: { cat: THREE.Object3D, kittens: THREE.Object3D[] } } }} FarmSession
 * @typedef {{ walk: FarmWalk, session: FarmSession, write: (c: Record<string, unknown>) => void, sound: { chirp(p?: number): void, trill(): void, cant(): void, mew(): void },
 *   award: () => void, row: (ev: string) => void, startHush: () => void, mouth: (m: THREE.Object3D | null) => void }} Kit
 */
/** @param {Kit} kit @param {{ seen: boolean }} start */
export function createHayloft(kit, start) {
  const { walk, session } = kit;
  const still = stillMotion(walk.reducedMotion); // (the kittens and the barn cat still travel; only the wiggles stop)
  const farm = session.farm;
  const route = /** @type {V3[]} */ (walk.areaData?.anchors?.baleRoute ?? []);
  const goat = farm?.sim?.goats?.[1] ?? null;
  const loft = farm?.loft ?? null;
  const ok = route.length === R.LANDINGS && !!goat && !!loft;
  const clock = R.createGoatClock();
  const climb = R.createClimb();
  const land = (/** @type {number} */ i) => (i < 0 ? { x: FOOT.x, y: walk.ground.y(FOOT.x, FOOT.z), z: FOOT.z } : { x: route[i].x + BEHIND.x, y: route[i].y, z: route[i].z + BEHIND.z });
  /** @type {'offer' | 'card' | 'glimpse' | 'foot' | 'climb' | 'payoff' | 'want' | 'done'} */
  let phase = ok ? 'offer' : 'done';
  let t = 0;
  let card = /** @type {HTMLElement | null} */ (null);
  let cardT = 0;
  let farS = 0;
  let her = /** @type {V3} */ ({ x: FOOT.x, y: 0, z: FOOT.z });
  let yaw = 0;
  let fell = /** @type {V3 | null} */ (null);
  let strawT = 0;
  let straw = /** @type {THREE.Object3D | null} */ (null);
  const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  const made = /** @type {THREE.Object3D[]} */ ([]);
  const own = (/** @type {THREE.Object3D} */ o) => { made.push(o); return o; };
  let mouseMesh = /** @type {THREE.Object3D | null} */ (null);
  let husk = /** @type {THREE.Object3D | null} */ (null);
  const nest = loft ? { cat: loft.cat.position.clone(), kittens: /** @type {THREE.Vector3[]} */ (loft.kittens.map((/** @type {THREE.Object3D} */ k) => k.position.clone())) } : null;
  let goatMode = /** @type {'come' | 'stand' | 'leave' | 'none'} */ ('none');
  let goatT = 0;
  let bales = /** @type {THREE.Object3D | null} */ (null);
  let baleHome = /** @type {THREE.Vector3 | null} */ (null);
  let skipFrom = /** @type {{ x: number, z: number, yaw: number } | null} */ (null);
  const stats = { tumbles: 0 };

  // ---- the card (a plain element: it never blocks the walk, and goes by itself)
  function showCard() {
    if (typeof document === 'undefined' || !document.body) return false;
    const el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:18%;transform:translateX(-50%);max-width:min(86vw,26rem);padding:.8rem 1rem;border-radius:14px;background:rgba(253,246,229,.95);color:#3a2a1a;font:600 1.05rem/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.28);z-index:40;pointer-events:auto';
    for (const l of LINES) { const p = document.createElement('div'); p.textContent = l; el.appendChild(p); }
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = 'Go and see'; b.style.cssText = 'margin-top:.5rem;min-height:44px;padding:.3rem 1.1rem;border-radius:10px;border:0;background:#f2a33a;color:#2a1a0a;font:700 1rem system-ui,sans-serif';
    b.addEventListener('click', () => { cardT = CARD_S; });
    el.appendChild(b);
    document.body.appendChild(el);
    card = el;
    return true;
  }
  const hideCard = () => { card?.remove(); card = null; };

  // ---- the goat: it comes, stands by the stack, and every cycle backs up, lowers its head and butts
  const bleat = (/** @type {number} */ v = 0.7) => { try { walk.audio?.bleat?.(v); } catch { /* sound is optional */ } };
  function goatScript(/** @type {Goat} */ g, /** @type {number} */ dt) {
    g.moving = false; g.head = 0;
    if (goatMode === 'come') {
      const d = dist2(g, GOAT_AT);
      if (d < 0.3) { goatMode = 'stand'; g.x = GOAT_AT.x; g.z = GOAT_AT.z; return; }
      const m = Math.min(d, 3.2 * dt);
      g.yaw = Math.atan2(GOAT_AT.x - g.x, GOAT_AT.z - g.z);
      g.x += ((GOAT_AT.x - g.x) / d) * m; g.z += ((GOAT_AT.z - g.z) / d) * m; g.moving = true;
      return;
    }
    if (goatMode === 'leave') {
      goatT += dt; g.yaw = Math.atan2(1, 0.3); g.x += 2.2 * dt; g.z += 0.6 * dt; g.moving = true;
      if (goatT > 9) { g.script = null; g.mode = 'idle'; g.timer = 2; g.plan = []; g.hop = null; goatMode = 'none'; }
      return;
    }
    if (goatMode !== 'stand') return;
    g.yaw = -Math.PI / 2; // facing the stack
    const k = clock.s;
    if (k.phase === 'tell') { // two steps back, head coming down
      const back = ease(k.t / 0.9);
      g.x = GOAT_AT.x + GOAT_BACK * back; g.head = ease(k.t / (R.TELL_S * 0.9)); g.moving = k.t < 0.9;
    } else if (k.phase === 'butt') { // forward at it, head down
      g.x = GOAT_AT.x + GOAT_BACK * (1 - ease(k.t / (R.BUTT_S * 0.5))); g.head = 1; g.moving = k.t < R.BUTT_S * 0.5;
    } else g.x = GOAT_AT.x;
  }
  function goatTakes() { if (!goat || goatMode !== 'none') return; goat.script = goatScript; goat.hop = null; goat.y = 0; goatMode = 'come'; }
  function goatLeaves() { if (goatMode === 'come' || goatMode === 'stand') { goatMode = 'leave'; goatT = 0; } }

  // ---- the stack shudders: the bales' mesh shakes a few centimetres (the cat is never moved)
  function shake(/** @type {boolean} */ on, /** @type {number} */ tt) {
    if (!bales) { bales = walk.scene.getObjectByName('hayBales') ?? null; if (bales) baleHome = bales.position.clone(); }
    if (!bales || !baleHome) return;
    if (on) { const a = 0.045 * Math.sin(tt * 70) * (1 - tt / R.BUTT_S); bales.position.set(baleHome.x + a, baleHome.y + Math.abs(a) * 0.4, baleHome.z); } else bales.position.copy(baleHome);
  }

  // where the cat is on the climb: -1 on the ground, else its landing (0 to 3)
  function catLanding() {
    const p = session.perched;
    if (!p) return -1;
    return route.findIndex((r) => Math.abs(r.x - p.x) < 0.06 && Math.abs(r.z - p.z) < 0.06);
  }

  // ---- the barn people (the hayloft's own cat and kittens, farmanimals.js `loft`)
  function loftScene(/** @type {number} */ tt, /** @type {V3} */ cat) {
    if (!loft || !nest) return;
    const door = { x: 1.5, y: route[2].y, z: route[2].z - 0.3 };
    const out = ease(Math.min(tt / 1.2, 1 - Math.max(0, tt - (PAYOFF_A_S - 1)) / 1)); // out to the door, and back
    loft.kittens.forEach((/** @type {THREE.Object3D} */ k, /** @type {number} */ i) => {
      if (i > 1) return;
      const off = i === 0 ? { x: 0.2, z: 0.4 } : { x: -0.3, z: 0.15 };
      k.position.set(mix(nest.kittens[i].x, door.x + off.x, out), mix(nest.kittens[i].y, door.y, out), mix(nest.kittens[i].z, door.z + off.z, out));
      k.rotation.z = still ? 0 : (i ? -1 : 1) * 0.9 * Math.sin(tt * 7) * out; // over each other
    });
    const near = { x: cat.x - 0.9, y: cat.y, z: cat.z + 0.1 };
    const go = ease(Math.min(Math.max(tt - 0.6, 0) / 1.4, 1 - Math.max(0, tt - (PAYOFF_A_S - 0.8)) / 0.8));
    loft.cat.position.set(mix(nest.cat.x, near.x, go), mix(nest.cat.y, near.y, go), mix(nest.cat.z, near.z, go));
    loft.cat.rotation.y = face(loft.cat.position, cat) + Math.PI;
    loft.cat.rotation.x = still ? 0 : 0.12 * Math.sin(tt * 3) * go; // the nose touch
  }
  function loftRestore() {
    if (!loft || !nest) return;
    loft.kittens.forEach((/** @type {THREE.Object3D} */ k, /** @type {number} */ i) => { k.position.copy(nest.kittens[i]); k.rotation.z = 0; });
    loft.cat.position.copy(nest.cat); loft.cat.rotation.x = 0;
  }

  // the orange kitten peeps out of the hay door during the glimpse
  function peep(/** @type {number} */ tt) {
    if (!loft || !nest) return;
    const out = ease(Math.min((tt - 0.5) / 0.8, 1 - Math.max(0, tt - (GLIMPSE_S - 0.6)) / 0.6)); // (out till the view leaves)
    const k = loft.kittens[0];
    k.position.set(mix(nest.kittens[0].x, route[2].x + 0.3, out), mix(nest.kittens[0].y, route[2].y, out), mix(nest.kittens[0].z, route[2].z - 0.25, out));
    if (tt > 1.2 && tt < 1.25) kit.sound.mew();
  }

  // ---- the little things she is given
  function strawOn(/** @type {THREE.Object3D} */ k) {
    straw = new THREE.Group();
    for (const [x, z, r] of /** @type {[number, number, number][]} */ ([[0, 0, 0.3], [0.05, 0.03, -0.6], [-0.05, -0.02, 1.2]])) { const s = box(0.012, 0.012, 0.16, 0xe3c46a); s.position.set(x, STRAW_Y, z); s.rotation.y = r; s.rotation.x = 0.4; straw.add(s); }
    k.add(straw);
    strawT = 3.2;
  }
  const strawOff = () => { straw?.removeFromParent(); straw = null; };
  function giveMouse() {
    husk = own(makeHusk());
    kit.mouth(husk);
  }
  function mouseOn(/** @type {V3} */ at) {
    if (!mouseMesh) { mouseMesh = own(new THREE.Group()); const b = box(0.1, 0.07, 0.16, 0x8a8480); const e = box(0.1, 0.01, 0.02, 0xd9a0a0); e.position.set(0, EAR_Y, -0.06); mouseMesh.add(b, e); walk.scene.add(mouseMesh); }
    mouseMesh.position.set(at.x, at.y + 0.035, at.z); mouseMesh.visible = true;
  }

  // ---- one frame. Returns where she is while this holds her (null: she is the follower's)
  /** @param {number} dt @param {V3} cat @param {THREE.Object3D} k @param {{ following: boolean, quiet: boolean }} env @returns {Out | null} */
  function update(dt, cat, k, env) {
    if (phase === 'done') return null;
    t += dt;
    const out = (/** @type {V3} */ p, /** @type {number | null} */ y, /** @type {import('./pose.js').Pose} */ pose, /** @type {Out['shot']} */ shot = null, hold = false) => ({ x: p.x, y: p.y, z: p.z, yaw: y, pose, shot, hold, held: true });
    const nearFoot = dist2(cat, FOOT);
    if (phase === 'offer') {
      if (env.following && !env.quiet && nearFoot < NEAR_FOOT_M) { phase = 'card'; t = 0; cardT = 0; kit.write({ flags: HAYLOFT.seen }); if (!showCard()) cardT = CARD_S; }
      return null;
    }
    if (phase === 'card') {
      cardT += dt;
      if (cardT >= CARD_S || nearFoot > 40) { hideCard(); phase = 'glimpse'; t = 0; skipFrom = { x: cat.x, z: cat.z, yaw: Number(walk.player?.viewYaw?.() ?? 0) }; }
      return null;
    }
    if (phase === 'glimpse') {
      const skip = skipFrom && (dist2(cat, skipFrom) > 0.6 || Math.abs(Number(walk.player?.viewYaw?.() ?? 0) - skipFrom.yaw) > 0.05) || nearFoot > 30;
      peep(t);
      if (t >= GLIMPSE_S || skip) { loftRestore(); phase = 'foot'; t = 0; farS = 0; goatTakes(); her = { x: k.position.x, y: k.position.y, z: k.position.z }; kit.row('glimpse'); return out(her, null, P.rest()); }
      // she is the follower's, but the view is the glimpse's (a shot is asked for through the caller)
      return { x: k.position.x, y: k.position.y, z: k.position.z, yaw: null, pose: P.rest(), shot: GLIMPSE_SHOT, hold: false, held: false };
    }
    // from here on she is held
    const here = catLanding();
    if (phase === 'foot') {
      const at = land(-1);
      const d = dist2(her, at);
      if (d > 0.3) { const m = Math.min(d, TROT * dt); her.x += ((at.x - her.x) / d) * m; her.z += ((at.z - her.z) / d) * m; her.y = at.y; yaw = face(her, at); return out(her, yaw, P.trot(t, TROT)); }
      yaw = face(her, nearFoot < 8 ? cat : { x: 4.6, z: -10 });
      if (goatMode === 'stand' && nearFoot < 7) { phase = 'climb'; t = 0; kit.row('climb'); }
      if (nearFoot > FAR_M) { farS += dt; if (farS > FAR_S) { goatLeaves(); phase = 'offer'; return null; } } else farS = 0;
      return out(her, yaw, P.bow(t));
    }
    if (phase === 'climb') {
      if (nearFoot > FAR_M && here < 0) { farS += dt; if (farS > FAR_S) { goatLeaves(); phase = 'offer'; return null; } } else farS = 0;
      climb.catAt(here);
      const ev = clock.update(dt);
      if (ev === 'tell') bleat(0.55);
      if (ev === 'butt') bleat(0.9);
      shake(clock.shuddering(), clock.s.t);
      const was = climb.s.phase;
      const e = climb.update(dt, clock.shuddering());
      clock.help(climb.worst());
      if (clock.s.phase === 'away' && goatMode === 'stand') goatLeaves();
      const s = climb.s;
      if (e === 'hop') kit.sound.chirp(1.7);
      if (e === 'tumble') { stats.tumbles++; kit.sound.cant(); fell = { ...her }; strawOn(k); kit.row('tumble'); }
      if (e === 'popped') kit.row('popped');
      if (strawT > 0 && (strawT -= dt) <= 0) strawOff();
      const shot = here >= 0 && here < 3 ? STACK_SHOT : null;
      let pose = P.rest();
      if (s.phase === 'wait') {
        her = land(s.at); yaw = face(her, s.at < 0 ? { x: cat.x, z: cat.z } : cat);
        pose = s.queue.length ? P.watching(t) : P.bow(t);
      } else if (s.phase === 'hop') {
        const a = land(s.at); const b = land(s.queue[0]); const u = Math.min(1, s.t / R.HOP_S);
        her = { x: mix(a.x, b.x, u), z: mix(a.z, b.z, u), y: mix(a.y, b.y, ease(u)) + 0.28 * Math.sin(Math.PI * u) + 0.12 * (b.y - a.y) * Math.sin(Math.PI * u) };
        yaw = face(a, b); pose = P.leap(u);
      } else if (s.phase === 'tumble') { // from where she was, down into the soft hay at the foot
        const f = land(-1); const from = fell ?? f; const u = ease(s.t / 0.5);
        her = { x: mix(from.x, f.x, u), z: mix(from.z, f.z, u), y: mix(from.y, f.y, u) + 0.2 * Math.sin(Math.PI * u) };
        pose = P.tumble(s.t);
      } else { her = land(-1); pose = P.shake(s.t); }
      if (e === 'done') { phase = 'payoff'; t = 0; kit.write({ flags: HAYLOFT.done | (climb.clean() ? HAYLOFT.clean : 0), keeps: KEEP_MOUSE }); kit.award(); kit.row(climb.clean() ? 'done-clean' : 'done'); kit.sound.trill(); shake(false, 0); }
      void was;
      return out(her, yaw, pose, shot);
    }
    if (phase === 'payoff') {
      her = land(3); yaw = face(her, cat);
      loftScene(t, cat);
      if (t > 1.5 && !husk) { giveMouse(); kit.sound.trill(); }
      if (t >= PAYOFF_A_S + PAYOFF_B_S) { loftRestore(); mouseOn({ x: -0.9, y: route[3].y, z: -13.4 }); phase = 'want'; t = 0; goatLeaves(); }
      return out(her, yaw, t < 1.5 ? P.didIt(t) : P.rest(), t < PAYOFF_A_S ? TUMBLE_SHOT : OVER_SHOT);
    }
    // want: the orange kitten creeps up on a barn mouse, slowly and well; Mochi barges in and sends it running
    if (phase === 'want') {
      const m = mouseMesh; const kitten = loft?.kittens[0]; const base = nest?.kittens[0];
      const creepEnd = 4.2; const rushAt = 4.6;
      if (kitten && base) {
        const u = ease(Math.min(t, creepEnd) / creepEnd);
        kitten.position.set(mix(base.x, -1.5, u), base.y, mix(base.z, -13.1, u)); kitten.rotation.y = Math.PI / 2 + 0.3; kitten.scale.y = 1.9 * (1 - 0.3 * u);
      }
      const from = land(3);
      if (t < rushAt) { her = from; yaw = face(her, { x: -1, z: -13.3 }); return out(her, yaw, P.watching(t)); }
      const u = Math.min(1, (t - rushAt) / 0.7);
      her = { x: mix(from.x, -1.2, u), z: mix(from.z, -13.3, u), y: from.y };
      if (m) { const run = Math.max(0, t - rushAt - 0.4); m.position.x -= run * 0.12; m.position.z -= run * 0.05; if (run > 0.9) m.visible = false; }
      yaw = face(her, { x: -1, z: -13.3 });
      if (t >= WANT_S) {
        if (kitten && base && loft) { kitten.position.copy(base); kitten.rotation.y = 0; kitten.scale.y = 1.9; }
        if (m) m.visible = false;
        phase = 'done'; kit.startHush(); return null;
      }
      return out(her, yaw, u < 1 ? P.rush(t - rushAt) : P.sit());
    }
    return null;
  }

  function dispose() {
    hideCard(); strawOff(); goatLeaves(); shake(false, 0); loftRestore();
    if (goat && goat.script === goatScript && goatMode !== 'leave') { goat.script = null; goat.mode = 'idle'; goat.timer = 2; goat.plan = []; goat.hop = null; }
    for (const o of made) { o.removeFromParent(); o.traverse((n) => { const m = /** @type {THREE.Mesh} */ (n); m.geometry?.dispose?.(); (/** @type {THREE.Material} */ (m.material))?.dispose?.(); }); }
    kit.mouth(null);
  }
  return { update, dispose, get phase() { return phase; }, get holds() { return phase === 'foot' || phase === 'climb' || phase === 'payoff' || phase === 'want'; }, climb, clock, stats };
}
