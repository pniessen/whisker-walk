// The flat drawings: the balloon (the 2-D map's mark and the flight), a stop's postcard and the flight's sea and sky. SVG built node
// by node (no markup strings, nothing for an HTML sink).
const NS = 'http://www.w3.org/2000/svg';

/** @param {Document} doc @param {string} tag @param {Record<string, string | number>} [attrs] @param {Node[]} [kids] */
export function svg(doc, tag, attrs = {}, kids = []) {
  const el = doc.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const k of kids) el.appendChild(k);
  return el;
}

/** The patched balloon, about 80 wide: the crown at y -80, the basket's foot at y 40. @param {Document} doc */
export function balloonArt(doc) {
  const p = (/** @type {string} */ d, /** @type {string} */ fill) => svg(doc, 'path', { d, fill });
  const eye = (/** @type {number} */ cx) => svg(doc, 'circle', { cx, cy: 21, r: 1.4, fill: '#33261c' });
  return svg(doc, 'g', {}, [
    p('M0 -80 C28 -80 40 -60 40 -42 C40 -20 18 -4 10 10 L-10 10 C-18 -4 -40 -20 -40 -42 C-40 -60 -28 -80 0 -80 Z', '#d9534f'),
    p('M0 -80 C14 -76 20 -60 20 -42 C20 -20 10 -4 5 10 L-5 10 C-10 -4 -20 -20 -20 -42 C-20 -60 -14 -76 0 -80 Z', '#f4d58d'),
    p('M0 -80 C5 -70 7 -56 7 -42 C7 -20 3 -4 2 10 L-2 10 C-3 -4 -7 -20 -7 -42 C-7 -56 -5 -70 0 -80 Z', '#5b8fb9'),
    p('M-32 -50 h13 v12 h-13 Z', '#b07cc6'), p('M17 -34 h12 v13 h-12 Z', '#7fae6e'),
    svg(doc, 'path', { d: 'M-9 10 L-11 24 M9 10 L11 24', stroke: '#5f4a33', 'stroke-width': 2.5, fill: 'none' }),
    p('M-8 24 L-8 13 L-4 17 L4 17 L8 13 L8 24 Z', '#c9853f'), eye(-3), eye(3), // Juniper, peeping over the rim
    p('M-14 24 h28 l-3 16 h-22 Z', '#a9743f'), p('M-15 23 h30 v4 h-30 Z', '#7b4f28'),
  ]);
}

/** A stop's postcard: sky, hills and a few trees in the practice stop's autumn colours. @param {Document} doc */
export function postcardArt(doc) {
  const kids = [
    svg(doc, 'rect', { width: 160, height: 100, fill: '#a9cbe8' }),
    svg(doc, 'circle', { cx: 128, cy: 24, r: 12, fill: '#ffd98a' }),
    svg(doc, 'path', { d: 'M0 62 Q40 40 82 60 T160 54 V100 H0 Z', fill: '#b9a84e' }),
    svg(doc, 'path', { d: 'M0 78 Q60 62 100 78 T160 76 V100 H0 Z', fill: '#98963f' }),
    svg(doc, 'path', { d: 'M74 100 L80 74 L86 74 L96 100 Z', fill: '#d2ae7c' }),
  ];
  for (const [x, y, r, c] of /** @type {[number, number, number, string][]} */ ([[22, 58, 13, '#c4452d'], [44, 64, 10, '#e39b2f'], [118, 66, 12, '#d8702a'], [143, 68, 9, '#e8bd3c']])) {
    kids.push(svg(doc, 'rect', { x: x - 2, y: y + r - 4, width: 4, height: 12, fill: '#6f4a2c' }), svg(doc, 'circle', { cx: x, cy: y, r, fill: c }));
  }
  return svg(doc, 'svg', { viewBox: '0 0 160 100', width: '100%', 'aria-hidden': 'true' }, kids);
}

/** The sea under a wide sky: drawn once; the flight moves the clouds and the balloon. @param {Document} doc */
export function skyArt(doc) {
  const cloud = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ k) => svg(doc, 'g', { transform: `translate(${x} ${y}) scale(${k})` },
    [[0, 0, 22], [24, -10, 26], [52, 0, 20], [26, 6, 24]].map(([cx, cy, r]) => svg(doc, 'circle', { cx, cy, r, fill: '#fff' })));
  const waves = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 12; i++) waves.push(svg(doc, 'path', { d: `M${i * 90 + (row % 2) * 40} ${440 + row * 40} q14 -10 28 0 t28 0`, stroke: '#bfe3ea', 'stroke-width': 4, fill: 'none' }));
  const clouds = svg(doc, 'g', { 'data-tour-clouds': '' }, [cloud(60, 90, 1.2), cloud(420, 170, 0.8), cloud(700, 70, 1), cloud(940, 220, 1.3), cloud(260, 300, 0.7)]);
  const flyer = svg(doc, 'g', { 'data-tour-flyer': '', transform: 'translate(400 300) scale(1.8)' }, [balloonArt(doc)]);
  return svg(doc, 'svg', { viewBox: '0 0 800 600', width: '100%', height: '100%', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, [
    svg(doc, 'rect', { x: -400, y: -400, width: 1600, height: 1400, fill: '#9fd0ee' }),
    svg(doc, 'rect', { x: -400, y: 410, width: 1600, height: 600, fill: '#4f93ac' }),
    ...waves, clouds, flyer,
  ]);
}
