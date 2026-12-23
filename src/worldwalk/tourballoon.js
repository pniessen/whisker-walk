// The balloon on the walk-around world map (src/worldwalk/life/index.js loads it with ?tour=1): it floats at its spot, one mesh, with
// its name over it as a button (Tab, the pad, a finger or the mouse) that opens the stop card.
import { tourSeam } from '../tourflag.js';
import { SCALE } from './graph.js';
import { groundH } from './terrain.js';
import { buildBalloon } from '../tour/balloon.js';
import { MAP_SPOT } from '../tour/stops.js';
import { tourWords } from '../tour/words.js';
import { seam } from './lsseam.js';

const SIZE = 3.45; // the map's landmarks are about 9 units tall; the balloon is 4.6 before this (half as big again, to be seen on a TV)
const FLOAT = 5;

/** Where it floats. The board's table is not laid out in map units, so there it hangs by the Fairground's space. */
export function mapSpot(/** @type {Pick<import('./sceneapi.js').WorldSceneApi, 'style' | 'anchorOf'>} */ scene) {
  const fair = scene.style ? scene.anchorOf('fair') : null;
  if (fair) return { x: fair.x - 6, z: fair.z - 6, h: fair.h + FLOAT };
  if (seam.parts) return seam.parts.balloonSpot(); // (the landscape map, ?landscape=1)
  const x = MAP_SPOT.x * SCALE, z = MAP_SPOT.y * SCALE;
  return { x, z, h: groundH(x, z) + FLOAT };
}

/** @returns {import('./features.js').Feature} */
export function createTourBalloon(/** @type {import('./features.js').FeatureCtx} */ ctx, build = buildBalloon) {
  const balloon = build();
  const at = mapSpot(ctx.scene);
  balloon.mesh.position.set(at.x, at.h, at.z);
  balloon.mesh.scale.setScalar(SIZE);
  ctx.scene.add(balloon.mesh);
  const label = ctx.view.ownerDocument.createElement('button');
  label.type = 'button';
  label.setAttribute('data-tour-balloon', '');
  // a small name pill like the places', inside a 44 px tap target
  label.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;font:inherit;border:0;padding:0 4px;min-height:44px;min-width:44px;display:flex;align-items:flex-start;justify-content:center;background:transparent;cursor:pointer';
  const pill = ctx.view.ownerDocument.createElement('span');
  pill.textContent = tourWords().balloon;
  pill.style.cssText = 'font-size:14px;font-weight:800;border:2px solid #d9534f;border-radius:999px;padding:2px 8px;white-space:nowrap;background:#fff8e8;color:#33261c';
  label.appendChild(pill);
  for (const type of ['pointerdown', 'pointerup']) label.addEventListener(type, (ev) => ev.stopPropagation()); // a button, not a drag of the map
  label.addEventListener('click', () => tourSeam.open?.());
  for (const [k, v] of [['x', at.x], ['z', at.z], ['h', at.h - FLOAT]]) label.setAttribute(`data-${k}`, String(v)); // (where she stands under it: padmap.js)
  ctx.view.appendChild(label);
  let clock = 0;
  return {
    tick(dt) {
      if (ctx.reduced() || ctx.lite) return false;
      clock += dt > 0 ? dt : 0;
      const lit = label.getAttribute('data-lit') !== null; // (the pad's way is the balloon: it bobs toward her)
      balloon.mesh.position.y = at.h + (lit ? 1.1 : 0.5) * Math.sin(clock * (lit ? 3 : 1.1));
      balloon.mesh.rotation.y = 0.15 * Math.sin(clock * 0.5);
      return true;
    },
    placed(project) {
      const p = project(at.x, at.z, at.h - 1.5); // just under the basket
      label.style.visibility = p ? 'visible' : 'hidden';
      if (p) label.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, 0)`;
    },
    dispose() { label.remove(); balloon.dispose(); },
  };
}
