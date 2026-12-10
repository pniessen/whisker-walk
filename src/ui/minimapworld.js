// The corner map's world layer: land, water, paths, rock, trees and cave mouths, drawn on the map's canvas in metres
// (split out of minimap.js; it only draws, and reads nothing but the layer buildMapLayer made).
import { toMap, compassLetters, BADGE_R } from './minimapmath.js';

/** @typedef {NonNullable<ReturnType<typeof import('./minimap.js').buildMapLayer>>} MapLayer */
/** @typedef {{ cx: number, cz: number, heading: number, mode: string, radiusM: number, radiusPx: number }} MapView */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number } | null | undefined} MapEdge */

export const CREAM = '#f4efe4';
const CAT = '#d8572a';
const WATER = '#86bcdc';
const PATH = 'rgba(250,244,228,0.85)';
const BLOCK = 'rgba(70,60,52,0.45)';
const TREE = 'rgba(46,88,42,0.55)';
// The Gorge's rock (masses, lips, roofed caves and dens) and its raised ledges.
const ROCK_TONES = /** @type {Record<string, string>} */ (Object.freeze({ rock: 'rgba(92,86,80,0.55)', ledge: 'rgba(214,198,170,0.85)' }));
// A cave's mouth: a small dark arch, upright on the map whichever way it turns.
const CAVE_MOUTH = '#3a3028';
const ARCH_R = 4;

