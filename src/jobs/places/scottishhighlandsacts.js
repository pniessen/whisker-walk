// =============================================================================
// PLACE JOBS, SCOTTISH HIGHLANDS: ACTORS AND FINISH SCENES (lazy jobs chunk only). registerScottishhighlandsActs() is called once, from scottishhighlands.js.
// The heron (the life's own drawing; the life's still heron is hidden while the job's one walks), the two peat blocks and the bobbin of wick (carried things with their own shapes),
// and the two finishes. No text anywhere; nothing is hunted, scared or fed. Reduced motion: no bob.
// =============================================================================
import { registerActor } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { THREE, litMaterial, phrase } from '../tools.js';
import { drawHeron, jobHeron } from '../../world/scottishhighlandslife.js';
import { PEAT_DROP, BOBBIN_DROP } from './scottishhighlandsdata.js';
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').XZ} XZ */

const TURN = 4; // rad/s
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + 2 * Math.PI : a - Math.PI; };

// ---- the heron: stands where it is put, walks where the follow mover tells it, faces the way it goes and lifts its neck when it calls ----
function makeHeron(/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts) {
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const bird = drawHeron(mat);
  const group = new THREE.Group();
  group.name = 'scottishhighlands-heron';
  group.userData.noMerge = true;
  for (const w of bird.wings) w.visible = false;
  group.add(bird.root);
  const at = opts.at ?? { x: 0, z: 0 };
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
  group.position.set(at.x ?? 0, ground(at.x ?? 0, at.z ?? 0), at.z ?? 0);
  group.rotation.y = (opts.yaw ?? 0) + Math.PI; // the drawing faces +z at yaw 0; the job's yaw is the cat models' (-z)
  ctx?.scene?.add(group);
  jobHeron.on = true;
  const reduced = !!ctx?.reducedMotion;
  let dest = /** @type {XZ | null} */ (null), speed = 1.2, callT = 0, goalYaw = /** @type {number | null} */ (null), done = false;
  const actor = {
    group, voice: 'call',
    lookAt(/** @type {XZ | null} */ p) { if (p) actor.faceTo(p); },
    faceTo(/** @type {XZ | null} */ p) { if (p) goalYaw = Math.atan2(p.x - group.position.x, p.z - group.position.z); },
    walkTo(/** @type {XZ} */ p, sp = 1.2) { dest = { x: p.x, z: p.z }; speed = sp; },
    sit() { dest = null; },
    call() { callT = 0.9; },
    act(/** @type {string} */ a) { if (a === 'call') actor.call(); },
    update(/** @type {number} */ dt) {
      if (done) return;
      callT = Math.max(0, callT - dt);
      const p = group.position;
      if (dest) {
        const d = Math.hypot(dest.x - p.x, dest.z - p.z), most = speed * dt;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; dest = null; } else {
          p.x += ((dest.x - p.x) / d) * most; p.z += ((dest.z - p.z) / d) * most;
          goalYaw = Math.atan2(dest.x - p.x, dest.z - p.z);
        }
      }
      if (goalYaw !== null) {
        const dy = wrap(goalYaw - group.rotation.y), most = TURN * dt;
        if (Math.abs(dy) <= most) { group.rotation.y = goalYaw; goalYaw = null; } else group.rotation.y += Math.sign(dy) * most;
      }
      bird.neck.rotation.x = callT > 0 && !reduced ? -0.5 * Math.sin((1 - callT / 0.9) * Math.PI) : 0;
      p.y = ground(p.x, p.z);
    },
    dispose() {
      if (done) return;
      done = true; jobHeron.on = false;
      group.parent?.remove(group);
      group.traverse((o) => { /** @type {import('three').Mesh} */ (o).geometry?.dispose?.(); });
      mat.dispose();
    },
  };
  return actor;
}

