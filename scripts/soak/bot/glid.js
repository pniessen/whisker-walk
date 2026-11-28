// Bot module: which GL is the game drawing on? Reads the WebGL renderer string
// (WEBGL_debug_renderer_info) at boot and again at every walk start (after a place
// change the canvas may be a new context). Node checks it against the --gpu lane.
(window.__soakMods = window.__soakMods || []).push(function (ctx) {
  const { state, on } = ctx;
  state.gl = null; // the latest renderer string (kept for the old summary field)
  state.glInfo = null; // { renderer, vendor, version, webgl2, at, step, places }
  state.glHistory = []; // every read, capped
  function read(why) {
    try {
      const game = document.getElementById('game');
      let gl = game && (game.getContext('webgl2') || game.getContext('webgl'));
      if (!gl) gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) gl = document.createElement('canvas').getContext('webgl');
      let info;
      // A lost context answers every question with null. That says nothing about the GPU: mark the read unreadable so Node does not judge it.
      if (gl && gl.isContextLost && gl.isContextLost()) info = { renderer: 'unknown', vendor: '', version: '', webgl2: false, readable: false };
      else if (!gl) info = { renderer: 'no webgl', vendor: '', version: '', webgl2: false };
      else {
        const e = gl.getExtension('WEBGL_debug_renderer_info');
        info = {
          renderer: String((e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || 'unknown'),
          vendor: String((e ? gl.getParameter(e.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)) || ''),
          version: String(gl.getParameter(gl.VERSION) || ''),
          webgl2: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext,
        };
        if (info.renderer === 'unknown') info.readable = false;
      }
      info.why = why; info.at = Date.now() - state.started; info.step = state.step; info.places = state.places;
      state.glInfo = info; state.gl = info.renderer;
      remember(info);
    } catch (err) {
      state.gl = `unreadable: ${err && err.message}`;
      state.glInfo = { renderer: state.gl, vendor: '', version: '', webgl2: false, readable: false, why, at: Date.now() - state.started, step: state.step, places: state.places };
      remember(state.glInfo);
    }
    // an unreadable identity is read again every 3 s until it answers (Node judges it only if it stays unreadable)
    clearTimeout(retry);
    if (state.glInfo && state.glInfo.readable === false) retry = setTimeout(() => read('retry'), 3000);
  }
  let retry = 0;
  function remember(info) {
    const last = state.glHistory[state.glHistory.length - 1];
    if (info.readable === false && last && last.readable === false) { state.glHistory[state.glHistory.length - 1] = info; return; } // one entry per unreadable stretch
    if (state.glHistory.length < 60) state.glHistory.push(info);
  }
  state.readGl = read; // the Node sampler calls this after a place change
  window.addEventListener('load', () => setTimeout(() => read('boot'), 300));
  on('walkStart', () => read('walk'));
});
