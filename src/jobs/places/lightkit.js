// =============================================================================
// PLACE JOBS, THE LIGHT KIT (lazy place chunk only; never imported by the jobs core). One builder gives a world three jobs with it in an hour
// (docs/light-jobs.md): the world writes its spots and a few plain lines, and the kit makes the recipes, the props, the finishes and the words' hooks.
//   carryJob   listen (a cat calls), carry (pick up the big item under a column of light), carry (back to the cat, who beckons)
//   findJob    listen (a cat calls), search (three big tokens, a column of light on each), reach (back to the cat, who beckons)
//   rhythmJob  listen (a cat calls), repeat (three coloured pads light in an order; she steps on them in the same order), reach (back to the cat)
// Shared props: 'light-token' (a big still thing to find: opts.look picks the shape, opts.color its colour) and 'light-pad' (a flat coloured
// stepping pad). Every finish is the same gentle one: a twinkle where it ended, a chime and the asking cat's call. No text anywhere but the
// premise and the finish; no timer, no way to fail, nothing hunted, scared or fed.
// =============================================================================
import { buildActor, registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { THREE, litMaterial } from '../tools.js';
import { ballGeo, boxGeo, buildItemMesh, prismGeo } from '../itemmeshes.js';
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {{ eyes: string, base: number, belly: number, accent: number, scale: number, stripes?: boolean }} Coat */
/** @typedef {{ who: string, name: string, coat: Coat, at: XZ, faces: XZ }} Asker */

export const ASK_R = 2.2; // how near the asking cat she stands to hear it (and to hand a thing back)
export const ITEM_R = 1.2; // how near the item she stands to pick it up
export const PAD_COLORS = Object.freeze([0x3de0d0, 0xffd23d, 0xff5fa8]); // the three colours the copy-the-order rounds use everywhere (river.js)

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
export const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat models face -z
const disposeGroup = (/** @type {import('three').Group} */ group) => { group.parent?.remove(group); group.traverse((/** @type {import('three').Object3D} */ o) => { const m = /** @type {import('three').Mesh} */ (o); m.geometry?.dispose?.(); const mat = /** @type {import('three').Material | undefined} */ (m.material); mat?.dispose?.(); }); };
const clay = (/** @type {number} */ c, glow = 0.18) => /** @type {import('three').Material} */ (litMaterial(c, { roughness: 0.8, emissive: c, emissiveIntensity: glow }));
/** One mesh of the job shapes (itemmeshes.js; the walk hands jobs only a few three.js members, test/jobsseams.test.js item 9). @param {import('three').BufferGeometry} geo @param {number} c @param {number[]} p @param {number[]} [s] */
const piece = (geo, c, p, s = [1, 1, 1], glow = 0.18) => { const m = new THREE.Mesh(geo, clay(c, glow)); m.position.set(p[0], p[1], p[2]); m.scale.set(s[0], s[1], s[2]); return m; };

// ---- the props ---------------------------------------------------------------------------------------------------------
/** A thing that stands where it is put. @param {string} name @param {(g: import('three').Group, o: PlaceOpts) => void} draw */
function stillPiece(name, draw) {
  return (/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts) => {
    const group = new THREE.Group(), at = opts.at ?? { x: 0, z: 0 };
    group.name = name;
    group.userData.noMerge = true;
    draw(group, opts);
    group.position.set(at.x ?? 0, ctx?.groundY ? ctx.groundY(at.x ?? 0, at.z ?? 0) : 0, at.z ?? 0);
    group.rotation.y = opts.yaw ?? 0;
    ctx?.scene?.add(group);
    let done = false;
    return { group, voice: 'call', lookAt() {}, faceTo() {}, walkTo() {}, sit() {}, call() {}, act() {}, update() {}, dispose() { if (done) return; done = true; disposeGroup(group); } };
  };
}

/** The shapes a token can take: each is big (about half a metre), so a young reader sees it from far off. */
const LOOKS = {
  shell: (/** @type {import('three').Group} */ g, /** @type {number} */ c) => { g.add(piece(ballGeo(0.36), c, [0, 0.16, 0], [1, 0.42, 0.85])); for (let k = -2; k <= 2; k++) { const r = piece(boxGeo(0.05, 0.05, 0.62), c, [k * 0.12, 0.3, 0], [1, 1, 1], 0.32); r.rotation.y = k * 0.28; g.add(r); } },
  apple: (/** @type {import('three').Group} */ g, /** @type {number} */ c) => { g.add(piece(ballGeo(0.3), c, [0, 0.3, 0])); g.add(piece(boxGeo(0.05, 0.18, 0.05), 0x5a3b1e, [0, 0.66, 0], [1, 1, 1], 0)); g.add(piece(ballGeo(0.09), 0x4f9a3a, [0.1, 0.66, 0], [1.4, 0.3, 0.7])); },
  bead: (/** @type {import('three').Group} */ g, /** @type {number} */ c) => { g.add(piece(prismGeo(6, 0.32, 0.36), c, [0, 0.4, 0], [1, 1, 1], 0.35)); },
  flower: (/** @type {import('three').Group} */ g, /** @type {number} */ c) => { g.add(piece(boxGeo(0.05, 0.5, 0.05), 0x4f9a3a, [0, 0.25, 0], [1, 1, 1], 0)); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.add(piece(ballGeo(0.13), c, [Math.cos(a) * 0.15, 0.55, Math.sin(a) * 0.15], [1, 0.4, 1], 0.3)); } g.add(piece(ballGeo(0.08), 0xffe14a, [0, 0.57, 0], [1, 1, 1], 0.4)); },
};
const token = stillPiece('light-token', (g, o) => { const look = /** @type {keyof typeof LOOKS} */ (o.look && o.look in LOOKS ? o.look : 'bead'); LOOKS[look](g, o.color ?? 0xffd23d); });
const pad = stillPiece('light-pad', (g, o) => {
  const c = o.color ?? 0xffd23d;
  g.add(piece(prismGeo(20, 0.9, 0.14), 0xf6efe0, [0, 0.07, 0], [1, 1, 1], 0.2)); // the pale rim, under the coloured disc
  g.add(piece(prismGeo(20, 0.74, 0.2), c, [0, 0.1, 0], [1, 1, 1], 0.6));
});

