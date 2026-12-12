// =============================================================================
// PLACE JOBS, THE FAIRGROUND: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerFairActs() is called once, from fair.js.
// The juggler (the people kit's figure in the juggler's costume, juggling whenever he is not walking, waving or looking; the fair's own juggler is hidden while he stands in), the gull on the gallery,
// the pins lying in the grass, the pin on the gallery and its tumble down the slide, and the show at the finish. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerActor, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { createCritterActor, createPersonActor } from '../actors.js';
import { buildItemMesh, ballMesh } from '../itemmeshes.js';
import { THREE } from '../tools.js';
import { JUGGLER_COSTUME } from '../../jugglercostume.js';
import { RAIL_PIN, SLIDE, MAT, PIN1, PIN2 } from './fairdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('three').Object3D & { isMesh?: boolean, geometry?: { dispose?: () => void }, material?: import('three').Material | import('three').Material[] }} Obj */
/** @typedef {{ k: JobKit, h: StepHandle, list: { p: JobPoint, m: Obj, shown: boolean }[], counted: boolean }} PinsState */

const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const itemOf = (/** @type {JobKit} */ k, /** @type {string} */ id) => k.session?.carry?.items?.list?.find?.((/** @type {{ id?: string }} */ it) => it.id === id) ?? null;
const heldNow = (/** @type {JobKit} */ k, /** @type {string} */ id) => k.session?.carry?.mouth?.held?.id === id;
const PIN_SCALE = 3.2; // a juggling pin, 0.5 m: it must read from the other end of the midway
const unlit = (/** @type {Obj} */ root) => root.traverse((/** @type {Obj} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
function freeTree(/** @type {Obj} */ root) {
  root.parent?.remove(root);
  root.traverse((/** @type {Obj} */ o) => { o.geometry?.dispose?.(); for (const m of o.material ? /** @type {import('three').Material[]} */ ([]).concat(o.material) : []) m.dispose?.(); });
}
function pinMesh(scale = PIN_SCALE) {
  const m = /** @type {import('three').Group} */ (buildItemMesh('pin'));
  m.scale.multiplyScalar(scale / 2.4); // (the item mesh is already drawn at 2.4)
  unlit(m);
  return m;
}

// His juggling balls (the places of the pins he has not got back yet): big and bright.
const BALL_COLOURS = [0xff3b30, 0x19d3f0], BALL_R = 0.19;
const HAND_PIN = 4.4; // the pins he juggles: bigger than the lost ones, so the three read from the gate
const GESTURE = 1.8; // how long a wave or a turn to look at something keeps his hands from juggling (the people actor's own wave is this long)
// Where each of the three things is carried: [which hand, how far to the side, how it is tilted].
const HELD = [['handR', -0.07, 0.35], ['handL', 0, -0.2], ['handR', 0.09, -0.35]];

// ---- the fair's own juggler steps aside ----------------------------------------------------------------------------------
// He practises behind the east tents (the fair's show moves him and his three balls every frame, so he cannot be adopted): for the job's walk his figure and balls are hidden.
const HIDDEN = new Map(); // object -> its visible flag before it was hidden (only for HIDDEN_SCENE: a walk in another scene starts afresh)
let HIDDEN_SCENE = /** @type {import('three').Object3D | null | undefined} */ (null);
function hideReal(/** @type {import('three').Object3D | null | undefined} */ scene) {
  if (HIDDEN_SCENE !== scene) { HIDDEN.clear(); HIDDEN_SCENE = scene; }
  const found = /** @type {Obj[]} */ ([]);
  const pick = (/** @type {string} */ name) => { const o = scene?.getObjectByName?.(name); if (o) found.push(o); };
  pick('fair-juggler');
  for (let i = 0; i < 3; i++) pick(`fair-juggle-ball-${i}`);
  for (const o of found) {
    if (HIDDEN.has(o)) continue;
    HIDDEN.set(o, o.visible);
    o.visible = false;
  }
  return found.length;
}
function showReal() {
  for (const [o, was] of HIDDEN) o.visible = was;
  HIDDEN.clear();
}

// Dressed so that he cannot be mistaken for a visitor from the far end of the midway: a tall man in the juggler's costume, which no visitor is given.
const JUGGLER_DRESS = { sex: 'm', height: 2.1, ...JUGGLER_COSTUME };

// ---- the juggler ----------------------------------------------------------------------------------------------------------
// opts: at, yaw, pins (how many of his three things are pins, 1 to 3, default 1; the rest are balls). He juggles by himself whenever he is not walking, waving or just turned to look;
// otherwise the three things are in his hands. Acts: 'juggle' (at once), 'between' (below), faceTo (turns to a point and looks at it), call (waves both arms),
// walkTo (a point, with `via` points on the way, `append` to go on after the walk he is already on, and `then` a point to turn to and wave at on arrival), lookAt (the head only).
export function makeJuggler(/** @type {JobActorCtx} */ actorCtx, opts = /** @type {import('../../types/jobs.js').PlaceActorOpts} */ ({})) {
  const base = createPersonActor(actorCtx, { kind: 'adult', at: opts.at, yaw: opts.yaw ?? 0, dress: JUGGLER_DRESS });
  const scene = actorCtx?.scene ?? null;
  let want = 1, hold = 0, juggling = false, t = 0, hid = 0, retry = 0, between = false, swap = 0, flip = 0;
  base.group.name = 'fair-juggler-actor';
  hid = hideReal(scene);
  const pins = [0, 1, 2].map(() => pinMesh(HAND_PIN)), balls = BALL_COLOURS.map((c) => ballMesh(BALL_R, c, 'fair-juggler-ball'));
  for (const o of [...pins, ...balls]) base.group.add(o);
  let queue = /** @type {JobPoint[]} */ ([]), then = /** @type {JobPoint | null} */ (null);
  const reduced = !!actorCtx?.reducedMotion;
  const at = /** @type {import('three').Vector3} */ (new THREE.Vector3());
  // the three things: in the air in a high loop (over his head, so they show from behind too), or carried
  function place() {
    for (let i = 0; i < 3; i++) {
      const pin = i < want, o = pin ? pins[i] : balls[i - 1];
      pins[i].visible = i < want;
      if (i > 0) balls[i - 1].visible = i >= want;
      if (juggling) {
        const a = (reduced ? 0.6 : t * 4.5) + (i * Math.PI * 2) / 3;
        o.position.set(Math.sin(a) * 0.8, 1.55 + Math.abs(Math.cos(a)) * 1.3, -0.45);
        o.rotation.set(reduced ? 0.3 : a * 1.5, 0, reduced ? 0.4 : a);
      } else {
        const [hand, dx, tilt] = HELD[i], bone = base.person.bones[hand];
        bone.updateWorldMatrix(true, false);
        base.group.worldToLocal(at.set(0, -0.1, 0).applyMatrix4(bone.matrixWorld));
        o.position.set(at.x + /** @type {number} */ (dx), at.y + (pin ? 0.08 : 0), at.z - 0.06);
        o.rotation.set(0, 0, /** @type {number} */ (tilt));
      }
    }
  }
  const settle = () => {
    const free = !queue.length && hold <= 0;
    if (free !== juggling) { juggling = free; base.act(free ? 'juggle' : 'stand'); }
  };
  const actor = {
    ...base,
    group: base.group,
    setPins(/** @type {number} */ n) { want = Math.max(1, Math.min(3, n)); },
    // 'between': he looks from one lost pin to the other (two pins are lost), juggling as he does; any other act ends it
    act(/** @type {string} */ a) {
      between = a === 'between';
      if (between) swap = 0;
      else if (a === 'juggle') { hold = 0; settle(); }
      else if (a === 'call') actor.call();
      else if (a !== 'stand') base.act(a);
    },
    call() { hold = GESTURE; base.call(); settle(); },
    faceTo(/** @type {JobPoint} */ p) { if (!p) return; hold = GESTURE; base.faceTo(p); base.lookAt({ x: p.x, y: p.y ?? 1.2, z: p.z }); settle(); },
    walkTo(/** @type {import('../../types/jobs.js').WalkTarget} */ p, speed = 3.2) {
      const was = p.append ? queue.length : 0; // `append`: if he is still on his way somewhere, he finishes that walk first (never a shortcut through a stall)
      queue = [...(p.append ? queue : []), ...(p.via ?? []), { x: p.x, z: p.z }];
      then = p.then ?? null;
      hold = 0;
      if (!was) base.walkTo(queue[0], Math.max(speed, 2.2));
      settle();
    },
    update(/** @type {number} */ dt) {
      t += dt;
      hold = Math.max(0, hold - dt);
      settle();
      base.update(dt);
      if (between) {
        swap -= dt;
        if (swap <= 0) { swap = 1.7; const q = flip++ % 2 ? PIN2 : PIN1; base.faceTo(q); base.lookAt({ x: q.x, y: 0.3, z: q.z }); }
      }
      if (hid < 4) { retry -= dt; if (retry <= 0) { retry = 0.5; hid = hideReal(scene); } } // the fair's show may arrive after the job began
      if (queue.length) {
        const here = base.group.position;
        if (dist2(here, queue[0]) < 0.25) {
          queue.shift();
          if (queue.length) base.walkTo(queue[0], 3.2);
          else if (then) { actor.faceTo(then); actor.call(); then = null; }
        }
      }
      place();
    },
    dispose() {
      for (const o of [...pins, ...balls]) freeTree(o);
      base.dispose();
      showReal();
    },
  };
  actor.setPins(opts.pins ?? 1);
  settle();
  place(); // three things in the air from the first frame
  return actor;
}

// ---- the gull on the gallery --------------------------------------------------------------------------------------------
function makeGull(/** @type {JobActorCtx} */ actorCtx, opts = /** @type {import('../../types/jobs.js').PlaceActorOpts} */ ({})) {
  const g = createCritterActor(actorCtx, { type: 'seagull', at: opts.at, yaw: opts.yaw ?? 0 });
  g.group.scale.setScalar(opts.scale ?? 3.2); // a very big gull: it must read from the foot of the tower
  return g;
}

// ---- step effects ---------------------------------------------------------------------------------------------------------
// The two pins in the grass: each lies there with a glint from the start (the search itself shows a glint within 5 m; here both can be seen from far, the way the pins glitter in the sun).
// A found pin is gone.
// The listen step shows both lost pins at once: each glints where it lies, and the juggler looks from one to the other.
const glints = {
  enter(/** @type {JobKit} */ k) {
    // each lost pin lies on its side in the grass, big enough to see from the gate (the step's 'spot' puts a column of light on each)
    const list = [PIN1, PIN2].map((p, n) => {
      const m = pinMesh(3);
      m.rotation.z = Math.PI / 2;
      m.rotation.y = n + 0.7;
      m.position.set(p.x, (k.groundY ? k.groundY(p.x, p.z) : 0) + 0.12, p.z);
      k.scene.add(m);
      return m;
    });
    k.cast?.actors?.get('juggler')?.act?.('between');
    return { k, list };
  },
  exit(/** @type {{ k: JobKit, list: Obj[] }} */ f) { for (const m of f.list) freeTree(m); f.k.cast?.actors?.get('juggler')?.act?.('stand'); },
};
const pins = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const list = step.items.map((/** @type {JobPoint} */ p) => {
      const m = pinMesh(3);
      m.rotation.z = Math.PI / 2; // lying on its side
      m.rotation.y = (p.x * 7 + p.z * 3) % 3;
      m.position.set(p.x, (k.groundY ? k.groundY(p.x, p.z) : 0) + 0.12, p.z);
      k.scene.add(m);
      return { p, m, shown: false };
    });
    return { k, h, list, counted: false };
  },
  update(/** @type {PinsState} */ f) {
    const given = f.h.s?.given; // a resumed walk: the pins she had already brought back are his again
    if (given && !f.counted) { f.counted = true; f.k.cast?.actors?.get('juggler')?.setPins?.(1 + given.size); }
    const found = f.h.s?.found;
    if (!found) return; // the search has not started its books yet
    f.list.forEach((/** @type {PinsState["list"][number]} */ e, /** @type {number} */ n) => {
      if (found.has(n)) { e.m.visible = false; return; }
      if (!e.shown) { e.shown = true; f.k.sparkle.show(`item${n}`, atGround(f.k, e.p, 0.2)); }
    });
  },
  exit(/** @type {PinsState} */ f) { for (const e of f.list) freeTree(e.m); },
};

