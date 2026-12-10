// The map invites: ONE cat waiting at the place the home screen's "next thing" points to (nextjob/pointer.js), a bird circling
// the new place she could open (nextplace.js), and a quiet paw sign at up to two more places with something to do. Nothing at a
// place where everything is done; with jobs off, only the bird. They replace the gold gem, and are put away when the map is
// zoomed far out. The waving and circling are paced, rest after a minute with no hand on the map, and never run under reduced
// motion. Read from the save and never written to it.
// Today's look only: a map style (the board) lays its places out its own way, so there it adds nothing and the gem stays.
import { BufferGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import { Soup } from '../soup.js';
import { CATALOG } from '../../progression.js';
import { jobsOn } from '../../jobs/jobflag.js';
import { placeStatus } from './status.js';
import { layOut } from './memory.js';
import { ARM_AT, bird, frontSpot, pawSign, waitingCat } from './figures.js';

/** @typedef {import('../features.js').Model} Model */
/** @typedef {import('../../types/save.js').State} State */
/** @typedef {Pick<typeof import('../../nextjob/pointer.js'), 'nextOpen' | 'placesNow'>} Pointer */

export const QUIET_MAX = 2;
export const FAR_AT = 0.7; // zoomed out past this (camera.js zoomT) they are put away
export const CALM_S = 60;
const CAT_SCALE = 1.15, BIRD_SCALE = 1.8;
const ORBIT_R = 5, ORBIT_UP = 11, ORBIT_SPEED = 0.9; // over the landmark
const BIRD_REST = 0.5; // where on its round it hangs when it is still (to the front)
const ARM_REST = -0.35;
const WAVE_EVERY = 4, WAVE_FOR = 1.6; // she waves, then sits

/**
 * Who gets which invitation. Pure.
 * @param {Model} model @param {State} state
 * @param {{ pointer: Pointer | null, jobs?: boolean, catalog?: typeof CATALOG }} o
 * @returns {{ cat: string | null, bird: string | null, quiet: string[] }}
 */
export function invitesFor(model, state, { pointer, jobs = jobsOn(), catalog = CATALOG }) {
  const done = (/** @type {Model['stops'][number]} */ s) => placeStatus(state, catalog, s).complete;
  const fresh = model.stops.find((s) => s.next);
  /** @type {{ cat: string | null, bird: string | null, quiet: string[] }} */
  const out = { cat: null, bird: fresh && !done(fresh) ? fresh.id : null, quiet: [] };
  // (during the unfinished guided lesson the home screen points at no job: neither does the map)
  if (!jobs || !pointer || /** @type {{ tutorial?: { first?: string } }} */ (state).tutorial?.first === 'part') return out;
  const waits = (/** @type {string} */ id) => { const s = model.stops.find((x) => x.id === id); return !!s && s.open && !done(s); };
  const here = state.area ?? null;
  const next = pointer.nextOpen(state, catalog, here);
  if (next && waits(next.place)) out.cat = next.place;
  const rank = (/** @type {ReturnType<Pointer['placesNow']>[number]} */ p) => (p.story?.begun ? 0 : p.done > 0 && p.open.length ? 1 : 2);
  out.quiet = pointer.placesNow(state, catalog, here)
    .filter((p) => (p.story || p.open.length) && p.place !== out.cat && p.place !== out.bird && waits(p.place))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, QUIET_MAX).map((p) => p.place);
  return out;
}

/** The figures, made once: the cat (and its paw), the bird (and its wings), the signs' one mesh. */
function makeFigures() {
  const mat = new MeshLambertMaterial({ vertexColors: true });
  const mesh = (/** @type {Soup} */ s) => new Mesh(s.geometry(), mat);
  const body = new Soup(), arm = new Soup();
  waitingCat(body, arm);
  const cat = new Group(), paw = mesh(arm);
  paw.position.set(ARM_AT[0], ARM_AT[1], ARM_AT[2]);
  paw.rotation.z = ARM_REST;
  cat.add(mesh(body), paw);
  cat.scale.setScalar(CAT_SCALE);
  const trunk = new Soup(), r = new Soup(), l = new Soup();
  bird(trunk, r, l);
  const flyer = new Group(), right = mesh(r), left = mesh(l);
  flyer.add(mesh(trunk), right, left);
  flyer.scale.setScalar(BIRD_SCALE);
  const signs = new Mesh(new BufferGeometry(), mat);
  cat.name = 'map:waiting-cat'; flyer.name = 'map:bird'; signs.name = 'map:signs';
  cat.visible = flyer.visible = signs.visible = false;
  return { mat, cat, paw, flyer, right, left, signs };
}

/**
 * @param {import('../features.js').FeatureCtx} ctx
 * @param {{ loadPointer?: () => Promise<Pointer>, catalog?: typeof CATALOG }} [o]
 * @returns {import('../features.js').Feature}
 */