// ---- step effect: a found token goes (its column goes with it, by the 'spot' fx) --------------------------------------------------
/** @type {import('../../types/jobs.js').StepFx<{ h: StepHandle }>} */
const foundFx = {
  enter(/** @type {JobKit} */ _k, _step, /** @type {StepHandle} */ h) { return { h }; },
  update(f) {
    const found = /** @type {{ found?: Set<number> } | undefined} */ (f.h.s)?.found;
    if (!found) return;
    for (const n of found) { const a = f.h.actors.get(`find${n + 1}`); if (a?.group) a.group.visible = false; }
  },
};

/** A finish: a twinkle where the job ended, a chime for her and the asking cat's call, about two seconds. */
function ending(/** @type {string} */ name, /** @type {XZ} */ spot) {
  return function make(/** @type {EndingCtx} */ ctx) {
    const { session, cues, sparkle } = ctx;
    let t = 0, sounded = false;
    return {
      update(/** @type {number} */ dt) {
        t += dt;
        sparkle.show(name, { x: spot.x, y: 1, z: spot.z });
        if (!sounded && t > 0.4) { sounded = true; cues?.play('chime', session.cat.position, { loop: false, volume: 0.6 }); cues?.play('call', spot, { loop: false, volume: 0.4 }); }
        return t >= 2.2;
      },
      dispose() { sparkle.hide(name); },
    };
  };
}

