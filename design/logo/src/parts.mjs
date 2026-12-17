// Whisker Walk logo options: the shared drawing parts (palette, lettering, the cream tabby).
// Everything is plain SVG markup as strings. The lettering is drawn, not typed: each letter is a hand-placed centre
// line (a "skeleton") stroked thick with round caps and joins, so no font is loaded and the shapes are the same on
// every machine. Layers: shadow, outline, fill, in that order.

export const C = {
  navy: '#1c2431', navy2: '#222d41', ink: '#1c2431',
  cream: '#f1e0c2', creamHi: '#fbf3e4', stripe: '#d8bd8f', caramel: '#c9975a',
  ear: '#e7a9a0', nose: '#ec8a83', mouth: '#6b4636', blush: '#f2a19b', tongue: '#f07f8c',
  eye: '#7db54a', yellow: '#f2c14e', coral: '#f2806a', mint: '#8fd0a4', sky: '#7cc8ec', pink: '#f4a0c0',
  ground: '#9fbf9c', groundLine: '#7fa87c', white: '#ffffff', shadow: '#0f1520',
};

// ---- lettering ---------------------------------------------------------------------------------------------
// Baseline y = 0, x-height -68, cap and ascender about -100 to -106. Width w is the skeleton's width.
export const GLYPHS = {
  W: { w: 84, d: 'M0,-100 L20,-2 L42,-70 L64,-2 L84,-100' },
  h: { w: 46, d: 'M0,-106 V0 M0,-38 C0,-58 10,-68 24,-68 C38,-68 46,-58 46,-38 V0' },
  i: { w: 0, d: 'M0,-68 V0', dot: [0, -100] },
  s: { w: 40, d: 'M39,-56 C34,-64 27,-68 20,-68 C8,-68 1,-60 1,-50 C1,-39 11,-37 21,-34 C32,-31 40,-27 40,-17 C40,-6 32,0 20,0 C11,0 4,-3 0,-10' },
  k: { w: 40, d: 'M0,-106 V0 M37,-68 L3,-30 M13,-40 L40,0' },
  e: { w: 46, d: 'M2,-32 H46 C46,-54 36,-68 24,-68 C10,-68 1,-53 1,-34 C1,-13 11,0 26,0 C35,0 41,-4 46,-10' },
  r: { w: 34, d: 'M0,-68 V0 M0,-34 C2,-56 15,-69 35,-65' },
  a: { w: 46, d: 'M46,-68 V0 M46,-34 C46,-54 36,-68 23,-68 C10,-68 0,-54 0,-34 C0,-14 10,0 23,0 C36,0 46,-14 46,-34' },
  l: { w: 12, d: 'M0,-106 V-18 C0,-6 4,0 12,0' },
  2: { w: 62, d: 'M3,-76 C6,-92 18,-102 33,-102 C50,-102 61,-90 61,-75 C61,-56 44,-42 3,0 H64' },
};

const BOUNCE_Y = [0, -5, 2, -6, 1, -4, 3, -5, 0, -3, 2, -6];
const BOUNCE_R = [-4, 3, -2, 4, -3, 2, -4, 3, -2, 4, -3, 2];

/**
 * Lay out a line of text. Returns letters with a transform each and the line width.
 * opts: sw stroke width, track extra space, space word space, bounce 0..1, custom { index: glyph } overrides.
 */
export function layout(text, { sw = 20, track = 10, space = 30, bounce = 0, custom = {}, start = 0 } = {}) {
  const letters = [];
  let x = 0;
  let n = start;
  [...text].forEach((ch, idx) => {
    if (ch === ' ') { x += space; return; }
    const g = custom[idx] || GLYPHS[ch];
    if (!g) throw new Error(`no glyph for ${ch}`);
    const dy = BOUNCE_Y[n % BOUNCE_Y.length] * bounce;
    const r = BOUNCE_R[n % BOUNCE_R.length] * bounce;
    letters.push({ ch, g, x, dy, r, idx, n });
    x += g.w + sw + track;
    n++;
  });
  const width = x - sw - track;
  return { letters, width, sw };
}