// The last pin lies on the gallery floor beside the landing, glinting, turning a little, with the gull beside it.
const rail = {
  enter(/** @type {JobKit} */ k) {
    k.cast?.actors?.get('juggler')?.setPins?.(3); // she cannot be here without having brought both back (a resumed walk makes him anew)
    const m = pinMesh(3);
    m.rotation.z = Math.PI / 2;
    m.position.set(RAIL_PIN.x, RAIL_PIN.y, RAIL_PIN.z);
    k.scene.add(m);
    return { k, m, t: 0 };
  },
  update(/** @type {{ k: JobKit, m: Obj, t: number }} */ f, /** @type {number} */ dt) {
    f.t += dt;
    if (!f.k.reduced) f.m.rotation.y += dt * 1.2;
  },
  exit(/** @type {{ m: Obj }} */ f) { freeTree(f.m); },
};

// The pin tumbles down the slide (turning as it goes) and lands on the mat; until it lands it is not on the ground to pick up. Reduced motion: it is simply there.
// A pin already in her mouth (a resumed walk) is left alone.
const TUMBLE = 2.6;
const slide = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    k.cast?.actors?.get('juggler')?.setPins?.(3);
    return { k, step, h, t: 0, armed: false, landed: false, m: pinMesh(3) };
  },
  update(/** @type {{ k: JobKit, step: JobStep, h: StepHandle, t: number, armed: boolean, landed: boolean, m: Obj }} */ f, /** @type {number} */ dt) {
    const { k, h } = f;
    f.t += dt;
    const it = itemOf(k, h.itemId);
    if (!f.armed && it) {
      f.armed = true;
      if (heldNow(k, h.itemId) || k.reduced) { f.landed = true; f.m.visible = false; return; }
      it.onGround = false; // not there to pick up yet
      if (it.mesh) it.mesh.visible = false;
      k.scene.add(f.m);
      f.t = 0;
    }
    if (!f.armed || f.landed) return;
    const u = Math.min(1, f.t / TUMBLE);
    const x = u * (SLIDE.length - 1), i = Math.min(SLIDE.length - 2, Math.floor(x)), r = x - i;
    const a = SLIDE[i], b = SLIDE[i + 1];
    f.m.position.set(a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r + 0.15, a[2] + (b[2] - a[2]) * r);
    f.m.rotation.set(f.t * 9, f.t * 5, f.t * 7);
    if (u >= 1) {
      f.landed = true;
      f.m.visible = false;
      if (!heldNow(k, h.itemId)) k.session.carry?.items?.placeAt?.(h.itemId, MAT.x, MAT.z);
      k.cues?.play('chime', MAT, { loop: false });
    }
  },
  exit(/** @type {{ m: Obj }} */ f) { freeTree(f.m); },
};

