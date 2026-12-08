// =============================================================================
// PLACE JOBS, THE FAIRGROUND: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerFairActs() is called once, from fair.js.
// The juggler (the people kit's figure in its juggling pose, three pins in the air; the fair's own juggler is hidden while he stands in), the gull on the gallery,
// the pins lying in the grass, the pin on the gallery and its tumble down the slide, and the show at the finish. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerActor, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { createCritterActor, createPersonActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { RAIL_PIN, SLIDE, MAT, PIN1, PIN2 } from './fairdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const itemOf = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.items?.list?.find?.((it) => it.id === id) ?? null;
const heldNow = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.mouth?.held?.id === id;
const PIN_SCALE = 3.2; // a juggling pin, 0.5 m: it must read from the other end of the midway
const unlit = (/** @type {import('three').Object3D} */ root) => root.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
function freeTree(/** @type {import('three').Object3D} */ root) {
  root.parent?.remove(root);
  root.traverse((/** @type {JobNode} */ o) => { o.geometry?.dispose?.(); for (const m of o.material ? /** @type {import('three').Material[]} */ ([]).concat(o.material) : []) m.dispose?.(); });
}
function pinMesh(scale = PIN_SCALE) {
  const m = /** @type {import('three').Group} */ (buildItemMesh('pin'));
  m.scale.multiplyScalar(scale / 2.4); // (the item mesh is already drawn at 2.4)
  unlit(m);
  return m;
}

// ---- the fair's own juggler steps aside ----------------------------------------------------------------------------------
// He practises behind the east tents (the fair's show moves him and his three balls every frame, so he cannot be adopted): for the job's walk his figure and balls are hidden.
const HIDDEN = new Map(); // object -> its visible flag before it was hidden (only for HIDDEN_SCENE: a walk in another scene starts afresh)
let HIDDEN_SCENE = /** @type {import('three').Scene | null} */ (null);
function hideReal(/** @type {import('three').Scene | null} */ scene) {
  if (HIDDEN_SCENE !== scene) { HIDDEN.clear(); HIDDEN_SCENE = scene; }
  const found = /** @type {import('three').Object3D[]} */ ([]);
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

// Dressed so that he cannot be mistaken for a visitor from the far end of the midway: a tall man in a red top, blue trousers and a yellow bobble hat.
const JUGGLER_DRESS = { sex: 'm', height: 2.1, top: { kind: 'tshirt', color: 0xe2433a }, bottom: { kind: 'trousers', color: 0x2f5fd0 }, hat: { kind: 'bobble', color: 0xffe04a } };

// ---- the juggler ----------------------------------------------------------------------------------------------------------
// opts: at, yaw, pins (how many are in the air, 0 to 3, default 1). Acts: 'juggle' (the pose, the pins), faceTo/show (stops juggling, turns to a point and looks at it),
// walkTo (a point, with `via` points on the way, `append` to go on after the walk he is already on, and `then` a point to turn to and wave at on arrival), call (waves both arms), lookAt (the head only).
export function makeJuggler(/** @type {JobActorCtx} */ actorCtx, opts = /** @type {import('../../types/jobs.js').PlaceActorOpts} */ ({})) {
  const base = createPersonActor(actorCtx, { kind: 'adult', at: opts.at, yaw: opts.yaw ?? 0, dress: JUGGLER_DRESS });
  const scene = actorCtx?.scene ?? null;
  let want = opts.pins ?? 1, on = true, t = 0, hid = 0, retry = 0, between = false, swap = 0, flip = 0;
  base.group.name = 'fair-juggler-actor';
  base.act('juggle');
  hid = hideReal(scene);
  const pins = /** @type {import('three').Object3D[]} */ ([]);
  for (let i = 0; i < 3; i++) { const p = pinMesh(); p.visible = false; base.group.add(p); pins.push(p); }
  let queue = /** @type {import('../../types/jobs.js').JobPoint[]} */ ([]), then = /** @type {import('../../types/jobs.js').JobPoint | null} */ (null);
  const reduced = !!actorCtx?.reducedMotion;
  const actor = {
    ...base,
    group: base.group,
    setPins(/** @type {number} */ n) { want = Math.max(0, Math.min(3, n)); },
    // 'between': he looks from one lost pin to the other, a hand up each time (two pins are lost); any other act ends it
    act(/** @type {string} */ a) { if (a === 'between') { between = true; swap = 0; } else { between = false; if (a === 'juggle') { on = true; base.act('juggle'); } else base.act(a); } },
    faceTo(/** @type {JobPoint} */ p) { if (!p) return; on = false; base.act('stand'); base.faceTo(p); base.lookAt({ x: p.x, y: p.y ?? 1.2, z: p.z }); },
    walkTo(/** @type {WalkTarget} */ p, speed = 3.2) {
      on = false; base.act('stand');
      const was = p.append ? queue.length : 0; // `append`: if he is still on his way somewhere, he finishes that walk first (never a shortcut through a stall)
      queue = [...(p.append ? queue : []), ...(p.via ?? []), { x: p.x, z: p.z }];
      then = p.then ?? null;
      if (!was) base.walkTo(queue[0], Math.max(speed, 2.2));
    },
    update(/** @type {number} */ dt) {
      t += dt;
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
          else if (then) { actor.faceTo(then); base.call(); then = null; }
        }
      }
      for (let i = 0; i < 3; i++) {
        const p = pins[i];
        p.visible = on && i < want;
        if (!p.visible) continue;
        const a = (reduced ? 0.6 : t * 5.5) + (i * Math.PI * 2) / Math.max(1, want);
        p.position.set(Math.sin(a) * 0.4, 1.4 + Math.abs(Math.cos(a)) * 0.6, -0.4);
        p.rotation.set(reduced ? 0.3 : a * 1.5, 0, reduced ? 0.4 : a);
      }
    },
    dispose() {
      for (const p of pins) { base.group.remove(p); freeTree(p); }
      base.dispose();
      showReal();
    },
  };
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
/** @typedef {{ k: import('../../types/jobs.js').JobKit; }} GlintsState */
/** @type {import('../../types/jobs.js').StepFx<GlintsState>} */
const glints = {
  enter(/** @type {JobKit} */ k) {
    const at = [PIN1, PIN2].map((p) => atGround(k, p, 0.2));
    at.forEach((q, n) => k.sparkle.show(`glint${n}`, q));
    k.cast?.actors?.get('juggler')?.act?.('between');
    return { k };
  },
  exit(f) { f.k.sparkle.hide?.('glint0'); f.k.sparkle.hide?.('glint1'); f.k.cast?.actors?.get('juggler')?.act?.('stand'); },
};
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; list: { p: import('../../types/jobs.js').JobPoint; m: import('three').Group; shown: boolean; }[]; }} PinsState */
/** @type {import('../../types/jobs.js').StepFx<PinsState>} */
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
    return { k, h, list };
  },
  update(f) {
    const found = f.h.s?.found;
    if (!found) return; // the search has not started its books yet
    f.list.forEach((e, /** @type {number} */ n) => {
      if (found.has(n)) { e.m.visible = false; return; }
      if (!e.shown) { e.shown = true; f.k.sparkle.show(`item${n}`, atGround(f.k, e.p, 0.2)); }
    });
  },
  exit(f) { for (const e of f.list) freeTree(e.m); },
};

