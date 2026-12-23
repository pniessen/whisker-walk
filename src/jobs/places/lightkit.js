// =============================================================================
// PLACE JOBS, THE LIGHT KIT (lazy place chunk only; never imported by the jobs core). One builder gives a world three jobs with it in an hour
// (docs/light-jobs.md): the world writes its spots and a few plain lines, and the kit makes the recipes, the props, the finishes and the words' hooks.
//   carryJob   listen (a cat calls), carry (pick up the big item under a column of light), carry (back to the cat, who beckons)
//   findJob    listen (a cat calls), search (three big tokens, a column of light on each), reach (back to the cat, who beckons)
//   rhythmJob  listen (a cat calls), repeat (three coloured pads light in an order; she steps on them in the same order)
// Shared props: 'light-token' (a big still thing to find: opts.look picks the shape, opts.color its colour) and 'light-pad' (a flat coloured
// stepping pad). Every finish is the same gentle one: a twinkle where it ended, a chime and the asking cat's call. No text anywhere but the
// premise and the finish; no timer, no way to fail, nothing hunted, scared or fed.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { registerJobText } from '../jobtext.js';
import { THREE, phrase } from '../tools.js';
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
const clay = (/** @type {number} */ c, glow = 0.18) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: c, emissiveIntensity: glow });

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
  shell: (/** @type {import('three').Group} */ g, /** @type {number} */ c) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.5, 9, 1, true), clay(c)); m.rotation.x = Math.PI / 2.4; m.position.y = 0.2; g.add(m); const lip = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 12), clay(c, 0.3)); lip.position.set(0, 0.22, 0.2); g.add(lip); },
  apple: (/** @type {import('three').Group} */ g, /** @type {number} */ c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 9), clay(c)); m.position.y = 0.3; g.add(m); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 5), clay(0x5a3b1e, 0)); s.position.y = 0.66; g.add(s); const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), clay(0x4f9a3a)); leaf.scale.set(1.4, 0.3, 0.7); leaf.position.set(0.1, 0.66, 0); g.add(leaf); },
  bead: (/** @type {import('three').Group} */ g, /** @type {number} */ c) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.12, 8, 14), clay(c, 0.35)); m.position.y = 0.4; g.add(m); },
  flower: (/** @type {import('three').Group} */ g, /** @type {number} */ c) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), clay(0x4f9a3a, 0)); s.position.y = 0.25; g.add(s); for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 5), clay(c, 0.3)); const a = (k / 5) * Math.PI * 2; p.scale.set(1, 0.4, 1); p.position.set(Math.cos(a) * 0.15, 0.55, Math.sin(a) * 0.15); g.add(p); } const mid = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 5), clay(0xffe14a, 0.4)); mid.position.y = 0.57; g.add(mid); },
};
const token = stillPiece('light-token', (g, o) => { const look = /** @type {keyof typeof LOOKS} */ (o.look && o.look in LOOKS ? o.look : 'bead'); LOOKS[look](g, o.color ?? 0xffd23d); });
const pad = stillPiece('light-pad', (g, o) => {
  const c = o.color ?? 0xffd23d;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.08, 20), clay(c, 0.45)); disc.position.y = 0.04; g.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.06, 6, 24), clay(0xf6efe0, 0.2)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.08; g.add(rim);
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

let registered = false;
function registerKit() {
  if (registered) return;
  registered = true;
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
  registerJobText({ [premise]: () => phrase(premise), [finish]: () => phrase(finish) });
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
 * @param {{ place: string, short: string, icon: string, asker: Asker, itemKind: string, itemAt: XZ, thing: string, askSight: string }} o
 */
export function carryJob(o) {
  const a = o.asker, item = `${o.place}-${o.short}`;
  return Object.freeze({
    ...head(o.place, o.short, a.at), icon: o.icon, cast: [askerCast(a)], glimpse: [view(a.at), view(o.itemAt, -4, 6)],
    steps: [
      askStep(a, o.itemAt, o.askSight),
      {
        kind: 'carry', item, itemKind: o.itemKind, itemAt: at2(o.itemAt), grab: true, where: { x: o.itemAt.x, z: o.itemAt.z, r: ITEM_R },
        handoff: { sight: `A big ${o.thing} lies under a column of light`, at: at2(o.itemAt), shaft: at2(o.itemAt), sound: 'chime' },
        beacon: { sight: `a big ${o.thing} bobbing under a column of light`, at: at2(o.itemAt), spot: [{ ...at2(o.itemAt), h: 5 }] },
        notice: { x: o.itemAt.x, y: 0.3, z: o.itemAt.z }, state: `the ${o.thing} is in her mouth`, stamp: '✨',
        kidSays: `Go to the ${o.thing} and {act} to pick it up.`, fx: ['big', 'spot', 'clearzone'],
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
    ...head(o.place, o.short, a.at), icon: o.icon, glimpse: [view(a.at), view(o.area, 0, 9)],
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
    ...head(o.place, o.short, o.mid), icon: o.icon, glimpse: [view(a.at), view(o.mid, 0, 7)],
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
    ],
  });
}