/** The transform of one laid-out letter, with an optional offset (ox, oy) for the whole line. */
function tf(L, ox, oy) {
  const cx = L.g.w / 2;
  const r = L.r + (L.bat ?? 0);
  if (L.arch) {
    const { R, W } = L.arch;
    const th = (L.x + cx - W / 2) / R;
    const px = W / 2 + R * Math.sin(th);
    const py = R * (1 - Math.cos(th));
    return `translate(${f(ox + px)} ${f(oy + py + L.dy)}) rotate(${f((th * 180) / Math.PI + r)}) translate(${f(-cx)} 0)`;
  }
  return `translate(${f(ox + L.x)} ${f(oy + L.dy)})${r ? ` rotate(${f(r)} ${f(cx)} -40)` : ''}`;
}

/** Bend a laid-out line onto an upward arch of radius R (in place). */
export function arch(line, R) {
  for (const L of line.letters) L.arch = { R, W: line.width };
  return line;
}

/** Tip one letter (by text index) by deg degrees, as if the cat batted it. Returns a copy of the line. */
export function bat(line, idx, deg) {
  return { ...line, letters: line.letters.map((L) => (L.idx === idx ? { ...L, bat: deg, dy: L.dy - 8 } : L)) };
}

export const f = (n) => String(Math.round(n * 100) / 100);

/** One letter's skeleton, as markup with a given stroke colour and width. */
function letterPath(L, stroke, width) {
  const dot = L.g.dot ? `<path d="M${L.g.dot[0]},${L.g.dot[1]} h0.01"/>` : '';
  return `<path d="${L.g.d}"/>${dot}`.replace(/<path /g, `<path stroke="${stroke}" stroke-width="${width}" `);
}

/**
 * Draw a laid-out line. style: { fill | fills[], outline, ow, shadow, sdx, sdy, x, y, id, letterIds }.
 * fills cycles colours per letter. Letters can carry an extra overlay (g.over) drawn after the fill layer.
 */
export function drawLine(line, s) {
  const { sw } = line;
  const ow = s.ow ?? 7;
  const x = s.x ?? 0;
  const y = s.y ?? 0;
  const out = [];
  const layer = (kind, stroke, width, dx, dy) => line.letters.map((L) => {
    const body = L.g.layer ? L.g.layer(kind, stroke, width) : letterPath(L, stroke, width);
    return `<g transform="${tf(L, x + dx, y + dy)}">${body}</g>`;
  }).join('');
  const g0 = '<g fill="none" stroke-linecap="round" stroke-linejoin="round">';
  if (s.shadow) out.push(`${g0}${layer('shadow', s.shadow, sw + 2 * ow, s.sdx ?? 0, s.sdy ?? 8)}</g>`);
  if (s.outline) out.push(`${g0}${layer('outline', s.outline, sw + 2 * ow, 0, 0)}</g>`);
  const fills = s.fills || [s.fill];
  const fillOf = (L) => fills[L.n % fills.length];
  out.push(`${g0}${line.letters.map((L) => {
    const st = fillOf(L);
    const body = L.g.layer ? L.g.layer('fill', st, sw) : letterPath(L, st, sw);
    const idAttr = s.letterIds && s.letterIds[L.idx] ? ` id="${s.letterIds[L.idx]}"` : '';
    return `<g${idAttr} transform="${tf(L, x, y)}">${body}</g>`;
  }).join('')}</g>`);
  const over = line.letters.filter((L) => L.g.over).map((L) => `<g transform="${tf(L, x, y)}">${L.g.over()}</g>`).join('');
  if (over) out.push(over);
  return out.join('\n');
}

/** A whole word's centre-x for a laid-out letter index (by text index). */
export function letterAt(line, idx) {
  return line.letters.find((L) => L.idx === idx);
}

// ---- the cat -----------------------------------------------------------------------------------------------
// Head space: centre of the face at 0,0; cheeks reach x = +-116, ear tips y = -124, chin y = +86.

const EAR_L = 'M-86,-30 C-96,-70 -90,-108 -76,-122 C-68,-130 -58,-127 -50,-118 C-40,-106 -28,-90 -16,-76 Z';
const EAR_L_IN = 'M-74,-46 C-80,-76 -76,-100 -68,-108 C-58,-102 -46,-90 -34,-76 Z';
const HEAD = 'M0,-82 C60,-82 96,-50 98,-4 L116,8 L100,20 L112,36 L92,44 C76,72 42,86 0,86 C-42,86 -76,72 -92,44 L-112,36 L-100,20 L-116,8 L-98,-4 C-96,-50 -60,-82 0,-82 Z';
const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, a, b) => `${f(-Number(a))},${b}`);

