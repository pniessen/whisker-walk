// The challenge pill answers the interact and meow buttons (Square / Circle on a pad, the touch
// buttons): true when it took the press. Touch and the pad both route through this.
export function answerChallenge(/** @type {{ uiShowing?: string | null, key: (k: string) => void } | null | undefined} */ clanFight, /** @type {string} */ name) {
  if (clanFight?.uiShowing !== 'challenge' || (name !== 'interact' && name !== 'meow')) return false;
  clanFight.key(name === 'interact' ? 'e' : 'q');
  return true;
}

// The ?flow=1 fight (flowfightui.js) has no sheet: while it runs <body> carries `flow-fighting`, and the walk's own
// touch buttons and pad buttons answer it. True when it took the press; pause and a tap on the world are never taken.
export function flowFighting() {
  return !!globalThis.document?.body?.classList?.contains?.('flow-fighting');
}
export function flowPress(/** @type {{ uiShowing?: string | null, key: (k: string) => void } | null | undefined} */ clanFight, /** @type {'pad' | 'touch'} */ source, /** @type {string} */ name) {
  if (clanFight?.uiShowing !== 'fight' || name === 'pause' || name === 'tapWorld' || !flowFighting()) return false;
  clanFight.key(`${source}:${name}`);
  return true;
}
