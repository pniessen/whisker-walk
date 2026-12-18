// The marks the map remembers: a lantern per finished story, a ribbon per finished job, the kitten she brought home, a flag
// where everything is done. Read from the save and never written to it. One mesh (and the lanterns' glass in the windows'
// material, so it lights with them), rebuilt only when what is remembered changes.
// Today's look only: a map style (the board) lays its places out its own way, so there it adds nothing.
import { BufferGeometry, Mesh, MeshLambertMaterial } from 'three';
import { Soup } from '../soup.js';
import { CLAN_COLOURS } from '../../clancast.js';
import { CATALOG } from '../../progression.js';
import { HAYLOFT } from '../../placestory/mochi/next.js';
import { placeStatus } from './status.js';
import { MEMORY_ANGLES, RIBBON_CAP, freeSpots, kitten, lantern, placeFlag, ribbonRail } from './figures.js';

/** @typedef {import('../features.js').Model} Model */
/** @typedef {import('../../types/save.js').State} State */
/** @typedef {{ kind: 'flag' | 'lantern' | 'kitten' | 'ribbons', colour?: string | null, coat?: number, n?: number }} Mark */

export const MARK_SCALE = 1.45; // bigger, so they read at the map's usual distance (as the landmarks are)
const KITTEN_COAT = /** @type {Record<string, number>} */ ({ woods: 0x9a8f86, farm: 0xf4e2c0 });

/** Is there a kitten to remember here? The Woods: the lost one she carried home. The Farm: Mochi has done her Hayloft. */
function kittenAt(/** @type {State} */ state, /** @type {string} */ place) {
  if (place === 'woods') return !!state?.jobs?.done?.['woods-kitten'];
  const mochi = /** @type {{ done?: number, flags?: number } | undefined} */ (state?.placeStories?.mochi);
  return place === 'farm' && (!!mochi?.done || ((mochi?.flags ?? 0) & HAYLOFT.done) !== 0);
}

/**
 * What one place remembers for this save, the most telling first (a crowded plaza loses the last). Pure.
 * @param {State} state @param {Parameters<typeof placeStatus>[1]} catalog @param {Model['stops'][number]} stop @returns {Mark[]}
 */
export function marksFor(state, catalog, stop) {
  if (!stop.open) return [];
  const s = placeStatus(state, catalog, stop);
  /** @type {Mark[]} */
  const out = [];
  const mine = state?.clanPick?.mine;
  if (s.complete) out.push({ kind: 'flag', colour: mine && Object.hasOwn(CLAN_COLOURS, mine) ? CLAN_COLOURS[/** @type {keyof typeof CLAN_COLOURS} */ (mine)] : null });
  if (s.story === 'done') out.push({ kind: 'lantern' });
  if (kittenAt(state, stop.id)) out.push({ kind: 'kitten', coat: KITTEN_COAT[stop.id] });
  if (s.jobsDone > 0) out.push({ kind: 'ribbons', n: Math.min(RIBBON_CAP, s.jobsDone) });
  return out;
}

/**
 * Every mark and the spot it stands on.
 * @param {Model} model @param {State} state @param {Parameters<typeof placeStatus>[1]} catalog
 */
export function layOut(model, state, catalog) {
  return model.stops.flatMap((stop) => {
    const marks = marksFor(state, catalog, stop);
    if (!marks.length) return [];
    const spots = freeSpots(stop, model.links, MEMORY_ANGLES);
    return marks.slice(0, spots.length).map((m, i) => ({ ...m, place: stop.id, ...spots[i] }));
  });
}

/** Scale the points from `i0` on about a mark's foot. */
function enlarge(/** @type {number[]} */ p, /** @type {number} */ i0, /** @type {{ x: number, y: number, z: number }} */ at) {
  for (let i = i0; i < p.length; i += 3) { p[i] = at.x + (p[i] - at.x) * MARK_SCALE; p[i + 1] = at.y + (p[i + 1] - at.y) * MARK_SCALE; p[i + 2] = at.z + (p[i + 2] - at.z) * MARK_SCALE; }
}

/** The marks as geometry: everything, and the lanterns' glass apart. @param {ReturnType<typeof layOut>} list */
export function drawMarks(list) {
  const soup = new Soup(), glow = new Soup();
  for (const m of list) {
    const from = soup.p.length, lit = glow.p.length;
    if (m.kind === 'flag') placeFlag(soup, m.x, m.y, m.z, m.colour ?? null, m.a < 0 ? -1 : 1);
    else if (m.kind === 'lantern') lantern(soup, glow, m.x, m.y, m.z);
    else if (m.kind === 'kitten') kitten(soup, m.x, m.y, m.z, /** @type {number} */ (m.coat));
    else ribbonRail(soup, m.x, m.y, m.z, /** @type {number} */ (m.n));
    enlarge(soup.p, from, m); enlarge(glow.p, lit, m);
  }
  return { soup, glow };
}

/**
 * @param {import('../features.js').FeatureCtx} ctx
 * @param {{ catalog?: Parameters<typeof placeStatus>[1] }} [o] the game's own catalog; a test may hand in another
 * @returns {import('../features.js').Feature}
 */
export function createMemory(ctx, { catalog = CATALOG } = {}) {
  const api = ctx.scene;
  if (!api || api.style) return {};
  const mat = new MeshLambertMaterial({ vertexColors: true });
  const body = new Mesh(new BufferGeometry(), mat), glass = new Mesh(new BufferGeometry(), api.glowMat);
  body.name = 'map:memory'; glass.name = 'map:memory-glow';
  body.visible = glass.visible = false;
  api.add(body); api.add(glass);
  let drawn = '';
  /** @param {Mesh} mesh @param {Soup} soup */
  const pour = (mesh, soup) => {
    mesh.geometry.dispose();
    mesh.geometry = soup.tris ? soup.geometry() : new BufferGeometry();
    mesh.visible = soup.tris > 0;
  };
  return {
    update(model, state) {
      if (!model || !state) return;
      const list = layOut(model, state, catalog);
      const sig = JSON.stringify(list);
      if (sig === drawn) return;
      drawn = sig;
      const { soup, glow } = drawMarks(list);
      pour(body, soup); pour(glass, glow);
    },
    dispose() {
      api.remove(body); api.remove(glass);
      body.geometry.dispose(); glass.geometry.dispose(); mat.dispose(); // (glowMat is the picture's own)
    },
  };
}
