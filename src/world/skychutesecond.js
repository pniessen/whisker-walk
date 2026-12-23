// Cat two's parachute in Skyreach (off with ?skychute=0; made by skychutestage.js second(), read by the couch seat src/coop/seatskate.js through life.skate.second):
// the same pad, rack, step, corner and toys as cat one's, and the same pure ride (skychute.js), driven by cat two's stick and buttons, with her own canopy.
//   * A seat of couch play: while she rides the walk's own step does not move her, so this places her body each frame and carries her split-screen camera along.
//   * Her A (pounce) is the hop: at the step with a chute on it jumps; in the drift it folds the canopy for a swoop. X (the prompt) does everything else.
//   * NEVER LEFT IN THE AIR: a fight, a busy walk, a hidden tab or the walk ending places her on her landing at once (release).
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { coop } from '../coopseam.js';
import { yawOf } from './skychute.js';
import { createChuteCat } from './skychutecat.js';
import { offerAt } from './skychuteoffer.js';
import { promptLine } from './skychutewords.js';
import { toyAt } from './skyreachtoys.js';

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {import('../types/coop.js').SeatPlayer & { inputActive?: boolean, inputDirection?: () => XZ }} Rider */
/** @typedef {{ scene: import('three').Object3D, reduced: boolean, sound: ReturnType<typeof import('./skychutesound.js').createChuteSound>, toys: { promptAt: (x: number, z: number) => string | null, interact: (x: number, z: number) => boolean, lift: (i: number) => number },
 *   gy: (x: number, z: number) => number, floorAt: (x: number, z: number) => number, mine: () => { worn: string | null }, others: () => XZ[], heard: (ev: string[], who: ReturnType<typeof createChuteCat>, floor?: number) => void }} Shared */