/**
 * The cream tabby's head. opts:
 *  outline (colour), ow (outline width), whisk (whisker colour or null), expr ('open'|'wink'|'blink'|'blep'|'winkblep'),
 *  earL / earR (extra rotation in degrees of each ear about its base), small (true: fewer marks for tiny sizes), eye.
 */
export function catHead(o = {}) {
  const ol = o.outline ?? C.navy;
  const ow = o.ow ?? 10;
  const expr = o.expr ?? 'open';
  const small = !!o.small;
  const eye = o.eye ?? C.eye;
  const earRot = (deg, side) => (deg ? ` transform="rotate(${deg} ${side * 52} -52)"` : '');
  const earR = mirror(EAR_L);
  const earRin = mirror(EAR_L_IN);
  const sil = `<path d="${EAR_L}"${earRot(o.earL, -1)}/><path d="${earR}"${earRot(o.earR, 1)}/><path d="${HEAD}"/>`;
  const p = [];
  // outline: the silhouette stroked wide underneath, then the fills
  p.push(`<g fill="${ol}" stroke="${ol}" stroke-width="${ow * 2}" stroke-linejoin="round">${sil}</g>`);
  p.push(`<g fill="${C.cream}">${sil}</g>`);
  p.push(`<path d="${EAR_L_IN}" fill="${C.ear}"${earRot(o.earL, -1)}/><path d="${earRin}" fill="${C.ear}"${earRot(o.earR, 1)}/>`);
  if (!small) {
    p.push(`<g stroke="${C.creamHi}" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M-64,-60 L-58,-82 M-56,-64 L-48,-80"${earRot(o.earL, -1)}/><path d="M64,-60 L58,-82 M56,-64 L48,-80"${earRot(o.earR, 1)}/></g>`);
  }
  // muzzle and chin, a little lighter
  p.push(`<g fill="${C.creamHi}"><ellipse cx="-17" cy="36" rx="24" ry="19"/><ellipse cx="17" cy="36" rx="24" ry="19"/><ellipse cx="0" cy="58" rx="22" ry="15"/></g>`);
  // tabby marks: the forehead M, two side bars, cheek stripes
  const sw = small ? 10 : 7;
  p.push(`<g stroke="${C.caramel}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" fill="none">`
    + '<path d="M-28,-44 L-17,-70 L0,-52 L17,-70 L28,-44"/>'
    + (small ? '' : '<path d="M-50,-62 q5,10 3,20 M50,-62 q-5,10 -3,20"/>')
    + '<path d="M-99,6 C-88,6 -78,9 -70,14 M99,6 C88,6 78,9 70,14"/>'
    + (small ? '' : '<path d="M-101,24 C-90,24 -82,26 -75,30 M101,24 C90,24 82,26 75,30"/>')
    + '</g>');
  if (!small) p.push(`<g fill="${C.blush}" opacity=".6"><ellipse cx="-64" cy="38" rx="13" ry="8"/><ellipse cx="64" cy="38" rx="13" ry="8"/></g>`);
  // eyes
  const openEye = (x) => small
    ? `<ellipse cx="${x}" cy="4" rx="20" ry="24" fill="${C.navy}"/><circle cx="${x + 6}" cy="-5" r="7.5" fill="#fff"/>`
    : `<ellipse cx="${x}" cy="4" rx="19" ry="23" fill="${C.navy}"/><ellipse cx="${x}" cy="5" rx="14.5" ry="18.5" fill="${eye}"/>`
      + `<ellipse cx="${x}" cy="5" rx="7" ry="15" fill="${C.navy}"/><circle cx="${x + 6}" cy="-5" r="6.5" fill="#fff"/><circle cx="${x - 6}" cy="14" r="2.8" fill="#fff"/>`;
  const shutEye = (x) => `<path d="M${x - 17},6 Q${x},-12 ${x + 17},6" stroke="${C.navy}" stroke-width="${small ? 9 : 6.5}" stroke-linecap="round" fill="none"/>`;
  const blinkEye = (x) => `<path d="M${x - 17},2 Q${x},14 ${x + 17},2" stroke="${C.navy}" stroke-width="${small ? 9 : 6.5}" stroke-linecap="round" fill="none"/>`;
  const L = expr === 'blink' ? blinkEye(-38) : openEye(-38);
  const R = expr === 'blink' ? blinkEye(38) : expr === 'wink' || expr === 'winkblep' ? shutEye(38) : openEye(38);
  p.push(L, R);
  // nose, mouth, tongue
  p.push(`<path d="M-11,25 C-11,20 11,20 11,25 C11,30 5,35 0,37 C-5,35 -11,30 -11,25 Z" fill="${C.nose}"/>`);
  if (expr === 'blep' || expr === 'winkblep') p.push(`<path d="M-6,46 C-7,60 7,60 6,46 Z" fill="${C.tongue}" stroke="${C.mouth}" stroke-width="2.5" stroke-linejoin="round"/>`);
  p.push(`<path d="M0,37 V44 M0,44 C-4,52 -15,54 -20,46 M0,44 C4,52 15,54 20,46" stroke="${C.mouth}" stroke-width="${small ? 6 : 4.5}" stroke-linecap="round" fill="none"/>`);
  if (o.whisk && !small) {
    p.push(`<g stroke="${o.whisk}" stroke-width="3.5" stroke-linecap="round" opacity=".9"><path d="M-46,34 L-132,22 M-46,43 L-130,50 M46,34 L132,22 M46,43 L130,50"/></g>`);
  }
  return p.join('\n');
}

