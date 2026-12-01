// The soak seam: a read-only window onto a running game for the soak harness
// (scripts/soak*). Loaded lazily by one line in main.js, only when the address
// has ?soak=1; no kid's page ever fetches this file.
//
// READ-ONLY BY DESIGN: every function here only reads. There is no setter, no
// function that is handed a callback, and nothing returns a live reference to
// game state (each answer is a fresh plain object, copied). main.js passes
// getters and the renderer; this file calls only `info`/`getContext`-style
// reads on them. A test (test/soakseam.test.js) calls each function twice
// against a fake game and checks nothing changed.

const num = (n) => (Number.isFinite(n) ? n : null);
const word = (s) => (typeof s === 'string' ? s.slice(0, 32) : null);

// deps: { renderer, getSession: () => session|null, diagnostics, getRung: () => number }
export function install(deps, target = /** @type {(Window & { __wwSoak?: unknown }) | undefined} */ (globalThis.window)) {
  const { renderer, getSession, diagnostics, getRung } = deps;
  const session = () => { try { return getSession?.() ?? null; } catch { return null; } };

  const api = {
    // renderer.info counts: the leak signals.
    info() {
      const i = renderer?.info;
      return {
        geometries: num(i?.memory?.geometries),
        textures: num(i?.memory?.textures),
        programs: num(i?.programs?.length),
        calls: num(i?.render?.calls),
        triangles: num(i?.render?.triangles),
      };
    },
    // Where the cat is and what the walk is doing.
    where() {
      const s = session();
      const p = s?.cat?.position;
      const riding = s?.fair?.riding;
      return {
        area: word(s?.areaId),
        phase: !s ? 'home' : s.clanFight?.uiShowing === 'fight' ? 'fight' : s.walkingOn ? 'walk' : 'paused',
        x: num(p?.x),
        z: num(p?.z),
        seated: !!s?.perched,
        ride: riding ? word(riding.rideId) ?? 'yes' : null,
        rung: num(getRung?.()),
        tier: word(s?.tier?.name ?? s?.tier?.label),
      };
    },
    // The world position behind the HUD objective distance (the active
    // quest's target), or null when there is none.
    goal() {
      const t = session()?.quest?.state === 'active' ? session().quest.target : null;
      return t && Number.isFinite(t.x) && Number.isFinite(t.z) ? { x: t.x, z: t.z } : null;
    },
    // Diagnostics: copies of the failures, memory readings and breadcrumbs.
    diag() {
      return {
        total: num(diagnostics?.total),
        entries: diagnostics?.entries?.().map((e) => ({ ...e })) ?? [],
        memory: diagnostics?.memory?.().map((m) => ({ ...m })) ?? [],
        crumbs: diagnostics?.crumbs?.() ?? [],
      };
    },
    // The GPU the page is really on, and whether its context is lost.
    gl() {
      let gl = /** @type {WebGLRenderingContext | null} */ (null);
      try { gl = renderer?.getContext?.() ?? null; } catch { /* no context */ }
      let name = /** @type {string | null} */ (null);
      try {
        const ext = gl?.getExtension?.('WEBGL_debug_renderer_info');
        name = ext ? String(/** @type {WebGLRenderingContext} */ (gl).getParameter(ext.UNMASKED_RENDERER_WEBGL)).slice(0, 120) : null;
      } catch { /* masked */ }
      let lost = /** @type {boolean | null} */ (null);
      try { lost = gl ? !!gl.isContextLost() : null; } catch { /* unknown */ }
      return { renderer: name, lost };
    },
  };
  if (target) target.__wwSoak = Object.freeze(api);
  return api;
}