// ---- the scene before the job: the asking cat, the thing itself and where it goes, all standing there to be seen ----------------------
const BIGGER = 2.4; // the carried thing, as large as the 'big' step effect makes it
/** A pale slim column of light (a prism). @param {number} h @param {number} c */
const column = (h, c) => piece(prismGeo(8, 0.16, h), c, [0, h / 2, 0], [1, 1, 1], 0.9);
/** A flat pale mat on the ground: an empty spot waiting for something. @param {number} r */
const mat = (r) => { const g = new THREE.Group(); g.add(piece(prismGeo(24, r, 0.04), 0xf6efe0, [0, 0.02, 0], [1, 1, 1], 0.5)); g.add(piece(prismGeo(24, r * 0.78, 0.06), 0xffe9a8, [0, 0.03, 0], [1, 1, 1], 0.7)); return g; };
/** The trouble of a light job: the cat who asks (looking at her), the big lit thing, and an empty spot where it goes. opts: asker (cast spec), props, spot, spotR. @param {JobActorCtx} ctx @param {PlaceOpts} opts */
function scene(ctx, opts) {
  const o = /** @type {{ asker: import('../../types/jobs.js').JobActorSpec, props: import('../../types/jobs.js').JobActorSpec[], spot: XZ, spotR?: number }} */ (/** @type {unknown} */ (opts));
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
  /** @type {{ w: import('three').Object3D, m: import('three').Object3D }[]} */ const faces = [];
  const group = new THREE.Group();
  group.name = 'light-scene';
  group.userData.noMerge = true;
  /** @type {{ dispose?: () => void, update?: (dt: number) => void }[]} */ const parts = [];
  const asker = /** @type {{ lookAt?: (p: { x: number, y: number, z: number }) => void, act?: (v: string) => void } | null} */ (buildActor(o.asker, ctx));
  if (asker) parts.push(/** @type {never} */ (asker));
  for (const p of o.props) {
    const pt = /** @type {XZ} */ (p.at);
    if (p.type === 'item') {
      const m = buildItemMesh(String(p.itemKind));
      if (!m) continue;
      const w = new THREE.Group();
      m.scale.setScalar(Number(p.big) || BIGGER);
      w.add(m, column(5, 0xfff2b0));
      if (p.big) faces.push({ w, m }); // a flat kite or flag turns its face to her (update, below)
      w.position.set(pt.x, ground(pt.x, pt.z), pt.z);
      group.add(w);
    } else {
      const a = buildActor(p, ctx);
      if (a) parts.push(/** @type {never} */ (a));
      if (p.type === 'light-token') { const c = column(3.2, 0xfff2b0); c.position.set(pt.x, ground(pt.x, pt.z), pt.z); group.add(c); }
    }
  }
  const spot = mat(o.spotR ?? 1.1);
  spot.position.set(o.spot.x, ground(o.spot.x, o.spot.z), o.spot.z);
  group.add(spot);
  ctx?.scene?.add(group);
  let done = false;
  return {
    group, voice: 'call', lookAt() {}, faceTo() {}, walkTo() {}, sit() {}, call() {}, light() {},
    act(/** @type {string} */ v) { asker?.act?.(v); },
    update(/** @type {number} */ dt, /** @type {{ x: number, y?: number, z: number } | undefined} */ cat) {
      if (cat) for (const f of faces) f.m.rotation.y = Math.atan2(cat.x - f.w.position.x, cat.z - f.w.position.z);
      if (cat) asker?.lookAt?.({ x: cat.x, y: (cat.y ?? 0) + 0.4, z: cat.z });
      parts.forEach((a) => a.update?.(dt));
    },
    dispose() { if (done) return; done = true; parts.forEach((a) => a.dispose?.()); disposeGroup(group); },
  };
}
/** The trouble spec every light job carries (and no critter beside it). @param {Asker} a @param {object[]} props @param {XZ} spot */
/** A spot a short step in front of the asking cat (an empty place, where the thing will come back to her). @param {Asker} a */
const beside = (a) => { const dx = a.faces.x - a.at.x, dz = a.faces.z - a.at.z, d = Math.hypot(dx, dz) || 1; return { x: a.at.x + (dx / d) * 1.8, z: a.at.z + (dz / d) * 1.8 }; };
const troubleOf = (/** @type {Asker} */ a, /** @type {object[]} */ props, /** @type {XZ} */ spot) => Object.freeze({ type: 'light-scene', asker: askerCast(a), props, spot: at2(spot) });

let registered = false;
function registerKit() {
  if (registered) return;
  registered = true;
  registerActor('light-scene', scene);
  registerActor('light-token', token);
  registerActor('light-pad', pad);
  registerStepFx('light-found', foundFx);
}

