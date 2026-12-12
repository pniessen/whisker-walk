// =============================================================================
// PLACE JOBS: WHOEVER WAS HELPED STAYS (owner, play-testing 2026-12-10: the mother vanished the moment she had her kitten). Lazy jobs chunk only.
// An ending that returns `stay: stayWith(ctx, {...})` is never taken down at the job's end: live.js holds a camera shot on it (any key skips), then keeps it ticking until
// the walk ends. stayWith gives the shot, the small rising hearts, a cheer every few seconds and the idle life of the characters. Nothing collides and nothing is paid:
// she can walk right up. Reduced motion: no cheers, and the hearts stand still. No text anywhere.
// =============================================================================
import { THREE } from './tools.js';
import { createCueSounds } from './cuesound.js';
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../types/jobs.js').EndingCtx} EndingCtx */

export const SCENE_SECONDS = 5, STILL_SECONDS = 3;
const HEART_PINK = 0xff5f93, HEARTS = 5, RISE = 0.7, LIFE = 2.2, NEAR = 4;
const SHOT_GRACE = 0.6; // the key she was still pressing as she arrived does not skip the shot
const SWING = 1.9; // the shot stands this far (rad) round from the line to her cat, so her own cat is never in front of them

function heartGeometry(/** @type {number} */ r) {
  const pts = /** @type {[number, number][]} */ ([]);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, s = Math.sin(a); pts.push([r * s * s * s, (r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16]); }
  const pos = new Float32Array(pts.length * 9);
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; pos.set([0, 0, 0, p[0], p[1], 0, q[0], q[1], 0], i * 9); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return g;
}

// Small hearts that rise from at() and fade (reduced motion: three that simply hang there). -> { burst(), update(dt), dispose() }
export function buildHearts(/** @type {import('three').Scene | undefined} */ scene, /** @type {() => JobPoint} */ at, { reduced = false, camera = /** @type {{ position: JobPoint } | null | undefined} */ (null), size = 0.1 } = {}) {
  const group = new THREE.Group();
  group.name = 'job-hearts';
  group.userData.noMerge = true;
  const geometry = heartGeometry(size);
  const list = Array.from({ length: reduced ? 3 : HEARTS }, (_, i) => {
    const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: HEART_PINK, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.userData.noMerge = true; m.userData.noCast = true; m.castShadow = false; m.visible = false;
    group.add(m);
    return { m, age: -9, i }; // -9: not showing
  });
  scene?.add?.(group);
  const place = (/** @type {typeof list[number]} */ h) => {
    const p = at(), u = h.age / LIFE, side = (h.i - (list.length - 1) / 2) * 0.17;
    h.m.position.set(p.x + side * Math.cos(h.i * 2.3), (p.y ?? 0) + (reduced ? 0.12 * (h.i % 2) : RISE * u), p.z + side * Math.sin(h.i * 2.3));
    const eye = camera?.position;
    if (eye) h.m.rotation.y = Math.atan2(eye.x - h.m.position.x, eye.z - h.m.position.z);
    h.m.material.opacity = reduced ? 0.9 : Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, u))) * 1.6);
    h.m.visible = u >= 0;
  };
  return {
    burst() { for (const h of list) { h.age = reduced ? LIFE * 0.5 : -h.i * 0.25; place(h); } },
    update(/** @type {number} */ dt) {
      for (const h of list) {
        if (h.age <= -9) continue;
        if (!reduced) h.age += dt;
        if (h.age >= LIFE) { h.age = -9; h.m.visible = false; continue; }
        place(h);
      }
    },
    dispose() { scene?.remove?.(group); group.parent?.remove(group); geometry.dispose(); for (const h of list) h.m.material.dispose(); },
  };
}

/**
 * @typedef {{ update?: (dt: number) => void, call?: () => void, faceTo?: (p: JobPoint) => void, dispose?: () => void }} Stayer
 * @typedef {{ at: { x: number, y?: number, z: number }, actors?: (Stayer | null | undefined)[], tick?: (dt: number, t: number) => void, cheer?: (n: number) => void,
 *   hold?: () => void, settle?: () => void, every?: number, hearts?: () => JobPoint, lift?: number, size?: number, dist?: number, height?: number, view?: { x: number, z: number },
 *   voice?: string, purr?: boolean, seconds?: number, folk?: boolean }} StayOpts
 */
