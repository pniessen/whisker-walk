import * as THREE from 'three'; import { cuesOn, isCueGold } from './cues.js';
import { tvState } from './tvseam.js';

// Apple's 🐾 is near-black, so in a floater it vanished against the ground.
// The canvas can't use the CSS paw mask, so the same five pads (the shapes in
// style.css's --paw-mask, on a 24-unit grid) are drawn as ellipses: a dark
// edge, then white fill, just like the letters beside them.
const PAW_PADS = [[12, 16.2, 5.6, 4.6], [4.6, 11, 2.3, 3], [9, 5.8, 2.4, 3.2], [15, 5.8, 2.4, 3.2], [19.4, 11, 2.3, 3]];
// white and many colours, one a particle
const CONFETTI = [[1, 1, 1], [1, 0.45, 0.65], [0.4, 0.75, 1], [0.5, 0.9, 0.55], [0.75, 0.55, 1]];
function confetti(/** @type {THREE.BufferGeometry} */ geometry, /** @type {THREE.PointsMaterial} */ material, /** @type {number} */ count) {
  geometry.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => CONFETTI[Math.floor(i / 3) % CONFETTI.length][i % 3]), 3));
  material.color.setHex(0xffffff);
  material.vertexColors = true;
}
const PAW_SIZE = 38; // px on the 256x64 canvas, close to the 40px text

function drawPaw(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ x, /** @type {number} */ cy) {
  const k = PAW_SIZE / 24;
  const y0 = cy - PAW_SIZE / 2;
  const pads = () => {
    ctx.beginPath();
    for (const [cx, py, rx, ry] of PAW_PADS) {
      ctx.moveTo(x + (cx + rx) * k, y0 + py * k);
      ctx.ellipse(x + cx * k, y0 + py * k, rx * k, ry * k, 0, 0, Math.PI * 2);
    }
  };
  pads(); ctx.stroke();
  pads(); ctx.fill();
}

/** Draws floater text centred on the canvas; each 🐾 becomes a light paw shape. */
export function drawFloaterText(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {string} */ text, /** @type {number} */ width, /** @type {number} */ height) {
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#00000088';
  ctx.fillStyle = '#fff';
  const parts = String(text).split('🐾');
  const gap = 4;
  const widths = parts.map((t) => (t ? ctx.measureText(t).width : 0));
  const lead = (/** @type {string} */ t) => (t.endsWith(' ') ? 0 : gap); // space before the paw
  const total = widths.reduce((a, b) => a + b, 0)
    + parts.slice(0, -1).reduce((a, t) => a + lead(t) + PAW_SIZE + gap, 0);
  let x = (width - total) / 2;
  const cy = height / 2;
  parts.forEach((t, i) => {
    if (t) {
      ctx.strokeText(t, x, cy);
      ctx.fillText(t, x, cy);
      x += widths[i];
    }
    if (i < parts.length - 1) {
      // trailing/leading spaces already give the paw its breathing room
      drawPaw(ctx, x + lead(t), cy);
      x += lead(t) + PAW_SIZE + gap;
    }
  });
}

function defaultMakeText(/** @type {string} */ text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  drawFloaterText(/** @type {CanvasRenderingContext2D} */ (ctx), text, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.4, 0.35, 1);
  return sprite;
}

// Score floaters start this far above the cat's feet (over the head) and
// keep this much air between them (the text reads ~0.25 m tall).
const POPUP_RISE_FROM = 1.03;
const POPUP_GAP = 0.32;
const TV_POPUP_ORDER = 11; // over the name tags (10)
const POPUP_NEAR = 1.5; // m: only floaters this close (across the ground) stack

// Reused across burst spawns to avoid per-call allocation of the velocity scratch vector.
const _tmpVec = new THREE.Vector3();
const _camPos = new THREE.Vector3();

// The largest a score floater may read on screen, as a fraction of the
// viewport height (about 58 px on a 720 px desktop, under 70 px on a phone).
// A floater is a world-size sprite, so a camera pulled in close would blow it
// up; update() shrinks it to this and no further.
export const FLOATER_MAX_SCREEN = 0.08;

