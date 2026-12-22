// The balloon in a stop's world: it sets down at the stop's landing spot, the cat steps out, Juniper says one line, and beside the
// basket the way home is offered (a button; E on a keyboard; Square on a pad). It rides the walk's own area life (update and
// dispose), so it runs only while the walk runs and leaves with it. One draw (balloon.js).
import { bus } from '../events.js';
import { buildBalloon } from './balloon.js';
import { make } from './ui.js';

export const DROP_M = 6;
export const DROP_SECS = 2.4;
export const HOME_NEAR = 2.6; // metres from the basket's middle
const PAD_X = 2;

/** @typedef {{ update(dt: number, t: number, ...rest: unknown[]): void, dispose(): void }} Life */
/**
 * @param {{ session: { areaLife: unknown, scene: { add(o: import('three').Object3D): unknown }, cat: { visible: boolean, position: { x: number, z: number } },
 *     areaData: { colliders?: { x: number, z: number, r: number }[] }, ground?: { y(x: number, z: number): number }, prompt?: unknown },
 *   stop: import('./stops.js').Stop, words: ReturnType<typeof import('./words.js').tourWords>, doc: Document, reduced: boolean,
 *   toast: (line: string) => void, engaged: () => boolean, onHome: () => void, build?: typeof buildBalloon, down?: boolean }} o (down: already set down, the balloon view's landing)
 */
export function landBalloon({ session, stop, words, doc, reduced, toast, engaged, onHome, build = buildBalloon, down = false }) {
  const win = /** @type {Window & typeof globalThis} */ (doc.defaultView ?? globalThis);
  const balloon = build();
  const { x, z } = stop.balloon;
  const floor = session.ground?.y(x, z) ?? 0;
  balloon.mesh.position.set(x, floor, z);
  session.scene.add(balloon.mesh);
  session.areaData.colliders?.push({ x, z, r: 0.75 });
  const button = make(doc, 'button', { type: 'button', id: 'tour-home' }, 'position:absolute;left:50%;bottom:24%;transform:translateX(-50%);z-index:5;display:none;pointer-events:auto;font:inherit;font-weight:800;font-size:1.1em;border:0;border-radius:999px;padding:14px 22px;min-height:48px;white-space:nowrap;background:#ffe3a3;color:#33261c;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer', words.home);
  (doc.getElementById('hud') ?? doc.body).appendChild(button);
  let clock = 0, landed = false, offered = false, gone = false, padWas = false;
  const leave = () => { if (gone || !offered) return; offered = false; button.style.display = 'none'; onHome(); };
  button.addEventListener('click', leave);
  const onKey = (/** @type {KeyboardEvent} */ ev) => {
    if (ev.code !== 'KeyE' || ev.repeat || !offered || !engaged() || session.prompt) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    leave();
  };
  win.addEventListener('keydown', onKey, true);
  const padDown = () => { try { return [...(win.navigator.getGamepads?.() ?? [])].some((p) => p?.buttons[PAD_X]?.pressed); } catch { return false; } };

  function arrive() {
    landed = true;
    session.cat.visible = true;
    balloon.mesh.position.y = floor;
    toast(words.arrive);
    bus.emit('tour:arrived', { stopId: stop.id, areaId: stop.areaId }); // the Postcard Album's seam (a later slice listens)
  }
  function update(/** @type {number} */ dt) {
    if (gone) return;
    clock += dt > 0 ? dt : 0;
    if (!landed) {
      const k = reduced || down ? 1 : Math.min(1, clock / DROP_SECS);
      session.cat.visible = false; // still in the basket
      balloon.mesh.position.y = floor + DROP_M * (1 - k) ** 2;
      if (k >= 1) arrive();
      return;
    }
    if (!reduced) { balloon.mesh.position.y = floor + 0.03 * (1 + Math.sin(clock * 1.6)); balloon.mesh.rotation.z = 0.012 * Math.sin(clock * 0.9); }
    const near = Math.hypot(session.cat.position.x - x, session.cat.position.z - z) <= HOME_NEAR;
    if (near !== offered) { offered = near; button.style.display = near ? 'block' : 'none'; }
    const pad = padDown();
    if (pad && !padWas && offered && engaged() && !session.prompt) leave();
    padWas = pad;
  }
  function dispose() {
    if (gone) return;
    gone = true;
    session.cat.visible = true;
    win.removeEventListener('keydown', onKey, true);
    button.remove();
    balloon.dispose();
  }
  const life = /** @type {Life} */ (session.areaLife);
  const was = { update: life.update, dispose: life.dispose };
  life.update = (dt, t, ...rest) => { was.update.call(life, dt, t, ...rest); update(dt); };
  life.dispose = () => { dispose(); was.dispose.call(life); };
  return { update, dispose, button, mesh: balloon.mesh };
}
