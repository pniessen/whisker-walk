// Bot module: self-test plants that need the page (soak plan section 4). Node triggers them with
// cfg.plant; the harness must classify each one the way the plan says.
//   frame-throw: after the walk has run a while, every WebGL draw call throws for 30 frames, so the
//                game's own frame guard sees 30 failures in a row and shows the Oops card (walk-ended).
//   hang:        a busy loop in the page after 60 s of walking (hang).
//   leak:        every return home (a cycle) keeps one more 4 MB array and one more 1024x1024 RGBA texture that
//                is never freed (4 MB of JS heap and 4 MB of ledger per cycle); leak.mjs must flag both.
// 'throw', 'crash' and 'egress' are driven from Node (they need no page cooperation).
(window.__soakMods = window.__soakMods || []).push(function (ctx) {
  const { cfg, state, on, note } = ctx;
  if (cfg.plant === 'leak') {
    const keep = [];
    let gl = null;
    on('home', () => {
      if (!state.walked) return;
      const a = new Float64Array(512 * 1024); // 4 MB
      a.fill(state.cycles + 1); // touch every page so it is really committed
      keep.push(a);
      try {
        if (!gl) gl = document.createElement('canvas').getContext('webgl2');
        if (gl) {
          const t = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(1024 * 1024 * 4));
          keep.push(t);
        }
      } catch (e) { /* the array alone still leaks */ }
      note('plant', `leak cycle ${state.cycles}: ${keep.length} kept`);
    });
    return;
  }
  if (cfg.plant !== 'frame-throw' && cfg.plant !== 'hang') return;
  let armed = true;
  on('tick', () => {
    if (!armed || state.step < 750) return; // about 60 s of ticks (80 ms each)
    armed = false;
    if (cfg.plant === 'hang') { note('plant', 'hang'); setTimeout(() => { for (;;) { /* never returns */ } }, 10); return; }
    note('plant', 'frame-throw');
    const proto = WebGL2RenderingContext.prototype;
    const names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'];
    const real = {};
    for (const n of names) real[n] = proto[n];
    let thrown = 0;
    for (const n of names) {
      proto[n] = function () {
        if (thrown < 30) { thrown += 1; throw new Error('soak plant: frame-throw'); }
        for (const k of names) proto[k] = real[k];
        return real[n].apply(this, arguments);
      };
    }
  });
});
