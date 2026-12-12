// The Market's little painted people (marketrhythm.js's porters and shoppers, marketfest.js's parade, marketstreet.js's artist), drawn
// smooth and rounded in a 32 x 32 cell, feet at the bottom: round heads with faces, round-ended arms and legs, a soft shadow underfoot.

/** @typedef {CanvasRenderingContext2D} G */
/** @typedef {{ shirt: string, hair?: string, step?: number, arms?: string, bag?: boolean, crouch?: boolean }} Look */
const SKIN = '#ecbc94';
const TROUSER = '#4a4a5c';
const SHOE = '#2a2420';

/** A filled ellipse. @param {G} g @param {string | CanvasGradient} c @param {number} x @param {number} y @param {number} rx @param {number} ry */
export function oval(g, c, x, y, rx, ry) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); }

/** A round-ended stroke through points. @param {G} g @param {string} c @param {number} w @param {number[]} p x0, y0, x1, y1, ... */
export function limb(g, c, w, p) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
}

/** A rounded box. @param {G} g @param {string | CanvasGradient} c @param {number} x @param {number} y @param {number} w @param {number} h @param {number} r */
export function soft(g, c, x, y, w, h, r) {
  g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.fill();
}

/** A head with hair and a friendly face. @param {G} g @param {number} x @param {number} y @param {string} hair */
export function head(g, x, y, hair) {
  oval(g, hair, x, y - 0.5, 5.4, 5.6);
  oval(g, SKIN, x, y + 0.5, 4.7, 5);
  g.fillStyle = hair; g.beginPath(); g.ellipse(x, y - 2, 5.1, 3.6, 0, Math.PI * 0.95, Math.PI * 2.05); g.quadraticCurveTo(x + 1, y - 2.2, x - 5, y - 1.2); g.fill();
  oval(g, '#2a2018', x - 1.8, y + 0.8, 0.65, 0.8); oval(g, '#2a2018', x + 1.8, y + 0.8, 0.65, 0.8);
  oval(g, 'rgba(230,110,100,0.35)', x - 2.9, y + 2.4, 1, 0.7); oval(g, 'rgba(230,110,100,0.35)', x + 2.9, y + 2.4, 1, 0.7);
  g.strokeStyle = '#8a4a38'; g.lineWidth = 0.6; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + 2.2, 1.5, 0.4, Math.PI - 0.4); g.stroke();
}

/** A person. step 0 stands, 1 strides, 2 passes; arms 'down' | 'up' | 'carry' | 'out' | 'wave'. @param {G} g @param {Look} o */
export function person(g, { shirt, hair = '#4a3020', step = 0, arms = 'down', bag = false, crouch = false }) {
  oval(g, 'rgba(30,22,18,0.28)', 16, 30.5, 9, 1.5);
  g.save(); g.translate(0, crouch ? 8 : 0);
  if (crouch) { limb(g, TROUSER, 3.6, [13, 17, 9.5, 19.5, 12, 21.5]); limb(g, TROUSER, 3.6, [19, 17, 22.5, 19.5, 20, 21.5]); oval(g, SHOE, 11.5, 22, 2.8, 1.5); oval(g, SHOE, 20.5, 22, 2.8, 1.5); } else {
    const spread = step === 1 ? 3.2 : step === 2 ? 0.2 : 1.4;
    for (const side of [-1, 1]) { limb(g, TROUSER, 3.6, [16 + side * 2.4, 21, 16 + side * (2.4 + spread), 29]); oval(g, SHOE, 16 + side * (2.9 + spread), 30, 2.7, 1.5); }
  }
  const arm = (/** @type {number[]} */ p) => { limb(g, 'rgba(0,0,0,0.22)', 4, p); limb(g, shirt, 3.2, p); oval(g, SKIN, p[p.length - 2], p[p.length - 1], 1.7, 1.7); };
  soft(g, shirt, 10.2, 11, 11.6, 12, 4.2);
  const shade = g.createLinearGradient(10, 0, 22, 0);
  shade.addColorStop(0, 'rgba(255,255,255,0.22)'); shade.addColorStop(0.45, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,0,0,0.28)');
  soft(g, shade, 10.2, 11, 11.6, 12, 4.2);
  if (arms === 'up' || arms === 'carry') { arm([11.5, 14, 8.4, 10, 9, 3]); arm([20.5, 14, 23.6, 10, 23, 3]); } else if (arms === 'out') { arm([11.5, 14, 7, 16, 3, 14]); arm([20.5, 14, 25, 16, 29, 14]); } else if (arms === 'wave') { arm([11.5, 14, 8.5, 18, 8.8, 21.5]); arm([20.5, 14, 24.5, 10, 24, 3]); } else { arm([11.5, 14, 8.6, 18, 8.8, 22]); arm([20.5, 14, 23.4, 18, 23.2, 22]); }
  head(g, 16, 7, hair);
  if (bag) { g.strokeStyle = '#a8803c'; g.lineWidth = 1.2; g.beginPath(); g.arc(26, 22, 2.4, Math.PI, 0); g.stroke(); soft(g, '#c8a060', 22.6, 21.5, 7, 7.6, 2); }
  g.restore();
}