// The direction from `at` to where the shot stands: round from the line to her cat.
export function viewFrom(/** @type {{ x: number, z: number }} */ at, /** @type {{ x: number, z: number } | null | undefined} */ cat, swing = SWING) {
  let x = (cat?.x ?? at.x) - at.x, z = (cat?.z ?? at.z + 1) - at.z;
  if (Math.hypot(x, z) < 0.2) { x = 0; z = 1; }
  const d = Math.hypot(x, z), c = Math.cos(swing), s = Math.sin(swing);
  return { x: (x * c - z * s) / d, z: (x * s + z * c) / d };
}

// The world's meshes: the characters, hearts and other job things (userData.noMerge) are not walls.
function walls(/** @type {import('three').Object3D} */ o, /** @type {import('three').Object3D[]} */ out) {
  if (o.visible === false || o.userData?.noMerge) return out;
  if (/** @type {import('three').Mesh} */ (o).isMesh) out.push(o);
  for (const c of o.children) walls(c, out);
  return out;
}
const SWINGS = [SWING, -SWING, 1.2, -1.2, 2.5, -2.5];
// The side the shot stands on: the first whose line to them is open (in the Gorge a rock face can be where the camera would go). Looked for once, at the job's end.
export function shotView(/** @type {EndingCtx} */ ctx, /** @type {{ x: number, y?: number, z: number }} */ at, { dist = 2.8, height = 1.3 } = {}) {
  const cat = ctx.session?.cat?.position, first = viewFrom(at, cat);
  if (!THREE.Raycaster || !ctx.scene?.children?.length || !(/** @type {{ camera?: unknown }} */ (/** @type {unknown} */ (ctx)).camera)) return first;
  try {
    const y = at.y ?? (ctx.groundY ? ctx.groundY(at.x, at.z) : 0), meshes = walls(ctx.scene, []);
    for (const swing of SWINGS) {
      const v = viewFrom(at, cat, swing);
      const from = new THREE.Vector3(at.x + v.x * 0.7, y + 0.35, at.z + v.z * 0.7), to = new THREE.Vector3(at.x + v.x * dist, y + height, at.z + v.z * dist);
      const far = from.distanceTo(to);
      if (!new THREE.Raycaster(from, to.sub(from).normalize(), 0, far + 0.3).intersectObjects(meshes, false).length) return v;
    }
  } catch { /* a mesh that cannot be ray-cast: take the usual side */ }
  return first;
}