/** A front paw seen over a ledge: bottom centre at 0,0, about 50 wide and 38 tall (head-space units). */
export function paw(o = {}) {
  const ol = o.outline ?? C.navy;
  const ow = o.ow ?? 10;
  const d = 'M-25,4 C-27,-24 -15,-36 0,-36 C15,-36 27,-24 25,4 Z';
  return `<path d="${d}" fill="${ol}" stroke="${ol}" stroke-width="${ow * 2}" stroke-linejoin="round"/><path d="${d}" fill="${C.cream}"/>`
    + `<path d="M-8,-12 v10 M8,-12 v10" stroke="${C.caramel}" stroke-width="5" stroke-linecap="round"/>`;
}

/** A paw print (pad and four toes), centred at 0,0, about 34 wide. */
export function pawPrint(fill) {
  return `<g fill="${fill}"><ellipse cx="0" cy="6" rx="12" ry="10"/><ellipse cx="-13" cy="-8" rx="5" ry="6.5"/><ellipse cx="-4.5" cy="-15" rx="5" ry="6.5"/><ellipse cx="4.5" cy="-15" rx="5" ry="6.5"/><ellipse cx="13" cy="-8" rx="5" ry="6.5"/></g>`;
}

/**
 * The cat sitting, seen from the front (the body under the head). Head-space units, the head at 0,0, paws on y = 212.
 * tail: a path d drawn behind the body; tailOver: one drawn over it (each with optional stripes).
 */
export function sittingCat(o = {}) {
  const ol = o.outline ?? C.navy;
  const ow = o.ow ?? 10;
  const body = 'M-72,206 C-94,150 -78,74 -30,58 L30,58 C78,74 94,150 72,206 C40,216 -40,216 -72,206 Z';
  const paws = '<ellipse cx="-27" cy="206" rx="24" ry="13"/><ellipse cx="27" cy="206" rx="24" ry="13"/>';
  const tailStroke = (d, w) => `<path d="${d}" fill="none" stroke="${ol}" stroke-width="${w + ow * 2}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${C.cream}" stroke-width="${w}" stroke-linecap="round"/>`;
  const stripes = (d) => (d ? `<path d="${d}" stroke="${C.caramel}" stroke-width="8" stroke-linecap="round" fill="none"/>` : '');
  const p = [];
  if (o.tail) p.push(tailStroke(o.tail, o.tailW ?? 30), stripes(o.tailStripes));
  p.push(`<g fill="${ol}" stroke="${ol}" stroke-width="${ow * 2}" stroke-linejoin="round"><path d="${body}"/>${paws}</g>`);
  p.push(`<path d="${body}" fill="${C.cream}"/>`);
  p.push(`<path d="M-36,68 C-22,104 22,104 36,68 C28,100 14,138 0,150 C-14,138 -28,100 -36,68 Z" fill="${C.creamHi}"/>`);
  p.push(`<g stroke="${C.caramel}" stroke-width="8" stroke-linecap="round" fill="none"><path d="M-74,118 q14,4 22,14 M-80,148 q14,4 22,12 M74,118 q-14,4 -22,14 M80,148 q-14,4 -22,12"/></g>`);
  p.push(`<g stroke="${ol}" stroke-width="5" stroke-linecap="round" fill="none" opacity=".55"><path d="M-46,128 C-50,160 -52,180 -50,198 M46,128 C50,160 52,180 50,198 M0,150 V198"/></g>`);
  p.push(`<g fill="${C.cream}">${paws}</g>`);
  p.push(`<g stroke="${C.caramel}" stroke-width="4.5" stroke-linecap="round"><path d="M-33,200 v8 M-21,200 v8 M21,200 v8 M33,200 v8"/></g>`);
  if (o.tailOver) p.push(tailStroke(o.tailOver, o.tailW ?? 30), stripes(o.tailOverStripes));
  p.push(catHead(o));
  return p.join('\n');
}

