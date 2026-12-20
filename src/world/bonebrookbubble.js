// BONEBROOK VALLEY (slice 3: the story). The picture bubble over Digby or Dottie: an emoji in a round white bubble (the same drawing as Burdock's, hollowlife.js), kept here so the life file stays small.
// Nobody in Bonebrook talks: they point, hum and rumble, and this is what they are thinking about. Part of the lazy stage; no canvas under test, so the bubble is then an empty sprite.
import * as THREE from 'three';

export const BUBBLE_ICON = Object.freeze({ map: '\u{1F5FA}️', bone: '\u{1F9B4}', spark: '✨', paw: '\u{1F43E}', leaf: '\u{1F33F}', heart: '\u{1F497}' });
/** @typedef {keyof typeof BUBBLE_ICON} Icon */

export function makeBubble(/** @type {string} */ name) {
  const cv = globalThis.document?.createElement?.('canvas');
  const ok = !!cv?.getContext?.('2d');
  if (ok) cv.width = cv.height = 128;
  const tex = ok ? new THREE.CanvasTexture(cv) : null;
  if (tex) tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, fog: false });
  const sprite = new THREE.Sprite(mat);
  Object.assign(sprite.userData, { noMerge: true, noCast: true, noContactShadow: true });
  sprite.name = `bonebrook:${name}:bubble`;
  sprite.scale.set(0.9, 0.9, 1);
  sprite.visible = false;
  let shown = /** @type {string | null} */ (null);
  return {
    sprite,
    show(/** @type {Icon} */ icon) {
      if (shown === icon) return;
      shown = icon;
      if (!ok) return;
      const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
      c.clearRect(0, 0, 128, 128);
      c.fillStyle = 'rgba(255,255,255,.96)';
      c.beginPath(); c.arc(64, 60, 52, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(44, 100); c.lineTo(64, 126); c.lineTo(80, 98); c.fill();
      c.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000';
      c.fillText(BUBBLE_ICON[icon], 64, 64);
      /** @type {THREE.CanvasTexture} */ (tex).needsUpdate = true;
    },
    dispose() { tex?.dispose(); mat.dispose(); },
  };
}
