// Atlas map SVG art: continents as soft shapes, stops as circles, Europe inset.
// Flat vector drawing: no images, no flags, just shapes and labels from the word sets.

/** @param {Document} doc @param {string} tag @param {Record<string, string | number>} attrs @param {string | Node | Node[]} [children] @return {SVGElement} */
function svg(doc, tag, attrs, children = []) {
  const el = doc.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v)); // (the same as setAttributeNS(null, ...) for SVG attributes, and the test page has it)
  }
  // Children: a string is the element's text; elements are appended. (No createTextNode or Node: plain text and plain objects work on every page.)
  if (typeof children === 'string') {
    el.textContent = children;
  } else {
    for (const child of Array.isArray(children) ? children : [children]) {
      if (typeof child === 'string') el.textContent = (el.textContent ?? '') + child;
      else if (child && typeof child === 'object') el.appendChild(child);
    }
  }
  return el;
}

// Continent shapes as SVG paths. Simplified from real maps, non-stereotypical.
const SHAPES = {
  northAmerica: 'M -120 20 L -110 15 L -100 20 L -95 15 L -90 25 L -85 20 L -80 30 L -75 25 L -70 35 L -60 30 L -55 20 L -65 10 L -75 15 L -85 10 L -95 5 L -105 10 L -115 15 Z',
  southAmerica: 'M -80 0 L -70 -5 L -60 -15 L -65 -25 L -75 -30 L -80 -20 L -85 -10 Z',
  africa: 'M 10 35 L 30 30 L 40 25 L 50 20 L 55 10 L 50 0 L 55 -10 L 50 -20 L 40 -25 L 30 -20 L 20 -15 L 15 -5 L 10 5 L 8 20 Z',
  europe: 'M -10 55 L 0 55 L 10 50 L 15 52 L 20 50 L 25 48 L 30 50 L 35 48 L 40 50 L 35 55 L 25 55 L 15 58 L 5 58 L -5 56 Z',
  asia: 'M 60 50 L 90 48 L 120 50 L 140 45 L 150 55 L 130 60 L 100 60 L 70 58 Z',
  australia: 'M 120 -15 L 155 -20 L 155 -40 L 120 -35 Z',
  greenland: 'M -50 70 L -35 72 L -30 65 L -45 68 Z',
};

/**
 * Build the atlas SVG: world map with continents and stops.
 * @param {Document} doc
 * @param {{ stops: readonly { id: string, lat: number, lon: number, text: string }[], onPick: (stopId: string) => void, words: ReturnType<typeof import('./words.js').tourWords> }} o
 */
export function atlasArt(doc, { stops, onPick, words }) {
  // Mercator projection: longitude is linear, latitude is log-based
  const lonRange = 360; // -180 to 180
  const latRange = 180; // -90 to 90
  const viewW = 1000;
  const viewH = 600;

  const toX = (/** @type {number} */ lon) => ((lon + 180) / lonRange) * viewW;
  const toY = (/** @type {number} */ lat) => {
    // Mercator: y = log(tan(pi/4 + lat/2))
    const y = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI / 180) / 2));
    return viewH / 2 - (y / Math.PI) * (viewH / 2);
  };

  const root = svg(doc, 'svg', {
    class: 'atlas-map',
    viewBox: `0 0 ${viewW} ${viewH}`,
    xmlns: 'http://www.w3.org/2000/svg',
    style: 'width:100%;height:auto;display:block',
  });

  // Background (sea)
  root.appendChild(svg(doc, 'rect', {
    width: viewW,
    height: viewH,
    fill: '#9fd0ee',
  }));

  // Land shapes
  const landGroup = svg(doc, 'g', { class: 'land' });
  for (const [, path] of Object.entries(SHAPES)) {
    landGroup.appendChild(svg(doc, 'path', {
      d: path,
      fill: '#e8d4b8',
      stroke: '#c4a876',
      'stroke-width': '1',
    }));
  }
  root.appendChild(landGroup);

  // Stops as circles
  const stopsGroup = svg(doc, 'g', { class: 'stops' });
  for (const stop of stops) {
    const x = toX(stop.lon);
    const y = toY(stop.lat);
    const g = svg(doc, 'g', {
      class: 'stop',
      'data-id': stop.id,
      role: 'button',
      tabindex: '0',
      'aria-label': stop.text,
      style: 'cursor:pointer',
    });

    // Circle
    g.appendChild(svg(doc, 'circle', {
      cx: x,
      cy: y,
      r: '12',
      fill: '#d49050',
      stroke: '#8b6f47',
      'stroke-width': '2',
    }));

    // Label (outside circle, positioned carefully)
    const label = svg(doc, 'text', {
      x,
      y: y - 20,
      'text-anchor': 'middle',
      class: 'stop-label',
      style: 'font-weight:600;font-size:12px;fill:#33261c;pointer-events:none',
    }, stop.text);
    g.appendChild(label);

    g.addEventListener('click', () => onPick(stop.id));
    g.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        onPick(stop.id);
      }
    });

    stopsGroup.appendChild(g);
  }
  root.appendChild(stopsGroup);

  // Europe inset (top right)
  const europeLon = [-10, 35];
  const europeLat = [35, 65];
  const insetX = viewW - 220;
  const insetY = 20;
  const insetW = 200;
  const insetH = 180;

  // Inset background
  root.appendChild(svg(doc, 'rect', {
    x: insetX - 5,
    y: insetY - 5,
    width: insetW + 10,
    height: insetH + 10,
    fill: '#fff8e8',
    stroke: '#8b7355',
    'stroke-width': '2',
    'border-radius': '5',
  }));

  // Inset title
  root.appendChild(svg(doc, 'text', {
    x: insetX + insetW / 2,
    y: insetY + 15,
    'text-anchor': 'middle',
    style: 'font-weight:700;font-size:11px;fill:#8b7355',
  }, 'Europe'));

  // Scale and project stops to inset
  const insetLonToX = (/** @type {number} */ lon) => {
    const pct = (lon - europeLon[0]) / (europeLon[1] - europeLon[0]);
    return insetX + pct * insetW;
  };
  const insetLatToY = (/** @type {number} */ lat) => {
    const pct = (lat - europeLat[0]) / (europeLat[1] - europeLat[0]);
    return insetY + 25 + pct * (insetH - 25);
  };

  // European stops
  const europeStops = stops.filter((s) => s.lon >= europeLon[0] && s.lon <= europeLon[1] && s.lat >= europeLat[0] && s.lat <= europeLat[1]);
  for (const stop of europeStops) {
    const x = insetLonToX(stop.lon);
    const y = insetLatToY(stop.lat);
    const g = svg(doc, 'g', {
      class: 'inset-stop',
      'data-id': stop.id,
      role: 'button',
      tabindex: '0',
      'aria-label': stop.text,
      style: 'cursor:pointer',
    });

    g.appendChild(svg(doc, 'circle', {
      cx: x,
      cy: y,
      r: '8',
      fill: '#d49050',
      stroke: '#8b6f47',
      'stroke-width': '1.5',
    }));

    const label = svg(doc, 'text', {
      x: x + 15,
      y: y + 4,
      class: 'stop-label',
      style: 'font-weight:600;font-size:9px;fill:#33261c;pointer-events:none',
    }, stop.text);
    g.appendChild(label);

    g.addEventListener('click', () => onPick(stop.id));
    g.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        onPick(stop.id);
      }
    });

    root.appendChild(g);
  }

  return root;
}

/** Export continents for testing/reference */
export const continents = SHAPES;