// ---- the recipe builders ---------------------------------------------------------------------------------------------------------
/** The cast spec of the cat who asks (the built-in 'cat' actor, facing the place the job goes). @param {Asker} a */
export const askerCast = (a) => ({ type: 'cat', who: a.who, name: a.name, coat: a.coat, scale: 1.2, at: at2(a.at), yaw: yawFacing(a.at, a.faces) });

/** The job's id, its words' keys (`<place>.job.<short>.premise` / `.finish`, written in <place>jobs.js) and its finish. */
function head(/** @type {string} */ place, /** @type {string} */ short, /** @type {XZ} */ endAt) {
  registerKit();
  const id = `${place}-${short}`, premise = `${place}.job.${short}.premise`, finish = `${place}.job.${short}.finish`;
  // The premise and finish hooks are the world's own (registerJobText in places/<id>.js, ids written out: test/clanphrases.test.js reads them).
  registerEnding(id, ending(id, endAt));
  return { id, place, noticeStill: 0.6, premise, finish, ending: id };
}
const view = (/** @type {XZ} */ p, dx = 4, dz = 6) => ({ x: p.x + dx, y: 2.8, z: p.z + dz, lookX: p.x, lookY: 0.5, lookZ: p.z });

/** Step 1 of every light job: she walks to the cat, who calls; a column of light already stands where the job goes. @param {Asker} a @param {XZ} next @param {string} sight */
function askStep(a, next, sight) {
  return {
    kind: 'listen', where: { x: a.at.x, z: a.at.z, r: ASK_R },
    handoff: { sight, at: at2(a.at), sound: 'call', shaft: at2(next), actor: { who: a.who, act: 'call' } },
    beacon: { sight: `twinkles on ${a.name}, calling to her`, at: at2(a.at), actor: { who: a.who, act: 'look' } },
    notice: { x: a.at.x, y: 0.8, z: a.at.z }, state: `she is beside ${a.name}`, stamp: '🐱',
    kidSays: `Walk to ${a.name}. The cat is calling.`, fx: ['callring', 'clearzone'],
  };
}
/** The last step of a carry or a find: back to the cat, who turns to her and calls (the 'beckon' column and rings). @param {Asker} a @param {object} more */
function backStep(a, more) {
  return {
    where: { x: a.at.x, z: a.at.z, r: ASK_R },
    handoff: { sight: `${a.name} stands up and calls, pale rings spreading from the cat`, at: at2(a.at), sound: 'call', actor: { who: a.who, act: 'call' } },
    beacon: { sight: `a column of light on ${a.name}, who turns to her and calls`, at: at2(a.at), beckon: a.who, actor: { who: a.who, act: 'look' } },
    notice: { x: a.at.x, y: 0.8, z: a.at.z }, stamp: '🎉', fx: ['beckon', 'clearzone'], ...more,
  };
}

/**
 * Carry a big thing back to the cat who asks.
 * @param {{ place: string, short: string, icon: string, asker: Asker, itemKind: string, itemAt: XZ, thing: string, askSight: string, big?: number }} o
 */
export function carryJob(o) {
  const a = o.asker, item = `${o.place}-${o.short}`;
  return Object.freeze({
    ...head(o.place, o.short, a.at), icon: o.icon, noCritter: true, trouble: troubleOf(a, [{ type: 'item', itemKind: o.itemKind, at: at2(o.itemAt), big: o.big }], beside(a)), cast: [askerCast(a)], glimpse: [view(a.at), view(o.itemAt, -4, 6)],
    steps: [
      askStep(a, o.itemAt, o.askSight),
      {
        kind: 'carry', item, itemKind: o.itemKind, itemAt: at2(o.itemAt), grab: true, where: { x: o.itemAt.x, z: o.itemAt.z, r: ITEM_R },
        handoff: { sight: `A big ${o.thing} lies under a column of light`, at: at2(o.itemAt), shaft: at2(o.itemAt), sound: 'chime' },
        beacon: { sight: `a big ${o.thing} bobbing under a column of light`, at: at2(o.itemAt), spot: [{ ...at2(o.itemAt), h: 5 }] },
        notice: { x: o.itemAt.x, y: 0.3, z: o.itemAt.z }, state: `the ${o.thing} is in her mouth`, stamp: '✨',
        kidSays: `Go to the ${o.thing} and {act} to pick it up.`, fx: ['big', 'spot', 'clearzone'], ...(o.big ? { big: o.big } : {}),
      },
      { kind: 'carry', item, itemKind: o.itemKind, itemAt: at2(o.itemAt), autoDrop: true, ...backStep(a, { state: `the ${o.thing} is back with ${a.name}`, kidSays: `Carry the ${o.thing} back to ${a.name}.` }) },
    ],
  });
}

