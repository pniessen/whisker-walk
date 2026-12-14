// =============================================================================
// WHAT POINTS AT TWO OF THE MARKET'S ERRANDS, WITH NO WORDS (made by world/marketerrandlive.js; update every frame). Part of the Market chunk.
//   * THE LOST GLOVE: a small warm-white glint over it where it lies. The flower seller keeps looking over toward it. Once it is picked up the glint sits on the seller instead,
//     and they turn to her when she is near.
//   * THE BICYCLE BELL: a glint over the basket, and as she passes the bell gives a tiny ring (not the bell's own two strikes: those are for landing in it).
// Sprites only (no mesh, no caster). Reduced motion: the glints are steady and the seller turns at once. Draws no random number; the walk's dt only.
// =============================================================================
import * as THREE from 'three';
import { ERRAND } from './marketerrands.js';
import { BICYCLE_BASKET_AT } from './marketplan.js';
import { takeMarks } from '../cues.js';

export const CUE = Object.freeze({
  color: 0xfff2c8, size: 0.55, seeGlove: 26, seeBell: 26,
  every: 6, look: 2.8, turn: 1.4, rate: 3, greet: 8, // the seller looks toward the glove for `look` s of every `every`, turning at most `turn` rad from the counter
  tinkNear: 5, tinkAgain: 9, // the tiny ring as she comes within tinkNear; not again until she has been tinkAgain away
});

// a four-point star, as data (no canvas)
function starTexture() {
  const n = 32;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = Math.abs((x + 0.5) / n - 0.5) * 2;
      const v = Math.abs((y + 0.5) / n - 0.5) * 2;
      const a = Math.max(0, 1 - (Math.sqrt(u) + Math.sqrt(v)) ** 2);
      data.set([255, 255, 255, Math.round(255 * Math.min(1, a * 2.2))], (y * n + x) * 4);
    }
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// createMarketCues({ scene, area, ground, reducedMotion, tink }) -> { update(dt, catPos, session, gloveWanted, bellWanted), dispose() }
export function createMarketCues(/** @type {{ scene: THREE.Scene, area?: { keepers?: { flowers?: { yaw: number, live?: { group: THREE.Object3D } } } } | null, ground?: { y?: (x: number, z: number) => number } | null, reducedMotion?: boolean, tink?: ((d: number) => void) | null }} */ { scene, area = null, ground = null, reducedMotion = false, tink = null }) {
  const y0 = (x, z) => (ground?.y ? ground.y(x, z) : 0);
  const tex = starTexture();
  const glint = (name) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: CUE.color, transparent: true, depthWrite: false }));
    s.name = name;
    s.scale.setScalar(CUE.size);
    s.visible = false;
    Object.assign(s.userData, { errand: true, noMerge: true, noCast: true, noContactShadow: true });
    scene.add(s);
    return s;
  };
  const glove = glint('marketGloveGlint');
  const bell = glint('marketBellGlint');
  bell.position.set(BICYCLE_BASKET_AT.x, y0(BICYCLE_BASKET_AT.x, BICYCLE_BASKET_AT.z) + BICYCLE_BASKET_AT.y + 0.35, BICYCLE_BASKET_AT.z);
  let clock = 0;
  let rung = false;
  const takes = takeMarks(scene, { reduced: reducedMotion }); // ?cues=1: the shared Twinkle stands in for the two glints
  const gloveAt = { x: 0, y: 0, z: 0 }, bellAt = { x: 0, y: 0, z: 0 }; // one point per mark, filled anew each frame (a Twinkle only copies it)
  const under = (/** @type {{ x: number, y: number, z: number }} */ out, /** @type {THREE.Sprite} */ s, /** @type {number} */ drop) => { out.x = s.position.x; out.y = s.position.y - drop; out.z = s.position.z; return out; };
  const asTake = (/** @type {number} */ dt, /** @type {{ x: number, z: number }} */ catPos) => {
    if (!takes) return;
    takes.set('glove', glove.visible ? under(gloveAt, glove, found?.onGround ? 0.35 : 0.9) : null, { cls: 2, task: 'errand:glove' });
    takes.set('bell', bell.visible ? under(bellAt, bell, 0.35) : null, { cls: 2, task: 'errand:bell' });
    glove.visible = bell.visible = false;
    takes.update(dt, catPos);
  };
  /** @type {{ id: string, onGround: boolean, mesh: THREE.Object3D } | null} */ let found = null; // the glove's carryable, looked up once
  const isGlove = (/** @type {{ id: string }} */ i) => i.id === ERRAND.GLOVE_ID;

  // the flower seller's figure, once the stalls have made it (marketlive.js), and the counter's own facing
  const spot = area?.keepers?.flowers ?? null;
  function turnSeller(dt, to) {
    const g = spot?.live?.group;
    if (!g) return;
    const off = to ? Math.max(-CUE.turn, Math.min(CUE.turn, wrap(Math.atan2(to.x - g.position.x, to.z - g.position.z) - spot.yaw))) : 0;
    const left = wrap(spot.yaw + off - g.rotation.y);
    g.rotation.y = reducedMotion ? spot.yaw + off : g.rotation.y + left * Math.min(1, dt * CUE.rate);
  }

  function gloveCue(dt, catPos, session, wanted) {
    found ??= session?.carry?.items?.list?.find(isGlove) ?? null;
    const item = wanted ? found : null;
    if (!item) { glove.visible = false; turnSeller(dt, null); return; }
    const lying = item.onGround;
    const seller = spot?.live?.group?.position ?? ERRAND.GLOVE_OWNER;
    const at = lying ? item.mesh.position : seller;
    glove.position.set(at.x, lying ? item.mesh.position.y + 0.35 : y0(at.x, at.z) + 2.1, at.z);
    glove.visible = dist(catPos, at) <= CUE.seeGlove;
    if (lying) turnSeller(dt, reducedMotion || clock % CUE.every < CUE.look ? item.mesh.position : null);
    else turnSeller(dt, dist(catPos, seller) <= CUE.greet ? catPos : null);
  }

  return {
    update(dt, catPos, session, gloveWanted, bellWanted) {
      clock += dt;
      gloveCue(dt, catPos, session, gloveWanted);
      const d = dist(catPos, BICYCLE_BASKET_AT);
      bell.visible = bellWanted && d <= CUE.seeBell;
      if (d >= CUE.tinkAgain) rung = false;
      else if (bellWanted && !rung && d <= CUE.tinkNear) { rung = true; tink?.(d); }
      const k = reducedMotion ? 1 : 0.8 + 0.2 * Math.sin(clock * 3.1);
      glove.material.opacity = bell.material.opacity = 0.9 * k;
      glove.scale.setScalar(CUE.size * k);
      bell.scale.setScalar(CUE.size * k);
      asTake(dt, catPos);
    },
    dispose() {
      takes?.dispose();
      const g = spot?.live?.group;
      if (g) g.rotation.y = spot.yaw;
      for (const s of [glove, bell]) { scene.remove(s); s.material.dispose(); }
      tex.dispose();
    },
  };
}
