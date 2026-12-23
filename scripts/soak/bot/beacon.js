// Bot module: the heartbeat. Every 5 s a small POST to /__soak/beat with the step, phase, place, frame count
// and the latest samples, so a browser with no DevTools (Safari, an iPad) can still be watched. The server
// side is separate work; when the endpoint is missing the beacon fails silently and stops after 3 refusals.
(window.__soakMods = window.__soakMods || []).push(function (ctx) {
  const { cfg, state } = ctx;
  if (cfg.beacon === false) return;
  let fails = 0;
  let seq = 0;
  function body() {
    const M = window.__soakM || {};
    const t = M.tag ? M.tag() : {};
    const F = M.frames || {};
    const L = M.gl || {};
    let info = null;
    try { info = window.__wwSoak && typeof window.__wwSoak.info === 'function' ? window.__wwSoak.info() : null; } catch (e) { /* optional */ }
    let at = null; // where the game says the cat is: the place, and x/z so a walk can be seen to move
    try { const w = window.__wwSoak && typeof window.__wwSoak.where === 'function' ? window.__wwSoak.where() : null; if (w) at = { area: w.area, phase: w.phase, x: w.x, z: w.z }; } catch (e) { /* optional */ }
    return JSON.stringify({
      at,
      seq: seq++, t: Date.now() - state.started, step: state.step, phase: state.phase, cycles: state.cycles || 0, place: t.place, rung: t.rung,
      frames: F.total || 0, latest: F.latest || null, gl: L.summary ? L.summary() : null, info, ext: M.net ? M.net.count : 0, errors: M.console ? M.console.errors : 0,
    });
  }
  function beat() {
    if (fails >= 3) return;
    try {
      fetch('/__soak/beat', { method: 'POST', body: body(), headers: { 'content-type': 'text/plain' }, keepalive: true })
        .then((r) => { if (!r.ok) fails += 1; else fails = 0; })
        .catch(() => { fails += 1; });
    } catch (e) { fails += 1; }
  }
  setInterval(beat, 5000);
});