// The last pin lies on the gallery floor beside the landing, glinting, turning a little, with the gull beside it.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; m: import('three').Group; t: number; }} RailState */
/** @type {import('../../types/jobs.js').StepFx<RailState>} */
const rail = {
  enter(/** @type {JobKit} */ k) {
    const m = pinMesh(3);
    m.rotation.z = Math.PI / 2;
    m.position.set(RAIL_PIN.x, RAIL_PIN.y, RAIL_PIN.z);
    k.scene.add(m);
    return { k, m, t: 0 };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    if (!f.k.reduced) f.m.rotation.y += dt * 1.2;
  },
  exit(f) { freeTree(f.m); },
};

// The pin tumbles down the slide (turning as it goes) and lands on the mat; until it lands it is not on the ground to pick up. Reduced motion: it is simply there.
// A pin already in her mouth (a resumed walk) is left alone.
const TUMBLE = 2.6;
/** @typedef {{ k: import('../../types/jobs.js').JobKit; step: import('../../types/jobs.js').JobStep; h: import('../../types/jobs.js').StepHandle; t: number; armed: boolean; landed: boolean; m: import('three').Group; }} SlideState */
/** @type {import('../../types/jobs.js').StepFx<SlideState>} */
const slide = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    return { k, step, h, t: 0, armed: false, landed: false, m: pinMesh(3) };
  },
  update(f, /** @type {number} */ dt) {
    const { k, h } = f;
    f.t += dt;
    const it = itemOf(k, h.itemId);
    if (!f.armed && it) {
      f.armed = true;
      if (heldNow(k, h.itemId) || k.reduced) { f.landed = true; f.m.visible = false; return; }
      it.onGround = false; // not there to pick up yet
      /** @type {NonNullable<typeof it.mesh>} */ (it.mesh).visible = false;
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
  exit(f) { freeTree(f.m); },
};

// ---- the finish scene -----------------------------------------------------------------------------------------------------
// The juggler, back in the field with all three pins, puts on the show: they fly, a chime and a cheer, and he waves. Reduced motion: he stands with the pins held still.
function showEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues } = ctx;
  const cat = session.cat.position;
  const j = ctx.cast?.adopt?.('juggler') ?? makeJuggler(ctx.actorCtx, { at: { x: cat.x - 1.4, z: cat.z - 0.6 }, yaw: 0, pins: 3 });
  session.carry?.items?.take?.('fair-pin'); // the pin she brought is the juggler's again
  j.faceTo(cat);
  j.act('juggle');
  j.setPins(3);
  let t = 0, cheered = false, bowed = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!reduced) {
        if (t > 0.3 && !cheered) { cheered = true; cues?.play('chime', cat, { loop: false }); cues?.play('call', cat, { loop: false, volume: 0.7 }); }
        if (t > 1.9 && !bowed) { bowed = true; j.setPins(0); j.call(); cues?.play('call', cat, { loop: false, volume: 0.6 }); }
      }
      j.update(dt);
      return t >= 2.5;
    },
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