// ---- the carried things: a block of dark peat, and a wooden bobbin wound with pale wick ----
const solid = (/** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ hex) => new THREE.Mesh(geo, litMaterial(hex, { flatShading: true }));
/** An upright closed prism of `n` sides (4 makes a box), `rx` by `rz` to its corners. The jobs chunk is only handed a few of three's classes (JOB_THREE in game/walk.js), and the ready-made shapes are not among them. */
function prism(/** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ h, /** @type {number} */ n) {
  const at = (/** @type {number} */ i, /** @type {number} */ y) => { const a = (i + 0.5) / n * Math.PI * 2; return [Math.sin(a) * rx, y, Math.cos(a) * rz]; };
  const v = [];
  for (let i = 0; i < n; i++) {
    const a = at(i, -h / 2), b = at(i + 1, -h / 2), c = at(i + 1, h / 2), d = at(i, h / 2);
    v.push(...a, ...b, ...c, ...a, ...c, ...d, 0, h / 2, 0, ...d, ...c, 0, -h / 2, 0, ...b, ...a);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
  geo.computeVertexNormals();
  return geo;
}
const block = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => prism(w * Math.SQRT1_2, d * Math.SQRT1_2, h, 4);
function peatMesh() {
  const g = new THREE.Group();
  g.add(solid(block(0.34, 0.16, 0.22), 0x4a3426));
  const lid = block(0.3, 0.04, 0.18);
  lid.translate(0, 0.1, 0); // the top turf sits on the block, inside the group
  g.add(solid(lid, 0x6b4c34));
  return g;
}
function bobbinMesh() {
  const g = new THREE.Group();
  g.add(solid(prism(0.075, 0.075, 0.14, 10), 0xf2ead4));
  for (const y of [-0.09, 0.09]) {
    const end = solid(prism(0.11, 0.11, 0.04, 10), 0xa9713f);
    end.position.y = y;
    g.add(end);
  }
  return g;
}

/** A cast member that lays a job's carried thing down with its own shape and name; the carry steps then pick up that same item. */
function carried(/** @type {string} */ id, /** @type {'parcel' | 'pin'} */ kind, /** @type {() => string} */ label, /** @type {() => import('three').Group} */ draw) {
  return (/** @type {JobActorCtx} */ _ctx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) => {
    const items = /** @type {Required<NonNullable<NonNullable<import('../../types/jobs.js').JobSession['carry']>['items']>> | undefined} */ (k?.session?.carry?.items);
    const at = opts.at ?? { x: 0, z: 0 };
    if (!items?.addHidden) return null;
    const made = items.addHidden({ id, kind, x: at.x ?? 0, z: at.z ?? 0, label: label(), mesh: items.list?.some((it) => it.id === id) ? undefined : draw() });
    if (made?.mesh) items.placeAt(id, at.x ?? 0, at.z ?? 0);
    return {
      group: { position: { x: at.x ?? 0, y: 0, z: at.z ?? 0 } },
      update() {},
      dispose() { if (items.list?.some((it) => it.id === id && it.onGround)) items.take(id); },
    };
  };
}
// ---- the finishes: a sparkle over the spot, a chime, then a soft call ----
function ending(/** @type {string} */ name, /** @type {XZ} */ spot, /** @type {number} */ len) {
  return (/** @type {EndingCtx} */ ctx) => {
    const { session, cues, sparkle } = ctx;
    let t = 0, sounded = false;
    return {
      update(/** @type {number} */ dt) {
        t += dt;
        sparkle?.show(name, { x: spot.x, y: 1, z: spot.z });
        if (!sounded && t > 0.4) {
          sounded = true;
          cues?.play('chime', session.cat.position, { loop: false, volume: 0.6 });
          cues?.play('call', spot, { loop: false, volume: 0.4 });
        }
        return t >= len;
      },
      dispose() { sparkle?.hide(name); },
    };
  };
}

let registered = false;
export function registerScottishhighlandsActs() {
  if (registered) return;
  registered = true;
  registerActor('scottishhighlands-heron', makeHeron);
  for (let n = 1; n <= 2; n++) registerActor(`scottishhighlands-peat${n}`, carried(`scottishhighlands-peat${n}`, 'parcel', () => phrase('job.item.peat'), peatMesh));
  registerActor('scottishhighlands-bobbin', carried('scottishhighlands-bobbin', 'pin', () => phrase('job.item.bobbin'), bobbinMesh));
  registerEnding('scottishhighlands-peat', ending('scottishhighlands-peat', PEAT_DROP, 2.2));
  registerEnding('scottishhighlands-heron', ending('scottishhighlands-heron', BOBBIN_DROP, 2.2));
}