export function createInvite(ctx, { loadPointer = () => import('../../nextjob/pointer.js'), catalog = CATALOG } = {}) {
  const api = ctx.scene;
  if (!api || api.style) return {};
  const f = makeFigures();
  api.add(f.cat); api.add(f.flyer); api.add(f.signs);
  api.setCue(false); // (the waiting cat and the bird say it now)

  /** @type {Pointer | null} */ let pointer = null;
  /** @type {Model | null} */ let model = null;
  /** @type {State | null} */ let state = null;
  let asked = false, gone = false, far = false;
  let has = { cat: false, bird: false, signs: false };
  const home = { x: 0, y: 0, z: 0 }; // the middle of the bird's round
  let touched = -1; // the time of the last hand on the map (-1: take the next tick's)
  let last = -Infinity, posed = false; // posed: something is away from its rest

  const show = () => {
    f.cat.visible = has.cat && !far; f.flyer.visible = has.bird && !far; f.signs.visible = has.signs && !far;
  };
  /** The bird at angle a of its round, its head the way it goes; the wings and the waving paw. */
  const pose = (/** @type {number} */ a, /** @type {number} */ flap, /** @type {number} */ wave) => {
    f.flyer.position.set(home.x + Math.sin(a) * ORBIT_R, home.y, home.z + Math.cos(a) * ORBIT_R);
    f.flyer.rotation.y = a;
    f.right.rotation.x = -flap; f.left.rotation.x = flap;
    f.paw.rotation.z = wave;
  };
  const rest = () => { posed = false; pose(BIRD_REST, 0.15, ARM_REST); };

  function place() {
    if (!model || !state) return;
    const who = invitesFor(model, state, { pointer, catalog });
    const marks = layOut(model, state, catalog);
    const front = (/** @type {string} */ id) => {
      const stop = /** @type {Model['stops'][number]} */ (/** @type {Model} */ (model).stops.find((x) => x.id === id));
      return frontSpot(stop, /** @type {Model} */ (model).links, marks.filter((m) => m.place === id).map((m) => m.a));
    };
    has = { cat: !!who.cat, bird: !!who.bird, signs: who.quiet.length > 0 };
    if (who.cat) { const at = front(who.cat); f.cat.position.set(at.x, at.y, at.z); }
    if (who.bird) { const s = /** @type {NonNullable<ReturnType<typeof api.anchorOf>>} */ (api.anchorOf(who.bird)); home.x = s.x; home.y = s.h + ORBIT_UP; home.z = s.z; }
    const soup = new Soup();
    for (const id of who.quiet) { const at = front(id); pawSign(soup, at.x, at.y, at.z); }
    f.signs.geometry.dispose();
    f.signs.geometry = soup.tris ? soup.geometry() : new BufferGeometry();
    far = api.cam.zoomT > FAR_AT;
    rest();
    show();
  }
  rest();
  // any hand wakes them: a tap on a place or a key, not only the camera gestures that reach intents()
  const wake = () => { touched = -1; };
  const WAKERS = ['pointerdown', 'keydown'];
  for (const k of WAKERS) ctx.root?.addEventListener?.(k, wake);

  return {
    update(nextModel, nextState) {
      if (!nextModel || !nextState) return;
      model = nextModel; state = nextState;
      touched = -1;
      place();
      if (asked || !jobsOn()) return;
      asked = true;
      loadPointer().then((m) => { if (gone) return; pointer = m; place(); ctx.redraw(); }, () => { asked = false; }); // (a failed fetch is tried again)
    },
    tick(_dt, t) {
      let moved = false;
      const nowFar = api.cam.zoomT > FAR_AT;
      if (nowFar !== far) { far = nowFar; show(); moved = true; }
      if (touched < 0) touched = t;
      if (far || !(has.cat || has.bird)) return moved;
      if (ctx.reduced() || t - touched > CALM_S) { if (!posed) return moved; rest(); return true; }
      if (t - last < (ctx.lite ? 0.066 : 0.033) && t >= last) return moved;
      last = t;
      const inWave = t % WAVE_EVERY < WAVE_FOR;
      const waving = has.cat && (inWave || f.paw.rotation.z !== ARM_REST);
      if (!has.bird && !waving) return moved;
      pose(has.bird ? t * ORBIT_SPEED : BIRD_REST, has.bird ? Math.sin(t * 9) * 0.55 : 0.15, inWave ? ARM_REST - Math.sin((t % WAVE_EVERY) / WAVE_FOR * Math.PI * 4) * 0.4 : ARM_REST);
      posed = true;
      return true;
    },
    intents(list) { if (list.length) touched = -1; },
    attach() { touched = -1; },
    dispose() {
      gone = true;
      for (const k of WAKERS) ctx.root?.removeEventListener?.(k, wake);
      api.remove(f.cat); api.remove(f.flyer); api.remove(f.signs);
      f.cat.traverse((o) => { /** @type {Mesh} */ (o).geometry?.dispose(); });
      f.flyer.traverse((o) => { /** @type {Mesh} */ (o).geometry?.dispose(); });
      f.signs.geometry.dispose(); f.mat.dispose();
      api.setCue(true);
    },
  };
}
