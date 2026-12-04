// The headless page for a real walk with jobs on: the plain stand-in (walkharness.js) with a HUD that the job box and the glimpse can be put in.
import { fakeDocument, fakeEl } from './walkharness.js';

export function jobPage() {
  const doc = fakeDocument();
  const el = () => Object.assign(fakeEl(), { ownerDocument: doc, replaceChildren() {}, after() {}, querySelector: () => el() });
  const hud = el();
  const body = el();
  return Object.assign(doc, { body, createElement: el, head: el(), getElementById: (id) => (id === 'hud' ? hud : null) });
}
