const fs = require('fs'); const f = 'src/world/natureplantwoody.js'; let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('missing ' + a.slice(0, 60)); s = s.replace(a, b); };
rep(`rnd = stream((o.seed ?? 1) * 19 + 11), big = hi ? 1 : 1.16, rot = rnd() * TAU;`, `rnd = stream((o.seed ?? 1) * 19 + 11), big = hi ? 1 : 1.16, rot = rnd() * TAU, segs = hi ? 3 : 2;
  /** How far out toward the dome's skin a point is (0 the middle, 1 the skin). @param {V3} p */
  const skin = (p) => Math.hypot(p[0] / DOME.r, (p[1] - DOME.y) / DOME.h, p[2] / DOME.r);`);
rep(`  /** @type {Stem[]} */ const stems = [];
  rings.forEach(`, `  /** @type {Stem[]} */ const stems = [];
  /** @type {Set<number>} */ const twigs = new Set();
  rings.forEach(`);
rep(`for (let s = 0; s <= 3; s++) { const t = s / 3,`, `for (let s = 0; s <= segs; s++) { const t = s / segs,`);
rep(`      stems.push({ pts, w: [0.032, 0.012] });
    }`, `      stems.push({ pts, w: [0.032, 0.012] });
      // two twigs from the spray's end, running along the skin to either side: they carry the leaves over the dome between the sprays
      const out = unit([T[0] / DOME.r ** 2 + 1e-3, (T[1] - DOME.y) / DOME.h ** 2, T[2] / DOME.r ** 2]), e1 = ri === 0 ? /** @type {V3} */ ([Math.cos(a + 1.6), 0, Math.sin(a + 1.6)]) : unit(cross([0, 1, 0], out)), e2 = cross(out, e1);
      for (const side of [-1, 1]) {
        const b = (rnd() - 0.5) * 0.9, d = unit(madd(madd([0, 0, 0], e1, side * Math.cos(b)), e2, Math.sin(b))), E = madd(T, d, (ri === 0 ? 0.24 : 0.3) + rnd() * 0.1), sk = skin(E) / skin(T);
        twigs.add(stems.length);
        stems.push({ pts: [T, [E[0] / sk, DOME.y + (E[1] - DOME.y) / sk, E[2] / sk]], w: [0.014, 0.008] });
      }
    }`);
rep(`  const lines = stems.map((s) => s.pts), n = (hi ? 91 : 52) - stems.length;
  /** How far out toward the dome's skin a point is (0 the middle, 1 the skin). @param {V3} p */
  const skin = (p) => Math.hypot(p[0] / DOME.r, (p[1] - DOME.y) / DOME.h, p[2] / DOME.r);`, `  const lines = stems.map((s) => s.pts), n = (hi ? 73 : 46) - stems.length;`);
rep(`dir: unit(madd(pts[3], pts[2], -1)), tip: true })), ...along(lines, n, (p) => clamp((skin(p) - 0.4) / 0.5, 0, 1) ** 1.5, rnd)`, `dir: unit(madd(pts[pts.length - 1], pts[pts.length - 2], -1)), tip: true })), ...along(lines, n, (p, i) => (twigs.has(i) ? 1.3 : 0.8 * clamp((skin(p) - 0.55) / 0.4, 0, 1) ** 1.5), rnd)`);
rep(`lines.map((pts) => ({ p: pts[3],`, `lines.map((pts) => ({ p: pts[pts.length - 1],`);
rep(`core: { at: [0, 0.3, 0], r: [0.46, 0.34, 0.46] }`, `core: { at: [0, 0.28, 0], r: [0.38, 0.28, 0.38] }`);
rep(`m.blob(plan.core.at, plan.core.r, 70, rgb(g[0], 0.24), lerp3(rgb(g[0], 0.08), twig, 0.3)`, `m.blob(plan.core.at, plan.core.r, 70, rgb(g[0], 0.15), lerp3(rgb(g[0], 0.06), twig, 0.3)`);
fs.writeFileSync(f, s);
