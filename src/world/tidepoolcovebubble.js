// TIDEPOOL COVE: Button's picture over his head: a small emoji in a round white bubble (the Hollow's drawing; no canvas under test, so the bubble is then an empty sprite). The story's icon bubble:
// Button never talks, he points and hums, and the picture says what he wants (a shell) or feels (happy, at home). Made on first use only, so a walk without the story draws nothing of it.
import * as THREE from 'three';

export const BUBBLE_ICON = Object.freeze({ shell: '\u{1F41A}', heart: '\u{1F49B}', house: '\u{1F3E0}' });
/** The camera distance (m) under which the bubble is gone, and over which it is whole. */
export const NEAR_MIN = 1.5, NEAR_FULL = 3;

export function makeBubble() {
  const cv = globalThis.document?.createElement?.('canvas');
  const ok = !!cv?.getContext?.('2d');
  if (ok) cv.width = cv.height = 128;
  const tex = ok ? new THREE.CanvasTexture(cv) : null;
  if (tex) tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, fog: false });
  const sprite = new THREE.Sprite(mat);
  Object.assign(sprite.userData, { noMerge: true, noCast: true, noContactShadow: true });
  sprite.name = 'tidepoolcove:button:bubble';
  sprite.scale.set(0.8, 0.8, 1);
  sprite.userData.fade = 0; // the life's fade (0 to 1); the draw below also thins it out when the camera is close, so the picture never fills the view (world faults 2026-12-23)
  sprite.onBeforeRender = (_r, _s, cam) => { const d = cam.position.distanceTo(sprite.position); mat.opacity = sprite.userData.fade * Math.min(1, Math.max(0, (d - NEAR_MIN) / (NEAR_FULL - NEAR_MIN))); };
  sprite.visible = false;
  let shown = /** @type {string | null} */ (null);
  return {
    sprite,
    show(/** @type {keyof typeof BUBBLE_ICON} */ name) {
      if (shown === name) return;
      shown = name;
      if (!ok) return;
      const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
      c.clearRect(0, 0, 128, 128);
      c.fillStyle = 'rgba(255,255,255,.96)';
      c.beginPath(); c.arc(64, 60, 52, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(44, 100); c.lineTo(64, 126); c.lineTo(80, 98); c.fill();
      c.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000';
      c.fillText(BUBBLE_ICON[name], 64, 64);
      /** @type {THREE.CanvasTexture} */ (tex).needsUpdate = true;
    },
    dispose() { tex?.dispose(); mat.dispose(); },
  };
}
