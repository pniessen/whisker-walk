// A small stand-in page for the trial runner's card and ring (no jsdom in this project): elements keep their style, text and
// children, listeners can be fired, and a pad can be faked.
export function fakeTrialPage() {
  const listeners = new Map();
  function element(tag) {
    const el = {
      tagName: tag.toUpperCase(), style: {}, children: [], parentNode: null, textContent: '', attrs: {}, on: {},
      appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
      append(...cs) { cs.forEach((c) => el.appendChild(c)); },
      remove() { if (el.parentNode) el.parentNode.children = el.parentNode.children.filter((x) => x !== el); el.parentNode = null; },
      setAttribute(k, v) { el.attrs[k] = String(v); },
      addEventListener(type, fn) { el.on[type] = fn; },
    };
    return el;
  }
  const body = element('body');
  const doc = {
    body, createElement: element, getElementById: () => null, activeElement: null,
    addEventListener(type, fn) { listeners.set(type, [...(listeners.get(type) ?? []), fn]); },
    removeEventListener(type, fn) { listeners.set(type, (listeners.get(type) ?? []).filter((f) => f !== fn)); },
  };
  const pad = { connected: true, buttons: [{ pressed: false }, { pressed: false }] };
  let padOn = false;
  const nav = { getGamepads: () => (padOn ? [pad] : []) };
  const all = (el, out = []) => { out.push(el); el.children.forEach((c) => all(c, out)); return out; };
  return {
    doc, nav, pad, usePad() { padOn = true; },
    key(code) { let stopped = false; for (const f of listeners.get('keydown') ?? []) f({ code, repeat: false, stopPropagation() { stopped = true; }, preventDefault() {} }); return stopped; },
    listenerCount: () => [...listeners.values()].reduce((n, a) => n + a.length, 0),
    button: (label) => all(body).find((e) => e.tagName === 'BUTTON' && e.textContent === label),
    card: () => all(body).find((e) => 'data-trial-card' in e.attrs),
    texts: () => all(body).map((e) => e.textContent).filter(Boolean),
    count: () => all(body).length,
  };
}
