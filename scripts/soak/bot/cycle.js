// Bot module: counts "cycles" (a return to the home screen after at least one walk) and, when the Node
// sampler is attached (cfg.sampler), holds the bot idle at home so Node can collect garbage and read the
// counters on a quiet page. Node releases the hold with __soakM.release(); the timeout is the fallback.
// window.__soakM is the shared place the measuring modules (frames, glledger, netguard, beacon) publish to.
(window.__soakM = window.__soakM || {});
(window.__soakMods = window.__soakMods || []).push(function (ctx) {
  const { cfg, state, on } = ctx;
  const M = window.__soakM;
  const HOLD_MS = cfg.holdMs || 8000;
  state.cycles = 0;
  state.walked = false;
  M.release = () => { state.holdUntil = 0; };
  on('walkStart', () => { state.walked = true; });
  on('home', () => {
    if (!state.walked) return;
    state.cycles += 1;
    if (cfg.sampler) state.holdUntil = Date.now() + HOLD_MS;
  });
});