/**
 * The cat walking, seen from the side, facing right, with a front-facing head (like the splash's cat).
 * Feet on y = 0, body centre near x = 0. raise: lift the near front paw (degrees forward), as a wave or a step.
 */
export function walkingCat(o = {}) {
  const ol = o.outline ?? C.navy;
  const ow = o.ow ?? 10;
  const legD = (x, rot, len = 70) => ({ d: `M0,0 V${len}`, t: `translate(${x} -78) rotate(${rot})` });
  const far = [legD(-66, -16), legD(66, 14)];
  const near = [legD(-44, 18), o.raise ? { d: 'M0,0 V56', t: `translate(84 -92) rotate(${-o.raise})` } : legD(84, -12)];
  const torso = 'M-96,-100 C-96,-140 -40,-150 20,-146 C80,-142 112,-122 110,-92 C108,-62 70,-56 10,-58 C-50,-60 -96,-62 -96,-100 Z';
  const tail = 'M-88,-112 C-130,-120 -150,-160 -134,-196 C-126,-214 -106,-214 -104,-200';
  const legS = (L, col, w) => `<path transform="${L.t}" d="${L.d}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const p = [];
  if (o.shadowOp !== 0) p.push(`<ellipse cx="6" cy="2" rx="104" ry="9" fill="${C.shadow}" opacity="${o.shadowOp ?? 0.3}"/>`);
  // one outline under everything, so the joins merge
  p.push(`<path d="${tail}" fill="none" stroke="${ol}" stroke-width="${28 + ow * 2}" stroke-linecap="round"/>`);
  p.push([...far, ...near].map((L) => legS(L, ol, 26 + ow * 2)).join(''));
  p.push(`<path d="${torso}" fill="${ol}" stroke="${ol}" stroke-width="${ow * 2}" stroke-linejoin="round"/>`);
  p.push(`<path d="${tail}" fill="none" stroke="${C.cream}" stroke-width="28" stroke-linecap="round"/>`);
  p.push(`<path d="M-118,-128 l-16,2 M-136,-158 l-16,-4 M-130,-188 l-14,-10" stroke="${C.caramel}" stroke-width="8" stroke-linecap="round"/>`);
  p.push(far.map((L) => legS(L, '#dcc39c', 26)).join(''));
  p.push(`<path d="${torso}" fill="${C.cream}"/>`);
  p.push(`<path d="M-60,-66 C-20,-56 40,-54 84,-64 C60,-76 -40,-78 -60,-66 Z" fill="${C.creamHi}"/>`);
  p.push(`<g stroke="${C.caramel}" stroke-width="9" stroke-linecap="round" fill="none"><path d="M-62,-136 q8,16 2,32 M-30,-142 q8,16 2,32 M2,-144 q8,16 2,32 M34,-142 q8,16 2,30"/></g>`);
  const [back, front] = near;
  p.push(legS(back, C.cream, 26), o.raise ? '' : legS(front, C.cream, 26));
  p.push(`<g transform="translate(112 -164) scale(.74)">${catHead(o)}</g>`);
  // a raised paw is drawn over the face (as in the splash), with its own outline
  if (o.raise) p.push(legS(front, ol, 26 + ow * 2), legS(front, C.cream, 26), `<g transform="${front.t}"><path d="M-6,50 v-9 M6,50 v-9" stroke="${C.caramel}" stroke-width="4.5" stroke-linecap="round"/></g>`);
  return p.join('\n');
}

/** An SVG document. */
export function svgDoc(vb, body, { bg, title, rx } = {}) {
  const [x, y, w, h] = vb;
  const back = bg ? `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx ? ` rx="${rx}"` : ''} fill="${bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(f).join(' ')}" width="${f(w)}" height="${f(h)}">\n<title>${title ?? 'Whisker Walk'}</title>\n${back}\n${body}\n</svg>\n`;
}