// The fight's scratch (fight moves and scars, Task 6): three white claw
// strokes, one pooled mesh. Each stroke is a thin quad in the mesh's own YZ
// plane (the plane that holds the scratching cat's forward axis once the mesh
// is turned to its yaw, so the side-on fight camera sees it face on), slanting
// down and back.
export const SLASH_TIME = 0.3; // s it fades over
const SLASH_STROKES = Object.freeze([
  // [z offset, half length, half width]
  [-0.075, 0.15, 0.012], [0, 0.18, 0.014], [0.075, 0.15, 0.012],
]);
const SLASH_TILT = 0.45; // rad the strokes lean back from upright
const SLASH_RENDER_ORDER = 5; // after the other transparent things, under tags (10)

function slashGeometry() {
  const /** @type {number[]} */ pos = [];
  const /** @type {number[]} */ index = [];
  const c = Math.cos(SLASH_TILT), sn = Math.sin(SLASH_TILT);
  SLASH_STROKES.forEach(([dz, len, w], i) => {
    // along the stroke (dy, dz) = (c, sn) scaled; across it (-sn, c)
    for (const [a, b] of [[-len, -w], [-len, w], [len, w], [len, -w]]) {
      pos.push(0, a * c - b * sn, dz + a * sn + b * c);
    }
    const k = i * 4;
    index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

export function createFx(/** @type {import('three').Scene} */ scene, { reducedMotion = false, makeText = defaultMakeText } = /** @type {any} */ ({})) {
  /** @type {Array<{ obj: THREE.Object3D, life: number, ttl: number, kind: 'popup' | 'burst', velocities?: Float32Array, baseX: number, baseY: number, key?: string | null, total: number, gravity?: number }>} */
  const effects = [];
  let lastCamera = /** @type {import('three').PerspectiveCamera | null} */ (null); // the camera update() last saw, so a new popup starts clamped

  // The slash mesh is built here, with the walk, and drawn (fully transparent)
  // on the walk's first frame so its shader compiles then, not at the first
  // scratch; it hides from the second update on and is only ever moved,
  // shown and faded after that. Never a shadow. It spawns inside the
  // scratched cat's head and chest, so it is drawn with no depth test (it
  // lives 0.3 s), in the transparent pass after the cats and under the name
  // tags and chat bubbles (renderOrder 10).
  const slashMesh = new THREE.Mesh(slashGeometry(), new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
  }));
  slashMesh.name = 'fight-slash';
  slashMesh.renderOrder = SLASH_RENDER_ORDER;
  slashMesh.castShadow = false;
  slashMesh.receiveShadow = false;
  slashMesh.userData.noCast = true;
  slashMesh.frustumCulled = false;
  scene.add(slashMesh);
  let slashLife = -1; // s since the last slash, or -1 when hidden
  let primeFrames = 2;

  // One scratch at `position` ({ x, y, z }), turned to `yaw` (the scratching
  // cat's). A second slash restarts it. Nothing under reduced motion.
  function slash(/** @type {import('three').Vector3} */ position, /** @type {number} */ yaw) {
    if (reducedMotion || !position) return;
    slashMesh.position.set(position.x, position.y, position.z);
    slashMesh.rotation.y = Number.isFinite(yaw) ? yaw : 0;
    slashMesh.scale.setScalar(1);
    slashMesh.material.opacity = 1;
    slashMesh.visible = true;
    slashLife = 0;
    primeFrames = 0;
  }

  function updateSlash(/** @type {number} */ dt) {
    if (primeFrames > 0) {
      primeFrames -= 1;
      if (primeFrames === 0 && slashLife < 0) slashMesh.visible = false;
      return;
    }
    if (slashLife < 0) return;
    slashLife += dt;
    const u = slashLife / SLASH_TIME;
    if (u >= 1) {
      slashLife = -1;
      slashMesh.visible = false;
      slashMesh.material.opacity = 0;
      return;
    }
    slashMesh.material.opacity = 1 - u;
    slashMesh.scale.setScalar(1 + 0.25 * u);
  }

  // Floaters that land together must not print over each other. Two rules:
  //  - opts.merge (a key, like the HUD toasts'): when the newest live floater
  //    has the same key, this one folds into it. Its value adds up, its text
  //    is rebuilt by opts.mergeText(total), and it pops again from the head
  //    with a fresh clock (so 4 critters read "+20", like their toast).
  //  - every floater keeps POPUP_GAP of air above the one under it: a new
  //    one starts at the head and pushes any live floater still too close
  //    upward, so a burst reads as a short column of numbers.
  // Shrink a popup's sprite so it is at most FLOATER_MAX_SCREEN of the view
  // height at its distance from the camera (never enlarges it). No allocation.
  function clampPopup(/** @type {(typeof effects)[number]} */ effect, /** @type {import('three').PerspectiveCamera} */ camera) {
    if (!(effect.baseY > 0)) return;
    const d = effect.obj.position.distanceTo(camera.getWorldPosition(_camPos));
    const viewH = (2 * d * Math.tan((camera.fov * Math.PI) / 360)) / (camera.zoom || 1);
    const k = Math.min(1, (FLOATER_MAX_SCREEN * viewH) / effect.baseY);
    effect.obj.scale.set(effect.baseX * k, effect.baseY * k, 1);
  }

  function popup(/** @type {import('three').Vector3} */ position, /** @type {string} */ text, opts = /** @type {import('./types/nia15c.js').PopupOpts} */ ({})) {
    const key = opts.merge || null;
    const value = Number.isFinite(opts.value) ? /** @type {number} */ (opts.value) : 0;
    const newest = lastPopup();
    let /** @type {(typeof effects)[number]} */ effect;
    if (key && newest && newest.key === key) {
      effect = newest;
      effect.total += value;
      const fresh = makeText(opts.mergeText ? opts.mergeText(effect.total) : `+${effect.total}`);
      scene.remove(effect.obj);
      if (effect.obj.material) {
        if (effect.obj.material.map) effect.obj.material.map.dispose();
        effect.obj.material.dispose();
      }
      effect.obj = fresh;
      effect.baseX = fresh.scale.x;
      effect.baseY = fresh.scale.y;
      scene.add(fresh);
      effect.life = 0;
      // re-file it as the newest effect, so a later floater stacks on it
      effects.splice(effects.indexOf(effect), 1);
      effects.push(effect);
    } else {
      const obj = makeText(text);
      scene.add(obj);
      effect = /** @type {(typeof effects)[number]} */ ({ obj, life: 0, ttl: 1.1, kind: 'popup', key, total: value, baseX: obj.scale.x, baseY: obj.scale.y });
      effects.push(effect);
    }
    // On a TV the score is drawn over every name tag (renderOrder 10), so a tag it lands on never hides its digits.
    if (tvState.on) effect.obj.renderOrder = TV_POPUP_ORDER;
    effect.obj.position.copy(position).add(_tmpVec.set(0, POPUP_RISE_FROM, 0));
    if (lastCamera) clampPopup(effect, lastCamera);
    // push the floaters above it up, lowest first, so each clears the last
    let floor = effect.obj.position.y + POPUP_GAP;
    const above = effects
      .filter((e) => e.kind === 'popup' && e !== effect
        && Math.hypot(e.obj.position.x - effect.obj.position.x, e.obj.position.z - effect.obj.position.z) < POPUP_NEAR)
      .sort((a, b) => a.obj.position.y - b.obj.position.y);
    for (const e of above) {
      if (e.obj.position.y < floor) e.obj.position.y = floor;
      floor = e.obj.position.y + POPUP_GAP;
    }
  }

  function lastPopup() {
    for (let i = effects.length - 1; i >= 0; i--) if (effects[i].kind === 'popup') return effects[i];
    return null;
  }

  // Shared particle spawner behind burst() and shimmer(). `speed` scales the
  // launch velocity, `gravity` is the downward pull applied in update(), and
  // `ttl`/`size` shape how long the cloud lives and how big each mote reads.
  // burst()'s original numbers are the defaults, so its behaviour is
  // byte-identical to before this was factored out.
  function spawnParticles(/** @type {import('three').Vector3} */ position, /** @type {import('three').ColorRepresentation} */ color, /** @type {number} */ count, /** @type {{ ttl?: number, gravity?: number, speed?: number, size?: number }} */ { ttl = 0.7, gravity = 3, speed = 1, size = 0.09 } = {}) {
    if (reducedMotion) return;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      let vx = Math.random() * 2 - 1;
      let vy = Math.random() * 2 - 1;
      let vz = Math.random() * 2 - 1;
      vy = Math.abs(vy) + 0.5;
      const len = Math.hypot(vx, vy, vz) || 1;
      vx /= len;
      vy /= len;
      vz /= len;
      velocities[i * 3] = vx * speed;
      velocities[i * 3 + 1] = vy * speed;
      velocities[i * 3 + 2] = vz * speed;
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({ color, size, transparent: true });
    if (cuesOn() && isCueGold(/** @type {number} */ (color))) confetti(geometry, material, count); // (?cues=1: a celebration is confetti, never the cue gold)
    const points = new THREE.Points(geometry, material);
    points.position.copy(position);
    scene.add(points);
    effects.push(/** @type {(typeof effects)[number]} */ (/** @type {unknown} */ ({ obj: points, life: 0, ttl, kind: 'burst', velocities, gravity })));
  }

  // `opts` (ttl, gravity, speed, size) retunes a burst, for a slower fall.
  /** @param {import('./types/nia15c.js').ParticleOpts} [opts] */
  function burst(/** @type {import('three').Vector3} */ position, /** @type {import('three').ColorRepresentation} */ color, count = 10, opts) {
    spawnParticles(position, color, count, opts);
  }

  // v18 Whisker Sense ('whisker-sense') — a slow, near-weightless sparkle
  // that hangs in the air instead of exploding and dropping. Same particle
  // machinery as burst (nothing new to update or dispose), retuned: a third
  // of the launch speed, a tenth of the gravity, twice the lifetime, and
  // slightly larger motes so a handful still reads at a glance.
  //
  // It shares burst's reducedMotion gate, so a player who asked for less
  // motion still gets the Whisker Sense *ping* — the audio half of
  // "shimmer/ping" — without the particles.
  function shimmer(/** @type {import('three').Vector3} */ position, /** @type {import('three').ColorRepresentation} */ color, count = 10) {
    spawnParticles(position, color, count, { ttl: 1.6, gravity: 0.3, speed: 0.35, size: 0.12 });
  }

  function removeEffect(/** @type {(typeof effects)[number] & { obj: { isSprite?: boolean } }} */ effect) {
    scene.remove(effect.obj);
    // Sprites (popups) share THREE's static plane geometry singleton across the whole
    // app (see chatbubble.js's disposeSprite / nametag.js) — disposing it here would
    // evict the GPU buffer backing every other visible sprite. Only Points (bursts)
    // own per-instance geometry that's safe, and necessary, to dispose.
    if (effect.obj.geometry && !effect.obj.isSprite) effect.obj.geometry.dispose();
    if (effect.obj.material) {
      if (effect.obj.material.map) effect.obj.material.map.dispose();
      effect.obj.material.dispose();
    }
  }

  function update(/** @type {number} */ dt, /** @type {import('three').PerspectiveCamera} */ camera) {
    updateSlash(dt);
    const cam = camera?.isPerspectiveCamera ? camera : null;
    if (cam) lastCamera = cam;
    for (let i = effects.length - 1; i >= 0; i--) {
      const effect = effects[i];
      effect.life += dt;
      const t = effect.life / effect.ttl;
      if (t >= 1) {
        removeEffect(effect);
        effects.splice(i, 1);
        continue;
      }
      if (effect.kind === 'popup') {
        effect.obj.position.y += 1.2 * dt;
        if (t > 0.6 && effect.obj.material) {
          effect.obj.material.opacity = 1 - (t - 0.6) / 0.4;
        }
        if (cam) clampPopup(effect, cam);
      } else if (effect.kind === 'burst') {
        const positions = effect.obj.geometry.attributes.position.array;
        const velocities = /** @type {Float32Array} */ (effect.velocities);
        const gravity = effect.gravity ?? 3;
        for (let p = 0; p < velocities.length / 3; p++) {
          velocities[p * 3 + 1] -= gravity * dt;
          positions[p * 3] += velocities[p * 3] * dt;
          positions[p * 3 + 1] += velocities[p * 3 + 1] * dt;
          positions[p * 3 + 2] += velocities[p * 3 + 2] * dt;
        }
        effect.obj.geometry.attributes.position.needsUpdate = true;
        effect.obj.material.opacity = 1 - t;
      }
    }
  }

  function active() {
    return effects.length;
  }

  function dispose() {
    for (let i = effects.length - 1; i >= 0; i--) {
      removeEffect(effects[i]);
    }
    effects.length = 0;
    scene.remove(slashMesh);
    slashMesh.geometry.dispose();
    slashMesh.material.dispose();
    slashLife = -1;
  }

  return { popup, burst, shimmer, slash, update, active, dispose };
}
