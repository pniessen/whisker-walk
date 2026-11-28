// (Pass 13 adds six cells: a regatta sail, a bunting pennant, a wreath and its bow, a Hanukkah lamp and the keeper's cat sitting up.)
// LIGHTHOUSE POINT: BEAUTY PASS 12, the little shapes (2026-11-28). One small canvas atlas of drawn silhouettes for the pooled normal-blend Points (lighthousetide.js and
// lighthouseseasons.js), so a starfish reads as a starfish and the keeper's cat as a sleeping cat instead of a coloured dot. A point's kind (an attribute) picks a cell. CanvasTexture only,
// one texture shared by both pools, no new three.js symbol (the Points materials are the three.js ones the modules already make). Cells are 64 px, white shapes with grey detail,
// tinted by the vertex colour.
import * as THREE from 'three';

export const KIND = Object.freeze({ dot: 0, star: 1, crab: 2, cat: 3, bottle: 4, gull: 5, kite: 6, dolphin: 7, dolphinL: 8, mug: 9, hat: 10, scarf: 11, wisp: 12, bud: 13, egg: 14, tuft: 15, sail: 16, flag: 17, wreath: 18, lamp: 19, catUp: 20, bow: 21 });
const CELLS = 22; const PX = 64;
const g = (v) => `rgb(${v},${v},${v})`;
const draw = {
  [KIND.dot]: (x) => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); },
  [KIND.star]: (x) => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 11 : 29; x.lineTo(32 + Math.cos(a) * r, 33 + Math.sin(a) * r); } x.closePath(); x.fill(); x.fillStyle = g(205); x.beginPath(); x.arc(32, 33, 7, 0, 7); x.fill(); },
  [KIND.crab]: (x) => { x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.ellipse(32, 38, 20, 13, 0, 0, 7); x.fill(); for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(32 + s * 16, 40 + k * 4); x.lineTo(32 + s * 28, 46 + k * 4); x.stroke(); } x.beginPath(); x.moveTo(32 + s * 14, 30); x.lineTo(32 + s * 22, 20); x.stroke(); x.beginPath(); x.arc(32 + s * 22, 14, 8, 0, 7); x.fill(); } x.fillStyle = g(70); for (const s of [-1, 1]) { x.beginPath(); x.arc(32 + s * 5, 31, 2.6, 0, 7); x.fill(); } },
  [KIND.cat]: (x) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(30, 44, 26, 15, 0, 0, 7); x.fill(); x.beginPath(); x.arc(48, 34, 12, 0, 7); x.fill(); for (const d of [0, 10]) { x.beginPath(); x.moveTo(40 + d, 28); x.lineTo(43 + d, 14); x.lineTo(50 + d, 26); x.fill(); } x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(8, 50); x.quadraticCurveTo(4, 56, 20, 58); x.stroke(); x.strokeStyle = g(150); x.lineWidth = 3; for (const u of [20, 28, 36]) { x.beginPath(); x.moveTo(u, 34); x.lineTo(u + 4, 46); x.stroke(); } x.fillStyle = g(120); x.fillRect(46, 34, 8, 2); },
  [KIND.bottle]: (x) => { x.save(); x.translate(32, 32); x.rotate(-0.7); x.fillStyle = '#fff'; x.fillRect(-9, -8, 18, 30); x.fillRect(-4, -24, 8, 18); x.fillStyle = g(150); x.fillRect(-5, -28, 10, 6); x.fillStyle = g(235); x.fillRect(-6, 4, 12, 12); x.restore(); },
  [KIND.gull]: (x) => { x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.ellipse(32, 38, 18, 12, 0, 0, 7); x.fill(); x.beginPath(); x.arc(47, 28, 8, 0, 7); x.fill(); x.fillStyle = g(150); x.beginPath(); x.moveTo(54, 26); x.lineTo(62, 29); x.lineTo(54, 31); x.fill(); x.fillStyle = g(110); x.beginPath(); x.moveTo(14, 34); x.lineTo(2, 44); x.lineTo(16, 44); x.fill(); },
  [KIND.kite]: (x) => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 4); x.lineTo(54, 28); x.lineTo(32, 60); x.lineTo(10, 28); x.closePath(); x.fill(); x.strokeStyle = g(170); x.lineWidth = 2; x.beginPath(); x.moveTo(32, 4); x.lineTo(32, 60); x.moveTo(10, 28); x.lineTo(54, 28); x.stroke(); },
  [KIND.dolphin]: (x) => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(2, 50); x.quadraticCurveTo(14, 10, 40, 16); x.quadraticCurveTo(52, 20, 62, 32); x.lineTo(50, 30); x.quadraticCurveTo(40, 40, 28, 52); x.quadraticCurveTo(16, 56, 2, 50); x.fill(); x.beginPath(); x.moveTo(24, 17); x.lineTo(30, 3); x.lineTo(36, 17); x.fill(); x.beginPath(); x.moveTo(4, 48); x.lineTo(2, 60); x.lineTo(14, 52); x.fill(); x.fillStyle = g(215); x.beginPath(); x.ellipse(30, 44, 16, 6, 0.4, 0, 7); x.fill(); },
  [KIND.mug]: (x) => { x.fillStyle = '#fff'; x.fillRect(14, 20, 32, 34); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(48, 36, 9, -1.5, 1.5); x.stroke(); x.fillStyle = g(120); x.fillRect(14, 20, 32, 5); },
  [KIND.hat]: (x) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(32, 40, 30, 9, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(32, 30, 16, 17, 0, Math.PI, 0); x.fill(); x.fillRect(16, 30, 32, 8); x.fillStyle = g(140); x.fillRect(16, 31, 32, 4); },
  [KIND.scarf]: (x) => { x.fillStyle = '#fff'; x.fillRect(8, 6, 22, 14); x.fillRect(14, 6, 14, 50); x.fillStyle = g(150); for (const y of [14, 26, 38, 50]) x.fillRect(14, y, 14, 5); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(14 + i * 4, 56, 2, 6); },
  [KIND.wisp]: (x) => { x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(32, 60); x.bezierCurveTo(10, 46, 54, 36, 30, 22); x.bezierCurveTo(22, 14, 34, 8, 40, 4); x.stroke(); },
  [KIND.bud]: (x) => { x.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; x.beginPath(); x.arc(32 + Math.cos(a) * 13, 32 + Math.sin(a) * 13, 11, 0, 7); x.fill(); } x.fillStyle = g(150); x.beginPath(); x.arc(32, 32, 7, 0, 7); x.fill(); },
  [KIND.egg]: (x) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(32, 36, 12, 15, 0, 0, 7); x.fill(); x.fillStyle = g(180); x.beginPath(); x.ellipse(32, 52, 26, 8, 0, 0, 7); x.fill(); },
};
draw[KIND.tuft] = (x) => { x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineCap = 'round'; for (const [a, b] of [[-14, 26], [-4, 36], [8, 30], [18, 22]]) { x.beginPath(); x.moveTo(32 + a * 0.3, 58); x.quadraticCurveTo(32 + a * 0.6, 40, 32 + a, 58 - b); x.stroke(); } };
draw[KIND.sail] = (x) => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(34, 4); x.lineTo(34, 44); x.lineTo(58, 44); x.closePath(); x.fill(); x.beginPath(); x.moveTo(30, 12); x.lineTo(30, 44); x.lineTo(10, 44); x.closePath(); x.fill(); x.beginPath(); x.moveTo(4, 48); x.lineTo(60, 48); x.lineTo(52, 60); x.lineTo(12, 60); x.closePath(); x.fill(); x.fillStyle = g(150); x.fillRect(31, 4, 3, 44); x.fillStyle = g(205); x.fillRect(8, 48, 52, 3); };
draw[KIND.flag] = (x) => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(6, 6); x.lineTo(58, 6); x.lineTo(32, 60); x.closePath(); x.fill(); x.fillStyle = g(205); x.beginPath(); x.moveTo(20, 6); x.lineTo(44, 6); x.lineTo(32, 32); x.closePath(); x.fill(); x.fillStyle = g(120); x.fillRect(4, 3, 56, 4); };
draw[KIND.wreath] = (x) => { x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.arc(32, 32, 22, 0, 7); x.stroke(); x.strokeStyle = g(205); x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 22, 0.4, 2.6); x.stroke(); x.fillStyle = g(150); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; x.beginPath(); x.arc(32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22, 3, 0, 7); x.fill(); } };
draw[KIND.lamp] = (x) => { x.fillStyle = '#fff'; x.fillRect(12, 56, 40, 5); x.fillRect(30, 34, 4, 24); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(32, 36, 22, 0, Math.PI); x.stroke(); for (let i = 0; i < 9; i++) { const u = 10 + i * 5.5; const top = i === 4 ? 16 : 26; x.fillStyle = '#fff'; x.fillRect(u - 1.6, top, 3.2, i === 4 ? 24 : 14 + (4 - Math.abs(i - 4)) * 1.5); x.fillStyle = g(235); x.beginPath(); x.ellipse(u, top - 3, 2.2, 3.4, 0, 0, 7); x.fill(); } };
draw[KIND.catUp] = (x) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(28, 48, 20, 13, 0, 0, 7); x.fill(); x.beginPath(); x.arc(42, 26, 12, 0, 7); x.fill(); for (const d of [0, 11]) { x.beginPath(); x.moveTo(32 + d, 20); x.lineTo(36 + d, 5); x.lineTo(43 + d, 18); x.fill(); } x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(8, 54); x.quadraticCurveTo(2, 60, 18, 61); x.stroke(); x.fillStyle = g(235); x.beginPath(); x.ellipse(36, 44, 7, 9, 0, 0, 7); x.fill(); x.fillStyle = g(110); for (const d of [-4, 4]) { x.beginPath(); x.arc(42 + d, 26, 1.8, 0, 7); x.fill(); } };
draw[KIND.bow] = (x) => { x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(32, 30); x.quadraticCurveTo(32 + s * 30, 6, 32 + s * 28, 28); x.quadraticCurveTo(32 + s * 30, 46, 32, 30); x.fill(); } x.beginPath(); x.moveTo(30, 32); x.lineTo(22, 58); x.lineTo(30, 52); x.fill(); x.beginPath(); x.moveTo(34, 32); x.lineTo(42, 58); x.lineTo(34, 52); x.fill(); x.fillStyle = g(180); x.beginPath(); x.arc(32, 30, 5, 0, 7); x.fill(); };
draw[KIND.dolphinL] = (x) => { x.translate(PX, 0); x.scale(-1, 1); draw[KIND.dolphin](x); };

/** The shared atlas texture (a CanvasTexture; the caller disposes it). */
export function atlasTex() {
  const c = document.createElement('canvas'); c.width = PX * CELLS; c.height = PX;
  const x = c.getContext('2d');
  if (x?.save) for (let k = 0; k < CELLS; k++) { const f = draw[k]; if (!f) continue; x.save(); x.translate(k * PX, 0); x.beginPath(); x.rect(0, 0, PX, PX); x.clip(); f(x); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Makes a solid Points material pick its cell by the `aKind` attribute (and keep its aSize); `crisp` for the little bodies. */
export function patchAtlas(material, { size = true, crisp = true } = {}) {
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', `${size ? 'attribute float aSize;\n' : ''}attribute float aKind;\nvarying float vKind;\nvoid main() {\nvKind = aKind;`);
    if (size) sh.vertexShader = sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vKind;\nvoid main() {').replace('#include <map_particle_fragment>', `vec4 mapTexel = texture2D(map, vec2((gl_PointCoord.x + vKind) / ${CELLS}.0, 1.0 - gl_PointCoord.y)); diffuseColor *= mapTexel;${crisp ? '\ndiffuseColor.a = smoothstep(0.3, 0.6, diffuseColor.a);' : ''}`);
  };
}
