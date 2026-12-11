// The helpers a story or errand driver uses (tools/verify/story-clarity.html). The cat is PLACED, not walked, as in the job
// check (job-clarity.html): pictures cannot show how hard a spot is to reach. What she does at a spot is real: the game's own
// keys (E, V = meow, Space) are sent to the game's window.
//
// A driver is `export default { id, place, title, premise, async *run(h) { ... } }`. It yields pictures:
//   await h.load({ place, url, save(progression) })  - fresh page, the save set up before the walk
//   await h.explore()                                - press Explore and engage
//   yield await h.arrive()                           - as she arrives, cards still up
//   yield* h.step({ ... })                           - hand / pre / post / post2 of one step (see step() below)
//   yield h.shot('finish', 'bottom', 'the end')      - any single picture (names must be unique: letters, digits, -)

// sounds that are the world's own, not an answer to what she did
const BACKGROUND = /^(set|start|stop|update|tick|ambient|footstep|step$|paw|resume|suspend|unlock|ensure|is|get|duck|mute)|ambient|mix$/i;

export function createHarness(frame) {
  const notes = [];
  const meta = { shots: [], steps: [], sounds: 'unknown' };
  const win = () => frame.contentWindow;
  const doc = () => frame.contentDocument;
  const ww = () => win().__ww;
  const S = () => ww().session;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const note = (text) => { if (!notes.includes(text)) notes.push(text); };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const button = (re) => [...(doc()?.querySelectorAll('button') ?? [])].find((b) => re.test(b.textContent) && b.getClientRects().length > 0);
  const card = () => doc()?.querySelector('#overlay:not(.hidden) .pause-card');
  const visible = (el) => el.getClientRects().length > 0 && win().getComputedStyle(el).visibility !== 'hidden';

  async function until(fn, what, ms = 40000) {
    const end = Date.now() + ms;
    for (;;) {
      let v = null;
      try { v = fn(); } catch { /* the frame is still loading */ }
      if (v) return v;
      if (Date.now() > end) throw new Error('timed out waiting for ' + what);
      await sleep(50);
    }
  }

  // a story or hello card with an OK button: a child presses it, so it is pressed (never before the arrival picture) and noted
  let autoOk = false;
  function closeCards() {
    if (harness.keepCards) return; // (a driver whose story shows its own card with an OK, e.g. the Old House's drawing)
    const ok = [...(doc()?.querySelectorAll('button') ?? [])].find((b) => b.textContent.trim() === 'OK' && visible(b));
    if (!ok) return;
    note(`a card with an OK button was up (${ok.parentElement?.firstElementChild?.textContent?.slice(0, 60) ?? ''}); pressed OK`);
    ok.click();
  }
  setInterval(() => { try { if (autoOk) closeCards(); } catch { /* the frame is reloading */ } }, 200);

  // ---- sound: which of the walk's audio calls were made --------------------------------------------------------------
  let heard = [];
  function listen() {
    const audio = ww().audio;
    if (!audio) { note('sounds could not be heard (the check was not served with story-clarity.vite.config.mjs)'); return; }
    meta.sounds = 'recorded';
    if (audio.__heard) return;
    audio.__heard = true;
    for (const [name, fn] of Object.entries(audio)) {
      if (typeof fn !== 'function' || BACKGROUND.test(name)) continue;
      audio[name] = function (...args) { heard.push(name); return fn.apply(this, args); };
    }
  }

  // ---- loading and starting a walk -----------------------------------------------------------------------------------
  async function load({ place, url = '/', save } = {}) {
    autoOk = false;
    frame.src = url + (new URLSearchParams(location.search).get('cues') === '1' ? (url.includes('?') ? '&' : '?') + 'cues=1' : '');
    await sleep(500);
    await until(() => ww()?.progression && button(/Explore/), 'the home screen', 90000);
    const p = ww().progression;
    if (place && place !== 'den' && !p.state.unlocked.areas.includes(place)) p.state.unlocked.areas.push(place);
    p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done' };
    save?.(p);
    if (place) p.setArea(place);
    await sleep(500);
  }
  // `start` replaces pressing Explore (the den, a room), when a driver needs it
  async function explore({ start } = {}) {
    if (start) await start(); else button(/Explore/).click();
    await until(() => card() || S()?.cat, 'the walk to start', 90000);
    await sleep(800);
    if (card()) {
      (doc().getElementById('btn-resume') ?? button(/explore/i))?.click();
      await sleep(1200);
      if (card()) ww().player.setTouchEngaged(true);
      await until(() => !card(), 'the walk to engage');
    }
    await until(() => S()?.cat, 'the cat');
    listen();
    harness.at = { x: S().cat.position.x, z: S().cat.position.z };
  }

  // ---- the cat -------------------------------------------------------------------------------------------------------
  function put(at, toward, view = true) {
    const cat = S().cat;
    const ground = S().ground.y(at.x, at.z);
    if (!at.y) S().perched = null;
    ww().player.perchY = at.y ? Math.max(0, at.y - ground) : 0; // above the ground there: a deck is ground, and `y` was added twice
    cat.position.set(at.x, at.y ?? ground, at.z);
    if (!toward) return;
    const dx = toward.x - at.x, dz = toward.z - at.z;
    if (Math.hypot(dx, dz) < 0.05) return;
    cat.rotation.y = Math.atan2(dx, dz) + Math.PI;
    if (view) ww().player.setViewYaw(Math.atan2(-dx, -dz));
  }
  // a far move takes as long as a child's walk there would (about 3 m/s, at most 20 s), so what happens meanwhile has the time
  async function stand(at, toward, wait = 1500) {
    wait = Math.max(wait, Math.min(20000, (dist(S().cat.position, at) / 3) * 1000));
    if (autoOk) closeCards();
    put(at, toward);
    await sleep(wait);
    if (autoOk) closeCards();
    put(at, toward);
    await sleep(250);
    harness.at = { ...at };
  }
  // a point `d` metres short of `to`, on the line from `from`
  const shortOf = (to, from, d) => {
    let dx = from.x - to.x, dz = from.z - to.z, L = Math.hypot(dx, dz);
    if (L < 0.1) { dx = 0; dz = 1; L = 1; }
    return { x: to.x + (dx / L) * d, z: to.z + (dz / L) * d, ...(to.y ? { y: to.y } : {}) };
  };
  // moved along a way at walking pace, so a creature to follow or lead really travels
  async function travel(pts, speed = 2.5, { shortBy = 0, y, limit = 60000 } = {}) {
    const legs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const L = dist(pts[i - 1], pts[i]); legs.push({ a: pts[i - 1], b: pts[i], from: total, L }); total += L; }
    const at = (s) => {
      const leg = legs.findLast((l) => l.from <= s) ?? legs[0];
      const k = Math.max(-5, Math.min(leg.L, s - leg.from)) / (leg.L || 1);
      return { x: leg.a.x + (leg.b.x - leg.a.x) * k, z: leg.a.z + (leg.b.z - leg.a.z) * k, ...(y ? { y } : {}) };
    };
    const end = Math.max(0, total - shortBy), began = performance.now();
    let s = 0;
    while (s < end && performance.now() - began < limit) {
      s = Math.min(end, ((performance.now() - began) / 1000) * speed);
      put(at(s), at(s + 1.5));
      await sleep(50);
    }
    harness.at = at(end);
    return harness.at;
  }

  // ---- the game's own keys -------------------------------------------------------------------------------------------
  async function key(code, holdMs = 90) {
    const w = win();
    const send = (type) => w.document.body.dispatchEvent(new w.KeyboardEvent(type, { code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true }));
    send('keydown');
    await sleep(holdMs);
    send('keyup');
  }
  const prompt = () => { const p = S()?.prompt; if (!p) return null; const el = [...doc().querySelectorAll('[id*=prompt], [class*=prompt]')].find(visible); return el?.textContent?.trim() || p.kind || 'a prompt'; };
  // E where she stands; notes what the button offered. When something that is not the story's holds the button (a stray to
  // greet, a critter), that is noted (a child meets it too) and those offers are hushed so the story can be filmed on.
  function hushOthers() {
    const s = S();
    if (s.strayCats) s.strayCats.nearest = () => null;
    if (s.secrets?.list) s.secrets.list.length = 0;
    s.gnome = null;
  }
  async function press(expect) {
    let line = prompt();
    if (expect && !line?.includes(expect)) {
      if (line) { note(`ANOTHER OFFER held the button: "${line}" (the story wanted "${expect}")`); hushOthers(); await sleep(600); line = prompt(); }
      if (!line?.includes(expect)) note(line ? `the button still said "${line}", the driver wanted "${expect}"` : `E pressed with no prompt showing (wanted: ${expect})`);
    } else if (!line) note('E pressed with no prompt showing');
    await key('KeyE');
    return line;
  }
  const meow = () => key('KeyV');
  const jump = () => key('Space');

  // ---- the pictures --------------------------------------------------------------------------------------------------
  // the words on the screen at the moment (for the sheet's label: the judge ignores them, the designer's meaning is there)
  const words = () => { try { return (doc().body.innerText ?? '').split('\n').map((s) => s.trim()).filter((s) => s.length > 3).join(' | ').slice(0, 600); } catch { return ''; } };
  function shot(name, row, noteText, extra = {}) {
    const s = { name, row, note: noteText, words: words(), prompt: (() => { try { return prompt(); } catch { return null; } })(), ...extra };
    meta.shots.push({ ...s });
    return s;
  }
  async function arrive(wait = 2500) {
    await sleep(wait);
    const t0 = S().walkTime;
    await sleep(2000);
    if (S().walkTime !== undefined && S().walkTime - t0 < 1.4) note(`slow machine or a held walk: the game's clock ran ${(S().walkTime - t0).toFixed(1)} s in 2 s`);
    const s = shot('arrive', 'top', 'as she arrives, untouched');
    autoOk = true;
    return s;
  }

  // One step. All but `title` is optional:
  //   title  short name            intent  the designer's intended understanding (card words, comments)    kind  a word
  //   cue    {x,z} what the hand-off picture faces, from where the last step ended
  //   at     {x,z,y?} where she does it (default: stays)       face {x,z} what she faces there
  //   before async () => ...  run after the hand picture, before she goes to `at`
  //   go     async () => ...  instead of standing at `at` (travel along a way, climb)
  //   act    async () => ...  the deed (press, meow, jump, wait)
  //   check  () => boolean    did the game count it? (a no is noted and shown on the sheet)
  //   wait   ms at `at` before the pre picture (1500)      after  ms before the post picture (800)
  //   last   true on the story's last step
  async function* step(def) {
    const i = meta.steps.length, n = i + 1;
    const rec = { title: def.title, kind: def.kind ?? '', intent: def.intent ?? '', credited: null, sounds: [] };
    meta.steps.push(rec);
    const pic = (col, noteText) => shot(`${col}-${n}`, String(n), noteText, { col, step: i });
    if (autoOk) closeCards();
    const cue = def.cue ?? def.face ?? def.at;
    const from = harness.at;
    if (cue && dist(from, cue) > 0.6) { put(from, cue); await sleep(900); } else await sleep(700);
    yield pic('hand', `from where she is${cue ? `, facing the next thing (${dist(from, cue).toFixed(0)} m)` : ''}`);
    await def.before?.();
    if (def.go) await def.go();
    else if (def.at) await stand(def.at, def.face ?? def.cue, def.wait ?? 1500);
    else { if (def.face) put(harness.at, def.face); await sleep(def.wait ?? 600); }
    yield pic('pre', 'at the spot, not yet done');
    heard = [];
    if (def.act) await def.act();
    await sleep(def.after ?? 800);
    yield pic('post', `${((def.after ?? 800) / 1000).toFixed(1)} s after the deed`);
    await sleep(1200);
    rec.sounds = [...new Set(heard)];
    if (def.check) {
      let ok = false;
      try { await until(def.check, 'the check', 2500); ok = true; } catch { ok = false; }
      rec.credited = ok;
      if (!ok) note(`STEP ${n} (${def.title}) was NOT counted by the game as driven`);
    }
    yield pic('post2', `2 s after · sounds: ${rec.sounds.join(', ') || 'none'}`);
  }

  const harness = {
    meta, notes, note, at: { x: 0, z: 0 },
    win, doc, ww, S, sleep, until, dist, shortOf, button, card, closeCards,
    load, explore, arrive, step, shot, put, stand, travel, key, press, hushOthers, meow, jump, prompt, words,
    get cat() { return S().cat; },
    get progression() { return ww().progression; },
    // a game module as the game itself has it (the same instance)
    mod: (path) => win().eval(`import(${JSON.stringify(path)})`),
    heardNow: () => [...heard],
  };
  return harness;
}
