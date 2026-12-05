// TIDE TRIAL, the live half (docs/trials/tide.md). DEV SERVER ONLY, behind ?tide=1; main.js imports it inside `if (import.meta.env.DEV)`, so no build
// carries it. A phone held upright is asked to turn sideways and the run waits (needsSideways). &tideseed=N repeats a deck, &bw=1 draws the game in black and white, &jobs=0 keeps the Seaside job out of the way. Nothing is saved.
import { createRun, makeDeck, needsSideways, BOUNDS_MAX_X, LANE, Z0, wayAt } from './core.js';
import { createTideScene } from './scene.js';

/**
 * @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Bounds
 * @typedef {{ areaId: string, scene: import('three').Scene, cat: import('three').Object3D, areaData: { bounds: Bounds, waters: object[] } }} TideSession
 * @typedef {{ halt(): void, setViewYaw(v: number): void, zooming: boolean, engaged: boolean }} TidePlayer
 */

const WAY_NAMES = ['left', 'middle', 'right'];

/** @param {{ getSession: () => object | null, player: TidePlayer, startWalk: (o: { areaOverride: string }) => unknown, canvas: HTMLElement }} deps */
export function install({ getSession, player, startWalk, canvas }) {
  const q = new URLSearchParams(location.search);
  const seed = Number(q.get('tideseed')) || 1 + Math.floor(Math.random() * 100000);
  const deck = makeDeck(seed);
  if (q.get('bw') === '1') canvas.style.filter = 'grayscale(1)';

  /** @type {TideSession | null} */ let session = null;
  /** @type {object | null} */ let sea = null;
  /** @type {ReturnType<typeof createTideScene> | null} */ let scene = null;
  /** @type {ReturnType<typeof createRun> | null} */ let run = null;
  let index = 0, logged = false, last = performance.now(), asked = false;
  const born = last;
  /** @type {{ fork: string, pick: string, safe: string, foam: string, weed: string, result: string, seconds: number }[]} */ const log = [];

  const el = (/** @type {string} */ tag, /** @type {string} */ css, /** @type {HTMLElement} */ parent) => {
    const e = document.createElement(tag); e.style.cssText = css; parent.appendChild(e); return e;
  };
  const panel = el('div', 'position:fixed;left:50%;transform:translateX(-50%);top:max(8px,env(safe-area-inset-top));z-index:60;font:14px system-ui;color:#fff;background:rgba(0,0,0,.6);padding:6px 10px;border-radius:10px;text-align:center;max-width:70vw', document.body);
  const title = el('div', '', panel);
  const message = el('div', 'font-size:16px;margin-top:4px', panel);
  const next = el('button', 'font:16px system-ui;margin-top:6px;padding:8px 16px;display:none', panel);
  next.textContent = 'Next fork';
  const logBox = el('pre', 'font:11px ui-monospace;text-align:left;white-space:pre-wrap;margin:6px 0 0;display:none', panel);
  title.addEventListener('click', () => { logBox.style.display = logBox.style.display === 'none' ? 'block' : 'none'; });

  const turn = el('div', 'position:fixed;inset:0;z-index:2000;display:none;align-items:center;justify-content:center;text-align:center;padding:24px;font:bold 26px system-ui;color:#fff;background:#10222e', document.body);
  turn.textContent = '\u21bb Turn the phone sideways to find Pickle\u2019s way.';

  const label = () => (index < 2 ? `Practice ${index + 1} of 2` : index < 7 ? `Fork ${index - 1} of 5` : `Extra fork ${index - 6}`);

  function begin() {
    if (!session || !sea) return;
    run = createRun(deck[index % deck.length], /** @type {{}} */ (sea));
    logged = false;
    title.textContent = label();
    message.textContent = 'Lead Pickle to the far rock.';
    next.style.display = 'none';
    session.areaData.waters = run.waters;
    session.cat.position.set(LANE.startX - 1.2, session.cat.position.y, Z0);
    session.cat.rotation.y = Math.PI / 2;
    player.halt();
    player.setViewYaw(-Math.PI / 2);
  }
  next.addEventListener('click', (e) => { e.stopPropagation(); index += 1; next.blur(); begin(); });

  function attach(/** @type {TideSession} */ s) {
    scene?.dispose();
    session = s;
    sea = s.areaData.waters[0];
    s.areaData.bounds = { ...s.areaData.bounds, maxX: BOUNDS_MAX_X };
    scene = createTideScene();
    s.scene.add(scene.group);
    begin();
  }

  function frame(/** @type {number} */ now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const s = /** @type {TideSession | null} */ (getSession());
    if (!s) {
      if (!asked && now - born > 2000) { asked = true; startWalk({ areaOverride: 'seaside' }); }
      session = null;
      panel.style.display = turn.style.display = 'none';
      return;
    }
    if (s.areaId !== 'seaside') { panel.style.display = turn.style.display = 'none'; return; }
    panel.style.display = '';
    if (s !== session) attach(s);
    if (!run || !scene) return;
    // the page's size, not innerWidth: just after a turn the old canvas is still wide, and innerWidth goes on saying sideways
    const upright = needsSideways(document.documentElement.clientWidth, document.documentElement.clientHeight);
    turn.style.display = upright ? 'flex' : 'none';
    if (upright) { player.halt(); scene.update(run, 0); return; } // nothing happens until she can see the foam
    if (!player.engaged) { scene.update(run, 0); return; } // paused: the water and the foam stand still
    run.step(dt, { x: s.cat.position.x, z: s.cat.position.z, running: player.zooming });
    s.areaData.waters = run.waters;
    scene.update(run, dt);
    if (run.phase !== 'lead' && !logged) {
      logged = true;
      log.push({ fork: label(), pick: run.pick < 0 ? 'none' : WAY_NAMES[run.pick], safe: WAY_NAMES[run.layout.safe], foam: run.layout.foamSide < 0 ? 'left' : 'right', weed: WAY_NAMES[run.layout.weedy], result: run.phase === 'home' ? 'across' : run.why, seconds: Math.round(run.t) });
      console.log('[tide]', seed, JSON.stringify(log[log.length - 1]));
      logBox.textContent = `seed ${seed}\n${log.map((r) => `${r.fork}: picked ${r.pick}, safe ${r.safe}, foam ${r.foam}, weed ${r.weed}, ${r.result}, ${r.seconds}s`).join('\n')}`;
      message.textContent = run.phase === 'home' ? 'Pickle is across!' : 'Splash! Pickle pulls his head in. What happened?';
      next.style.display = '';
    }
  }
  requestAnimationFrame(frame);

  // for checking by script from the console
  const handle = { get run() { return run; }, get log() { return log; }, get index() { return index; }, seed, deck, wayAt, jump(/** @type {number} */ i) { index = i; begin(); } };
  /** @type {Window & { __tide?: typeof handle }} */ (window).__tide = handle;
  return handle;
}