// ---- the finish scene -----------------------------------------------------------------------------------------------------
// The juggler, back in the field with all three pins, puts on the show: they fly, a chime and a cheer, and he waves (the pins in his hands). Reduced motion: the pins stand still in their loop.
function showEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues } = ctx;
  const cat = session.cat.position;
  const j = ctx.cast?.adopt?.('juggler') ?? makeJuggler(ctx.actorCtx, { at: { x: cat.x - 1.4, z: cat.z - 0.6 }, yaw: 0, pins: 3 });
  session.carry?.items?.take?.('fair-pin'); // the pin she brought is the juggler's again
  j.faceTo(cat);
  j.setPins(3);
  j.act('juggle');
  let t = 0, cheered = false, bowed = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!reduced) {
        if (t > 0.3 && !cheered) { cheered = true; cues?.play('chime', cat, { loop: false }); cues?.play('call', cat, { loop: false, volume: 0.7 }); }
        if (t > 1.9 && !bowed) { bowed = true; j.call(); cues?.play('call', cat, { loop: false, volume: 0.6 }); }
      }
      j.update(dt);
      return t >= 2.5;
    },
    stay: stayWith(ctx, { at: j.group.position, actors: [j], cheer: (n) => { if (n % 2) j.call(); else j.act('juggle'); }, voice: 'chime', lift: 1.8, dist: 3.6, height: 1.6 }),
    dispose() { j.dispose(); },
  };
}

let registered = false;
export function registerFairActs() {
  if (registered) return;
  registered = true;
  registerActor('fair-juggler', makeJuggler);
  registerActor('fair-gull', makeGull);
  registerStepFx('fair-pins', pins);
  registerStepFx('fair-glints', glints);
  registerStepFx('fair-rail', rail);
  registerStepFx('fair-slide', slide);
  registerEnding('fair-show', showEnding);
}
