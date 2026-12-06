// "The view finds a bare spike": what she sees through the mended telescope, the tower top drawn close, with the weathervane,
// an empty spike beside it and the dotted shape of what is missing. No words. Built node by node (no HTML string); it goes
// when she hops down, and every tap goes through it.
const NS = 'http://www.w3.org/2000/svg';
const INK = '#1c1a2e', STONE = '#8c8798', GOLD = '#e8b23a';

/** @param {Document | null | undefined} doc */
export function createSpyglass(doc) {
  let el = /** @type {HTMLElement | null} */ (null);
  let open = false;
  const can = typeof doc?.createElementNS === 'function' && typeof doc.createElement === 'function';
  const node = (/** @type {Element} */ into, /** @type {string} */ tag, /** @type {Record<string, string | number>} */ attrs) => {
    const n = /** @type {Document} */ (doc).createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    into.appendChild(n);
    return n;
  };
  function picture() {
    const box = /** @type {Document} */ (doc).createElement('div');
    box.className = 'magpie-spyglass';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Through the telescope: an empty spike on the clock tower, beside the weathervane');
    box.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(60px + env(safe-area-inset-top));width:min(80vw,320px,48vh);' +
      'aspect-ratio:1;border-radius:50%;overflow:hidden;border:7px solid #b98d34;box-shadow:0 0 0 3px #4a3614,0 8px 30px rgba(0,0,0,0.5);pointer-events:none;z-index:3';
    const svg = /** @type {Document} */ (doc).createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 200 200');
    svg.setAttribute('style', 'display:block;width:100%;height:100%');
    box.appendChild(svg);
    node(svg, 'rect', { x: 0, y: 0, width: 200, height: 200, fill: '#e39a76' });
    node(svg, 'rect', { x: 0, y: 0, width: 200, height: 90, fill: '#9a83ad' });
    node(svg, 'path', { d: 'M30 200V158H170V200Z', fill: STONE, stroke: INK, 'stroke-width': 3 });
    node(svg, 'path', { d: 'M22 158H178V148H22Z', fill: '#a39eb0', stroke: INK, 'stroke-width': 3 });
    // the weathervane: its mast, its arms and its arrow
    node(svg, 'path', { d: 'M72 148V40M50 92H94M72 56H40L48 49M40 56L48 63M72 56H106', fill: 'none', stroke: INK, 'stroke-width': 4 });
    node(svg, 'circle', { cx: 72, cy: 38, r: 5, fill: GOLD, stroke: INK, 'stroke-width': 2 });
    // the bare spike, and the shape of what belongs there
    node(svg, 'path', { class: 'spike', d: 'M138 148L142 104L146 148Z', fill: INK });
    node(svg, 'circle', { cx: 142, cy: 102, r: 4, fill: GOLD });
    node(svg, 'path', {
      class: 'ghost', d: 'M122 80Q124 68 132 70L134 60L139 66Q142 70 140 76Q150 82 160 66Q172 74 164 90Q154 100 134 96Q122 92 122 80Z',
      fill: 'none', stroke: '#fff6c8', 'stroke-width': 2.5, 'stroke-dasharray': '5 4',
    });
    node(svg, 'path', { d: 'M170 104l3 8 8 3-8 3-3 8-3-8-8-3 8-3z', fill: '#fff6c8' });
    return box;
  }
  return {
    get open() { return open; },
    get el() { return el; },
    show() {
      if (open) return;
      open = true;
      if (!can) return;
      el = picture();
      (/** @type {Document} */ (doc).getElementById('hud') ?? /** @type {Document} */ (doc).body)?.appendChild(el);
    },
    close() {
      open = false;
      el?.remove();
      el = null;
    },
  };
}