// at: where they are (y: the ground there unless given). actors: updated every frame after the job (the ending's own update ticks them during the shot).
// tick: the ending's own per-frame life, after the job. cheer(n): every `every` seconds (default: the actors call in turn). hold(): re-assert a world hold the job's end let go.
// settle(): once, at the job's end: give back what must not wait for the walk's end.
export function stayWith(/** @type {EndingCtx} */ ctx, /** @type {StayOpts} */ o) {
  const reduced = !!ctx.reduced, at = o.at;
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => (ctx.groundY ? ctx.groundY(x, z) : 0);
  const focus = { x: at.x, y: at.y ?? ground(at.x, at.z), z: at.z };
  const view = o.view ?? shotView(ctx, at, o);
  const dist = o.dist ?? 2.8, ex = focus.x + view.x * dist, ez = focus.z + view.z * dist;
  const shot = { x: ex, y: Math.max(focus.y + (o.height ?? 1.3), at.y === undefined ? ground(ex, ez) + 0.7 : -Infinity), z: ez, lookX: focus.x, lookY: focus.y + 0.25, lookZ: focus.z };
  const heartsAt = o.hearts ?? (() => ({ x: focus.x, y: focus.y + (o.lift ?? 0.7), z: focus.z }));
  const actors = /** @type {Stayer[]} */ ((o.actors ?? []).filter(Boolean));
  const camera = /** @type {{ camera?: { position: JobPoint } }} */ (/** @type {unknown} */ (ctx)).camera;
  const audio = /** @type {{ audio?: { purr?: (s: number) => void } & Parameters<typeof createCueSounds>[0] }} */ (/** @type {unknown} */ (ctx)).audio;
  const every = o.every ?? 6;
  let hearts = /** @type {ReturnType<typeof buildHearts> | null} */ (null), cues = /** @type {ReturnType<typeof createCueSounds> | null} */ (null);
  let t = 0, due = 0.8, n = 0, gone = false, her = /** @type {JobPoint | null} */ (null);
  const near = (/** @type {number} */ m) => !her || Math.hypot(her.x - focus.x, her.z - focus.z) <= m;
  const api = {
    focus, view, shot, reduced,
    // The held shot on the helped ones, or null: never in a split screen, on a walk that shows no glimpses, or without a camera and a page.
    // glimpse: createGlimpseLive, handed in by the job runner so this chunk does not pull its own.
    hold(/** @type {{ camera?: import('three').Camera | null, hudRoot?: HTMLElement, split?: boolean, skipGlimpse?: boolean }} */ job, /** @type {{ glimpseHold?: boolean }} */ session, /** @type {typeof import('./glimpselive.js').createGlimpseLive} */ glimpse, /** @type {() => void} */ onDone) {
      if (job.split || job.skipGlimpse || !job.camera || !job.hudRoot) return null;
      return glimpse({ camera: job.camera, hudRoot: job.hudRoot, caption: false, stops: [shot, shot, shot, shot], reduced, total: api.seconds, still: api.seconds, hold: 0, grace: SHOT_GRACE, session, onDone }); // (hold 0: the shot lasts the scene's own seconds, as on main)
    },
    // The job's last step is over: settle, then everyone is carried (ticking) until the walk ends. held: what the ending adopted, moved out of the job's cast.
    carry(/** @type {{ dispose?: () => void }} */ ending, /** @type {{ dispose?: () => void }[]} */ held, /** @type {unknown} */ eye, /** @type {((where: string, err: unknown) => void) | undefined} */ note) {
      api.settle();
      return keeperOf(ending, api, held, eye, note);
    },
    // a purr, only while her cat is close enough to hear it (the walk's purr has no distance of its own)
    purr() { if (!gone && near(NEAR + 2)) audio?.purr?.(3); },
    seconds: reduced ? STILL_SECONDS : o.seconds ?? SCENE_SECONDS,
    // the hearts and their sound (during the shot too); the cheer only after it, because a call can stop a walk the ending is playing
    fx(/** @type {number} */ dt, /** @type {JobPoint | null | undefined} */ cat, calls = false) {
      if (gone) return;
      t += dt;
      if (cat) her = cat;
      hearts ??= buildHearts(ctx.scene, heartsAt, { reduced, camera, size: o.size });
      if (t >= due) {
        due = t + (reduced ? 1e9 : every);
        hearts.burst();
        const close = n === 0 || near(NEAR);
        if (!reduced && calls) { if (o.cheer) o.cheer(n); else if (actors.length) actors[n % actors.length].call?.(); }
        if (o.purr) api.purr();
        if (o.voice && close) { cues ??= createCueSounds(audio); cues.play(o.voice, focus, { loop: false, volume: 0.5 }); }
        n += 1;
      }
      hearts.update(dt);
      if (cat) cues?.update(cat, 0);
    },
    // the rest of the walk
    idle(/** @type {number} */ dt, /** @type {JobPoint | null | undefined} */ cat) {
      if (gone) return;
      o.hold?.();
      if (o.folk) ctx.session?.areaData?.jobFlags?.borrowFolk?.(); // the Seaside's own people stay away while the job's are here
      for (const a of actors) a.update?.(dt);
      o.tick?.(dt, t);
      api.fx(dt, cat, true);
    },
    settle() { o.settle?.(); },
    dispose() {
      if (gone) return;
      gone = true; hearts?.dispose(); cues?.dispose();
      if (!o.folk) return;
      for (const a of actors) a.dispose?.();
      ctx.session?.areaData?.jobFlags?.restoreFolk?.(); // and the beach's own people are back
    },
  };
  return api;
}

// A finished job's life after its last step. take(crowd): handed on (jobs/notice.js) before the job is disposed, the job's people factory going with them;
// drop(): the job is disposed, and what was not handed on goes with it.
function keeperOf(/** @type {{ dispose?: () => void }} */ ending, /** @type {{ idle: (dt: number, cat: JobPoint | null | undefined) => void, dispose: () => void }} */ stay, /** @type {{ dispose?: () => void }[]} */ held, /** @type {unknown} */ camera, /** @type {((where: string, err: unknown) => void) | undefined} */ note) {
  let people = /** @type {{ update: () => void, dispose?: () => void } | null} */ (null), gone = false;
  const safe = (/** @type {() => void} */ f) => { try { f(); } catch (err) { note?.('job', err); } };
  const dispose = () => {
    if (gone) return;
    gone = true;
    safe(() => ending.dispose?.());
    safe(() => stay.dispose());
    for (const a of held.splice(0)) safe(() => a.dispose?.());
    safe(() => people?.dispose?.());
  };
  const keeper = {
    update(/** @type {number} */ dt, /** @type {JobPoint | null | undefined} */ cat) {
      if (gone) return;
      try { stay.idle(dt, cat); if (people && camera) people.update(); } catch (err) { note?.('job', err); dispose(); }
    },
    dispose,
    take(/** @type {typeof people} */ crowd) {
      if (gone || people) return null;
      people = crowd ?? { update() {} };
      return keeper;
    },
    drop() { if (!people) dispose(); },
  };
  return keeper;
}
