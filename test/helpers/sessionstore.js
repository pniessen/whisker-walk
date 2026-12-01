// A session store already holding `s`, for tests that build one module (crossing, ...) around a made-up session.
import { createSessionStore } from '../../src/game/session.js';

export function storeOf(s = null) {
  const store = createSessionStore();
  store.set(s);
  return store;
}