/**
 * Find three big tokens near the cat who asks, then go back to it.
 * @param {{ place: string, short: string, icon: string, asker: Asker, items: XZ[], area: { x: number, z: number, r: number }, look: string, color: number, things: string, askSight: string }} o
 */
export function findJob(o) {
  const a = o.asker;
  return Object.freeze({
    ...head(o.place, o.short, a.at), icon: o.icon, noCritter: true, trouble: troubleOf(a, o.items.map((p, i) => ({ type: 'light-token', look: o.look, color: o.color, at: at2(p), yaw: i })), beside(a)), glimpse: [view(a.at), view(o.area, 0, 9)],
    cast: [askerCast(a), ...o.items.map((p, i) => ({ type: 'light-token', who: `find${i + 1}`, look: o.look, color: o.color, at: at2(p), yaw: i }))],
    steps: [
      askStep(a, o.items[0], o.askSight),
      {
        kind: 'search', where: { ...o.area }, items: o.items.map(at2),
        handoff: { sight: `Three big ${o.things} lie about, a column of light on each`, at: at2(o.items[0]), sound: 'chime' },
        beacon: { sight: `a column of light on each ${o.things.replace(/s$/, '')} still to find`, at: at2(o.items[0]) },
        notice: { x: o.items[0].x, y: 0.3, z: o.items[0].z }, state: `she has found the three ${o.things}`, stamp: '🔍',
        kidSays: `Walk up to each of the three ${o.things}.`, fx: ['light-found', 'spot', 'clearzone'],
      },
      { kind: 'reach', retry: at2(o.items[o.items.length - 1]), ...backStep(a, { state: `she is back with ${a.name}`, kidSays: `Go back to ${a.name}.` }) },
    ],
  });
}

/**
 * Copy the order: three coloured pads light one at a time; she steps on them in the same order.
 * @param {{ place: string, short: string, icon: string, asker: Asker, pads: XZ[], mid: XZ, order: number[], askSight: string }} o
 */
export function rhythmJob(o) {
  const a = o.asker;
  return Object.freeze({
    ...head(o.place, o.short, o.mid), icon: o.icon, noCritter: true, trouble: troubleOf(a, o.pads.map((p, i) => ({ type: 'light-pad', color: PAD_COLORS[i], at: at2(p), yaw: 0 })), beside(a)), glimpse: [view(a.at), view(o.mid, 0, 7)],
    cast: [askerCast(a), ...o.pads.map((p, i) => ({ type: 'light-pad', who: `pad${i + 1}`, color: PAD_COLORS[i], at: at2(p), yaw: 0 }))],
    steps: [
      askStep(a, o.mid, o.askSight),
      {
        kind: 'repeat', colors: PAD_COLORS.slice(), where: { x: o.mid.x, z: o.mid.z, r: 5 }, order: o.order.slice(), points: o.pads.map(at2),
        handoff: { sight: 'Columns of light on three coloured pads light one at a time', at: at2(o.mid), sound: 'chime' },
        beacon: { sight: 'twinkles over the pads while they show their order with columns of light', at: at2(o.mid) },
        notice: { x: o.mid.x, y: 0.5, z: o.mid.z }, state: 'she has stepped on the pads in order', stamp: '🎵',
        kidSays: 'Step on the pads in the order they lit up.', fx: ['clearzone'],
      },
      { kind: 'reach', retry: at2(o.mid), ...backStep(a, { state: `she is back with ${a.name}`, kidSays: `Go back to ${a.name}.` }) },
    ],
  });
}
