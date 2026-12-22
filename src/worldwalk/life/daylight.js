// Day and night on the map: the sky, the lights, the sea, the lit windows and the gates follow ctx.now, with stars on the water
// by night when zoomed out. Only colours and strengths change (uniforms): the clock is read once a minute, a change blends over
// two seconds (reduced motion: at once), and by day the picture is exactly the scene's own. Night stays bright enough to play.
// Under a map style (the board is a table indoors) this switches itself off. (?hour=21.5 on the address shows another hour.)
// The map's own keyframes: nothing is shared with the walks' skies. Only three.js classes start-up already uses.
import { Color, Mesh, MeshLambertMaterial } from 'three';
import { Soup } from '../soup.js';
import { inside, clampToLand } from '../camera.js';
import { hash, SEA_Y } from '../terrain.js';
import { seam } from '../lsseam.js';

export const BLEND_S = 2;
export const STARS = 120; // quads on the water: 240 triangles, one mesh
const STAR_BOX = [-30, 215, -55, 130]; // x0, x1, z0, z1: the sea the whole-map view shows
const STAR_OFF_COAST = 5;
const STAR_FROM = 0.55, STAR_FULL = 0.85; // along the zoom (0 close, 1 whole map)
const GLOW_PARTS = ['lighthouse:lamp', 'snowville:star']; // moving parts that shine too

const COLOURS = /** @type {const} */ (['sky', 'hemiSky', 'hemiGround', 'sun', 'sea', 'glow', 'gate']);
const NUMBERS = /** @type {const} */ (['hemiI', 'sunI', 'stars']);

/** @typedef {Record<typeof COLOURS[number], Color> & Record<typeof NUMBERS[number], number>} Look */
/** @typedef {'day' | 'dawn' | 'dusk' | 'night'} Part */

// The three looks that are not day (day is whatever the scene was built with).
export const LOOKS = {
  dawn: { sky: 0xf4cdc2, hemiSky: 0xf4e4f2, hemiGround: 0x8a8a78, sun: 0xffbe94, sea: 0x6aa8cc, glow: 0x5a3a10, gate: 0x180806, hemiI: 1.15, sunI: 1.3, stars: 0 },
  dusk: { sky: 0xf0a880, hemiSky: 0xecd6ec, hemiGround: 0x867862, sun: 0xff9c5c, sea: 0x5c90c0, glow: 0x80541a, gate: 0x200a08, hemiI: 1.12, sunI: 1.4, stars: 0 },
  night: { sky: 0x17234a, hemiSky: 0xb6c6f6, hemiGround: 0x4e5a82, sun: 0xa8bcff, sea: 0x34609c, glow: 0xd89a3c, gate: 0x4a140e, hemiI: 1.15, sunI: 0.5, stars: 1 },
};

/**
 * The middle of dawn and of dusk, in hours, for the date: about 6:30 and 19:30, an hour earlier and later in June, the other
 * way round in December (northern seasons). Each change takes an hour either side of its middle.
 */
export function sunTimes(/** @type {Date} */ date) {
  const month = date.getMonth() + (date.getDate() - 1) / 31;
  const summer = Math.cos(((month - 5.67) / 12) * Math.PI * 2);
  return { dawn: 6.5 - summer, dusk: 19.5 + summer };
}

/** Which two looks the hour is between, and how far from the first to the second. @returns {{ from: Part, to: Part, k: number }} */
export function dayPhase(/** @type {Date} */ date) {
  const { dawn, dusk } = sunTimes(date);
  const hour = date.getHours() + date.getMinutes() / 60;
  /** @type {[number, Part][]} */
  const keys = [[0, 'night'], [dawn - 1, 'night'], [dawn, 'dawn'], [dawn + 1, 'day'], [dusk - 1, 'day'], [dusk, 'dusk'], [dusk + 1, 'night'], [24, 'night']];
  let i = 1;
  while (i < keys.length - 1 && hour >= keys[i][0]) i++;
  const [h0, from] = keys[i - 1], [h1, to] = keys[i];
  return { from, to, k: Math.min(1, Math.max(0, (hour - h0) / (h1 - h0 || 1))) };
}

/** @returns {Look} */
function blankLook() {
  const o = /** @type {Look} */ ({});
  for (const c of COLOURS) o[c] = new Color();
  for (const n of NUMBERS) o[n] = 0;
  return o;
}
/** @returns {Look} */
function lookOf(/** @type {typeof LOOKS.night} */ hex) {
  const o = blankLook();
  for (const c of COLOURS) o[c].setHex(hex[c]);
  for (const n of NUMBERS) o[n] = hex[n];
  return o;
}
/** `out` becomes `k` of the way from a to b (nothing is allocated). @param {Look} out @param {Look} a @param {Look} b @param {number} k */
function mixLooks(out, a, b, k) {
  for (const c of COLOURS) out[c].copy(a[c]).lerp(b[c], k);
  for (const n of NUMBERS) out[n] = a[n] + (b[n] - a[n]) * k;
  return out;
}
const sameLook = (/** @type {Look} */ a, /** @type {Look} */ b) => COLOURS.every((c) => a[c].equals(b[c])) && NUMBERS.every((n) => a[n] === b[n]);

