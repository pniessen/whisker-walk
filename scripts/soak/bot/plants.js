// Bot module: self-test plants that need the page (soak plan section 4). Node triggers them with
// cfg.plant; the harness must classify each one the way the plan says.
//   frame-throw: after the walk has run a while, every WebGL draw call throws for 30 frames, so the
//                game's own frame guard sees 30 failures in a row and shows the Oops card (walk-ended).
//   hang:        a busy loop in the page after 60 s of walking (hang).
// 'throw', 'crash' and 'egress' are driven from Node (they need no page cooperation).
(window.__soakMods = window.__soakMods || []).push(function (ctx) {
  const { cfg, state, on, note } = ctx;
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
