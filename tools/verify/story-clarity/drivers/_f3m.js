// Helpers for the Mochi drivers: a save with Mochi home, her greeting, a real hop.
import { waitFor } from './_f3.js';

export async function loadMochi(h, place, { flags = 0, slot0 = 0 } = {}) {
  await h.load({ place, url: '/?mochi=1', save(p) {
    p.setKittenStage(3);
    const blank = { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };
    const all = {};
    if (flags) all.mochi = { ...blank, step: 2, flags, slot: [slot0, 0, 0, 0, 0, 0, 0, 0] };
    if (place === 'neighborhood') all.neighborhood = { ...blank, step: 9, done: 1, flags: 0x7ffff };
    p.state.placeStories = all;
  } });
  // GAME BUG (main, 2026-12-08): joinMochi's object has no afterCamera, boot/walkframe.js calls session.story?.afterCamera(dt),
  // every frame throws and the walk ends itself within seconds. A stand-in in this browser page only, so Mochi can be filmed.
  Object.defineProperty(h.win().Object.prototype, 'afterCamera', { value() {}, configurable: true, writable: true, enumerable: false });
  h.note('GAME BUG: with Mochi along, session.story.afterCamera is missing and the walk ends itself after a few seconds; the check adds a stand-in in the page to film it');
  h.note(`save set up: Mochi is home (kitten stage 3)${flags ? `, mochi flags ${flags}` : ''}${place === 'neighborhood' ? ', the Odd Sock story already done' : ''}`);
  await h.explore();
  await waitFor(h, () => h.S().story?.mochi && h.S().kittenEnc?.group?.userData.jobHeld, 'Mochi at her gate', 40000);
}
export const mochi = (h) => h.S().story.mochi;
export const kit = (h) => { const p = h.S().kittenEnc.group.position; return { x: p.x, z: p.z }; };
export function greetStep(h, extra = {}) {
  return h.step({
    title: 'nuzzle Mochi so she comes along', kind: 'press', intent: 'Mochi faces her, bows and chirps at the gate; one press beside her (E — nuzzle Mochi)',
    cue: kit(h), go: () => { const k = kit(h); const q = h.shortOf(k, h.at, 1.5); const dx = q.x - k.x, dz = q.z - k.z; const side = { x: k.x + dx * 0.77 - dz * 0.64, z: k.z + dx * 0.64 + dz * 0.77 }; return h.stand(side, { x: k.x + dz * 0.4, z: k.z - dx * 0.4 }); }, act: () => h.press('nuzzle'),
    check: () => ['circle', 'follow'].includes(mochi(h).mode), ...extra,
  });
}
// onto the perch with the game's own jump; placed on it (and noted) if the jump does not take her there
export async function hopOn(h, perch, from) {
  h.put(from, perch);
  await h.sleep(350);
  await h.jump();
  await h.sleep(900);
  if (!h.S().perched) {
    await h.jump(); await h.sleep(900);
  }
  if (!h.S().perched) {
    h.note('the jump key did not put her on the perch from the driver’s spot: she was placed on it');
    h.ww().player.perchY = perch.y;
    h.S().perched = perch;
    h.cat.position.set(perch.x, h.S().ground.y(perch.x, perch.z) + perch.y, perch.z);
  }
  h.at = { x: h.cat.position.x, z: h.cat.position.z };
}
export async function hopDown(h, from) { h.put(from, null); h.S().perched = null; h.at = { ...from }; await h.sleep(900); }