/** The stars' places: seeded, on the water, clear of the coast. @param {number[][]} coast */
export function starSpots(coast, count = STARS) {
  const [x0, x1, z0, z1] = seam.parts?.starBox ?? STAR_BOX;
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (let i = 0; out.length < count && i < count * 8; i++) {
    const x = x0 + hash(i, 1, 61) * (x1 - x0), z = z0 + hash(i, 2, 62) * (z1 - z0);
    if (inside(coast, x, z)) continue;
    const near = clampToLand(coast, x, z);
    if (Math.hypot(near.x - x, near.z - z) < STAR_OFF_COAST) continue;
    out.push({ x, z, r: 0.3 + hash(i, 3, 63) ** 2 * 0.55 });
  }
  return out;
}

/** The stars as one mesh: little diamonds lying just over the sea. @param {number[][]} coast */
function starMesh(coast) {
  const soup = new Soup(), y = SEA_Y + 0.06, white = [1, 1, 1];
  for (const { x, z, r } of starSpots(coast)) soup.quad([x - r * 0.7, y, z], [x, y, z + r], [x + r * 0.7, y, z], [x, y, z - r], white);
  const mat = new MeshLambertMaterial({ color: 0x000000, emissive: 0xfff4d6, transparent: true, depthWrite: false });
  const mesh = new Mesh(soup.geometry(), mat);
  mesh.name = 'stars';
  mesh.visible = false;
  return mesh;
}

/** The clock the map shows: ctx.now, at the hour the address asks for when it does. */
function clockOf(/** @type {() => Date} */ now, /** @type {string} */ search) {
  const asked = Number(/[?&]hour=(\d+(?:\.\d+)?)(?:&|$)/.exec(search)?.[1] ?? NaN);
  if (!(asked >= 0 && asked < 24)) return now;
  return () => { const d = new Date(now()); d.setHours(Math.floor(asked), Math.round((asked % 1) * 60)); return d; };
}

/** @param {import('../features.js').FeatureCtx} ctx @returns {import('../features.js').Feature} */
export function createDaylight(ctx) {
  const scene = ctx.scene;
  const coast = scene?.coast;
  if (!scene || scene.style || !coast) return {};
  const { hemi, sun, sky, seaMat } = scene.lights;
  /** Where each of a look's colours lives in the picture. */
  const into = { sky, hemiSky: hemi.color, hemiGround: hemi.groundColor, sun: sun.color, sea: seaMat.color, glow: scene.glowMat.emissive, gate: scene.gateMat.emissive };
  const day = blankLook();
  for (const c of COLOURS) day[c].copy(into[c]);
  day.hemiI = hemi.intensity; day.sunI = sun.intensity;
  const looks = { day, dawn: lookOf(LOOKS.dawn), dusk: lookOf(LOOKS.dusk), night: lookOf(LOOKS.night) };
  const shown = mixLooks(blankLook(), day, day, 0), from = mixLooks(blankLook(), day, day, 0), to = mixLooks(blankLook(), day, day, 0);
  const next = blankLook();
  const clock = clockOf(ctx.now, globalThis.location?.search ?? '');
  /** @type {ReturnType<typeof starMesh> | null} */
  let stars = null;
  let checkAt = -Infinity, blend = BLEND_S, blending = false;

  /** @param {Look} look */
  const apply = (look) => {
    for (const c of COLOURS) into[c].copy(look[c]);
    hemi.intensity = look.hemiI; sun.intensity = look.sunI;
  };
  /** Once a minute: what the hour asks for. */
  const readClock = (/** @type {number} */ t) => {
    const date = clock();
    checkAt = t + 60 - date.getSeconds();
    const p = dayPhase(date);
    mixLooks(next, looks[p.from], looks[p.to], p.k);
    if (sameLook(next, to)) return;
    mixLooks(from, shown, shown, 0);
    mixLooks(to, next, next, 0);
    blend = 0; blending = true;
  };
  /** The stars show by night, as the view zooms out; true when that changed. */
  const showStars = () => {
    const z = Math.min(1, Math.max(0, (scene.cam.zoomT - STAR_FROM) / (STAR_FULL - STAR_FROM)));
    const a = shown.stars * z;
    if (a <= 0.01) {
      if (!stars?.visible) return false;
      stars.visible = false;
      return true;
    }
    if (!stars) { stars = starMesh(coast); scene.add(stars); }
    if (stars.visible && Math.abs(stars.material.opacity - a) < 0.005) return false;
    stars.visible = true;
    stars.material.opacity = a;
    return true;
  };

  return {
    tick(dt, t) {
      if (t >= checkAt) readClock(t);
      let moved = false;
      if (blending) {
        blend += dt;
        const k = ctx.reduced() ? 1 : Math.min(1, blend / BLEND_S);
        apply(mixLooks(shown, from, to, k));
        blending = k < 1;
        moved = true;
      }
      return showStars() || moved;
    },
    /** The picture's moving parts are new after a rebuild: the ones that shine take the windows' material (the same look by day). */
    update() {
      for (const id of GLOW_PARTS) { const m = scene.parts.get(id); if (m) m.material = scene.glowMat; }
    },
    attach() { checkAt = -Infinity; }, // (time passed while the map was away)
    dispose() {
      apply(day);
      if (!stars) return;
      scene.remove(stars);
      stars.geometry.dispose(); stars.material.dispose();
      stars = null;
    },
  };
}