// The world shapes are drawn in metres through one transform that matches
// toMap exactly: north mode is a plain scale (x right, z down); turn mode
// adds a rotation by the heading, so the camera's forward points up.
/** @param {CanvasRenderingContext2D} ctx @param {MapLayer | null | undefined} layer @param {boolean} hasIslands @param {MapView} view @param {number} c */
export function drawWorld(ctx, layer, hasIslands, view, c) {
  if (!layer) return;
  const s = view.radiusPx / view.radiusM;
  ctx.translate(c, c);
  if (view.mode === 'turn') ctx.rotate(view.heading);
  ctx.scale(s, s);
  ctx.translate(-view.cx, -view.cz);

  const e = layer.edge;
  if (e) {
    // The ground tone is laid over cream so every area stays soft and the
    // marks on top keep their contrast; beyond the edge stays plain cream.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = layer.ground;
    ctx.fillRect(e.minX, e.minZ, e.maxX - e.minX, e.maxZ - e.minZ);
    ctx.globalAlpha = 1;
  }
  drawRock(ctx, layer, e);
  drawPaths(ctx, layer);
  ctx.fillStyle = WATER;
  for (const w of layer.water) {
    if (w.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(w.x, w.z, w.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(w.minX, w.minZ, w.maxX - w.minX, w.maxZ - w.minZ);
    }
  }
  // Islands are land, so they are filled exactly as the land is (cream,
  // then the ground tone at half strength), after all the water so a lake
  // reads with its island in it, and before the decks so a bridge lands on
  // it. Clipped to the map's edge, past which the land stays plain cream,
  // and with the paths drawn again over them, clipped to the islands, so a
  // path across an island is not lost under its land (Polish 3).
  if (hasIslands) {
    ctx.save();
    if (e) {
      ctx.beginPath();
      ctx.rect(e.minX, e.minZ, e.maxX - e.minX, e.maxZ - e.minZ);
      ctx.clip();
    }
    for (const w of layer.water) {
      for (const i of w.islands ?? []) {
        ctx.beginPath();
        ctx.arc(i.x, i.z, i.r, 0, Math.PI * 2);
        ctx.fillStyle = CREAM;
        ctx.fill();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = layer.ground;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.beginPath();
    for (const w of layer.water) {
      for (const i of w.islands ?? []) {
        ctx.moveTo(i.x + i.r, i.z);
        ctx.arc(i.x, i.z, i.r, 0, Math.PI * 2);
      }
    }
    ctx.clip();
    drawPaths(ctx, layer);
    ctx.restore();
  }
  // Decks go on after all the water, in the path tone, so a crossing reads
  // as a way over. A strip deck (a diagonal bridge) is a rotated rectangle,
  // drawn like a path strip: local +y along it.
  ctx.fillStyle = PATH;
  for (const w of layer.water) {
    for (const d of w.decks ?? []) {
      if (d.kind !== 'strip') {
        ctx.fillRect(d.minX, d.minZ, d.maxX - d.minX, d.maxZ - d.minZ);
        continue;
      }
      const len = Math.hypot(d.x2 - d.x1, d.z2 - d.z1);
      ctx.save();
      ctx.translate((d.x1 + d.x2) / 2, (d.z1 + d.z2) / 2);
      ctx.rotate(Math.atan2(-(d.x2 - d.x1), d.z2 - d.z1));
      ctx.fillRect(-d.halfW, -len / 2, d.halfW * 2, len);
      ctx.restore();
    }
  }
  // Every crown in one path and one fill: the Woods' seventy trees cost the
  // map one fill call per paint.
  const trees = layer.trees ?? [];
  if (trees.length) {
    ctx.fillStyle = TREE;
    ctx.beginPath();
    for (const t of trees) {
      ctx.moveTo(t.x + t.r, t.z);
      ctx.arc(t.x, t.z, t.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.fillStyle = BLOCK;
  for (const b of layer.blocks) {
    ctx.beginPath();
    ctx.arc(b.x, b.z, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The rock runs past the map's edge (the Gorge's rims go to 62 m), so it is
// clipped to the edge, past which the map stays plain cream.
/** @param {CanvasRenderingContext2D} ctx @param {MapLayer} layer @param {MapEdge} e */
function drawRock(ctx, layer, e) {
  const rock = /** @type {import('../types/ui-map.js').MapLayer} */ (layer).rock ?? [];
  if (!rock.length) return;
  ctx.save();
  if (e) {
    ctx.beginPath();
    ctx.rect(e.minX, e.minZ, e.maxX - e.minX, e.maxZ - e.minZ);
    ctx.clip();
  }
  for (const r of rock) {
    ctx.fillStyle = ROCK_TONES[/** @type {keyof typeof ROCK_TONES} */ (r.tone)] ?? ROCK_TONES.rock;
    ctx.fillRect(r.minX, r.minZ, r.maxX - r.minX, r.maxZ - r.minZ);
  }
  ctx.restore();
}

// Each cave mouth on the map's face, as an upright arch 8 px wide, over the
// world and under the markers. One that is off the face is left off: a
// mouth is a place, not a direction.
/** @param {CanvasRenderingContext2D} ctx @param {MapLayer | null | undefined} layer @param {MapView} view @param {number} c */
export function drawCaveMouths(ctx, layer, view, c) {
  const caves = layer?.caves ?? [];
  for (const m of caves) {
    const p = toMap(m.x, m.z, view);
    if (Math.hypot(p.u, p.v) > view.radiusPx - ARCH_R) continue;
    const x = c + p.u;
    const y = c + p.v;
    ctx.beginPath();
    ctx.moveTo(x - ARCH_R, y + ARCH_R * 0.75);
    ctx.lineTo(x - ARCH_R, y);
    ctx.arc(x, y, ARCH_R, Math.PI, 0);
    ctx.lineTo(x + ARCH_R, y + ARCH_R * 0.75);
    ctx.closePath();
    ctx.fillStyle = CAVE_MOUTH;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = CREAM;
    ctx.stroke();
  }
}

/** @param {CanvasRenderingContext2D} ctx @param {MapLayer} layer */
function drawPaths(ctx, layer) {
  ctx.fillStyle = PATH;
  for (const p of /** @type {import('../types/ui-map.js').MapLayer} */ (layer).paths) {
    ctx.save();
    ctx.translate(p.x, p.z);
    // The strip's length axis is (ux, uz); rotate so local +y runs along it.
    ctx.rotate(Math.atan2(-p.ux, p.uz));
    ctx.fillRect(-p.halfW, -p.halfL, p.halfW * 2, p.halfL * 2);
    ctx.restore();
  }
}

// The cat is the strongest mark: always the centre. In north mode its nose
// follows the heading (forward is (-sin h, -cos h) in x/z, which is u/v
// here); in turn mode forward is always up.
/** @param {CanvasRenderingContext2D} ctx @param {MapView} view @param {number} c */
export function drawCat(ctx, view, c) {
  const nu = view.mode === 'turn' ? 0 : -Math.sin(view.heading);
  const nv = view.mode === 'turn' ? -1 : -Math.cos(view.heading);
  const pu = -nv; // perpendicular, for the nose's base
  const pv = nu;
  ctx.beginPath();
  ctx.moveTo(c + nu * 11, c + nv * 11);
  ctx.lineTo(c + nu * 4 + pu * 4.5, c + nv * 4 + pv * 4.5);
  ctx.lineTo(c + nu * 4 - pu * 4.5, c + nv * 4 - pv * 4.5);
  ctx.closePath();
  ctx.fillStyle = CAT;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c, c, 6, 0, Math.PI * 2);
  ctx.fillStyle = CAT;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
}

// The badge rides the rim at north's bearing and always reads "N" (gold),
// upright; E, S and W are small letters on the same ring, which turns with
// the map in turn mode. Drawn in the rim's paint, so no extra repaints.
/** @param {CanvasRenderingContext2D} ctx @param {MapView} view @param {number} c */
export function drawBadge(ctx, view, c) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const L of compassLetters(view)) {
    const x = c + L.u;
    const y = c + L.v;
    const north = L.ch === 'N';
    ctx.beginPath();
    ctx.arc(x, y, north ? BADGE_R : 5.5, 0, Math.PI * 2);
    ctx.fillStyle = north ? 'rgba(20,26,38,0.85)' : 'rgba(20,26,38,0.5)';
    ctx.fill();
    ctx.font = `bold ${north ? 10 : 8}px Avenir, "Trebuchet MS", sans-serif`;
    ctx.fillStyle = north ? '#ffd36a' : 'rgba(255,255,255,0.85)';
    ctx.fillText(L.ch, x, y + 0.5);
  }
}