/** @param {import('../types/coop.js').SeatHost} host @param {Shared} shared */
export function createChuteSecond(host, shared) {
  const { scene, reduced, sound, toys, gy, floorAt, mine, others, heard } = shared;
  const cat = createChuteCat(scene, { reduced });
  let who = /** @type {{ body: import('three').Object3D, player: Rider } | null} */ (null);
  let offer = /** @type {ReturnType<typeof offerAt>} */ (null);
  let toyHere = /** @type {XZ | null} */ (null);
  let asked = /** @type {ReturnType<typeof offerAt>} */ (null);
  let askedToy = /** @type {XZ | null} */ (null);
  let pending = /** @type {'up' | 'down' | 'jump' | null} */ (null);
  let perched = false; // this file set her perchY (a ride, a drum's bounce): it puts it back to 0 once
  let rode = false; // she was on a ride last frame: the frame after, she is set on her landing standing on the floor
  let clock = 0;

  const say = (/** @type {string} */ line) => { if (host.say) host.say(line); else bus.emit('discovery', { type: 'greenhousenote', key: line, label: line, points: 0, repeat: false }); };
  const awardOnce = (/** @type {string} */ type, /** @type {string} */ key, /** @type {string} */ line) => { try { host.log?.awardOnce?.(type, key, line); } catch { /* an award never stops a ride */ } };
  const drawn = () => host.session()?.remotes?.list.find((e) => e.local)?.group;
  const walk = () => /** @type {{ fight?: unknown, chasing?: unknown, clanFight?: { uiShowing?: string | null } | null } | null} */ (/** @type {unknown} */ (host.session()));

  /** Her body where the ride has her, and her own camera moved with her. */
  function seat() {
    const st = cat.st;
    if (!st || !who) return;
    const { body, player } = who;
    const was = body.position.clone();
    const up = Math.max(st.y, floorAt(st.x, st.z));
    body.position.set(st.x, gy(st.x, st.z) + up, st.z);
    body.rotation.y = yawOf(st);
    player.perchY = up;
    perched = true;
    player.halt?.();
    const cam = coop.second?.(); // split screen: her own camera goes with her
    if (cam) { cam.position.x += body.position.x - was.x; cam.position.y += body.position.y - was.y; cam.position.z += body.position.z - was.z; }
  }

  /** Down at once on her landing (a fight, a hidden tab, the walk ending). */
  function placeNow() {
    if (cat.riding) heard(cat.end(others()), cat, cat.st ? floorAt(cat.st.x, cat.st.z) : 0);
    if (who) seat();
    if (who && perched) { who.player.perchY = 0; perched = false; }
    rode = false;
  }

  const source = {
    forCats: /** @type {const} */ ('two'),
    promptAt(/** @type {{ x: number, y?: number, z: number } | null | undefined} */ c) {
      offer = null; toyHere = null;
      if (!c || cat.riding || pending) return null;
      offer = offerAt(c, cat.worn, [mine().worn]);
      if (offer) return promptLine(offer.key);
      const key = toys.promptAt(c.x, c.z);
      if (key) { toyHere = { x: c.x, z: c.z }; return promptLine(key); }
      return null;
    },
    interact() {
      asked = offer; askedToy = toyHere; offer = null; toyHere = null;
      const o = asked, t = askedToy;
      asked = null; askedToy = null;
      if (o?.act === 'up' || o?.act === 'down' || o?.act === 'jump') { pending = o.act; return o.act; }
      if (o?.act === 'wear' && o.id) { cat.wear(o.id); sound.play('buckle'); say(phrase('skychute.worn')); return 'wear'; }
      if (o?.act === 'corner') { awardOnce('scenic', 'skychute-view', phrase('skychute.view')); say(phrase('skychute.view')); return 'corner'; }
      if (t && toyAt(t.x, t.z)?.act) { toys.interact(t.x, t.z); return 'toy'; }
      return null;
    },
  };

  return {
    cat,
    sources: [source],
    riding: () => cat.riding,
    get leaping() { return false; },
    /** No rival challenges her on a ride (fights.js). */
    get onBoard() { return cat.riding; },
    get stance() { return cat.riding ? 'follow' : null; },
    get over() { return cat.riding; },
    /** Her A: the hop. True when the ride took it. @param {string} action */
    press(action) {
      if (cat.st?.phase === 'drift' && (action === 'pounce' || action === 'interact')) { if (cat.fold()) sound.play('swoop'); return true; } // the pop line: "E to swoop"
      if (action !== 'pounce') return cat.riding;
      if (cat.riding) return true;
      const p = who?.body.position;
      if (p && cat.worn && offerAt(p, cat.worn)?.act === 'jump') { pending = 'jump'; return true; }
      return false;
    },
    /** @param {number} dt @param {import('three').Object3D | null | undefined} body @param {Rider | null | undefined} player */
    carry(dt, body, player) {
      if (!body || !player) return false;
      who = { body, player };
      const w = walk();
      if (w?.fight || w?.chasing) { pending = null; if (cat.riding) { placeNow(); return true; } }
      if (pending) { const k = pending; pending = null; if (cat.start(k, body.position.x, body.position.z) && k !== 'jump') sound.play('whoosh'); }
      clock += Number.isFinite(dt) && dt > 0 ? dt : 0;
      if (cat.riding) {
        rode = true;
        const d = reduced ? 0.5 : dt;
        const aim = player.inputActive && player.inputDirection ? player.inputDirection() : null;
        const ev = cat.step(d, aim, others());
        const st = cat.st;
        heard(ev, cat, st ? floorAt(st.x, st.z) : 0);
        seat();
        return true;
      }
      if (rode) { rode = false; seat(); player.perchY = 0; perched = false; return true; } // the frame she lands: on her spot, standing on the floor
      const hop = toys.lift(1); // a cloud drum's bounce
      if (hop > 0) { player.perchY = hop; perched = true; }
      else if (perched) { player.perchY = 0; perched = false; }
      return false;
    },
    /** After the co-walkers are placed: her drawn cat takes the ride's pose and her canopy is drawn at it. A fight puts her down first. */
    late() {
      const w = walk();
      if (cat.riding && (w?.fight || w?.clanFight?.uiShowing === 'fight')) this.release();
      const g = drawn();
      if (!g) return;
      const jumping = cat.riding && cat.st?.kind === 'jump';
      if (jumping) g.userData.rideDo = cat.pose;
      else if (g.userData.rideDo === cat.pose) g.userData.rideDo = undefined;
      cat.draw(g.position.x, g.position.y, g.position.z, g.rotation.y, g.scale.x || 1, clock, 1 / 60);
    },
    release() { pending = null; offer = null; toyHere = null; placeNow(); },
    dispose() {
      this.release();
      const g = drawn();
      if (g?.userData.rideDo === cat.pose) g.userData.rideDo = undefined;
      cat.dispose();
    },
  };
}
