// The Odd Sock Mystery's state, pure. The saved record is state.placeStories.neighborhood (src/placestory/save.js):
//   step   0 nothing, 1 both clues read and the trail followed, 2 all three traps set, 3 the thief named, 4 the babies warm, 5 done
//   flags  FLAG below (they only turn on)
//   keeps  bit 0 the detective cap, bit 1 one odd sock
//   slot   0 what is in her mouth (MOUTH), 1 the new trail she must follow (0 none, 1 or 2), 2 a case is open (1 the squirrel's)

export const FLAG = Object.freeze({
  THREAD: 1, DRAG: 2, TRAIL: 4,
  HOOK_DOG: 8, HOOK_SQUIRREL: 16, HOOK_MOUSE: 32,
  STUB_DOG: 64, STUB_SQUIRREL: 128, STUB_MOUSE: 256,
  WRONG: 512, NAMED: 1024, NEST: 2048, WARM: 4096,
  SOCK1: 8192, SOCK2: 16384, SOCK3: 32768,
  BUTTON: 65536, // the squirrel's case is solved
});
export const CLUES = FLAG.THREAD | FLAG.DRAG | FLAG.TRAIL;
export const HOOKS = FLAG.HOOK_DOG | FLAG.HOOK_SQUIRREL | FLAG.HOOK_MOUSE;
export const SOCKS_HOME = FLAG.SOCK1 | FLAG.SOCK2 | FLAG.SOCK3;
export const SOCK_FLAGS = Object.freeze([FLAG.SOCK1, FLAG.SOCK2, FLAG.SOCK3]);
export const HOOK_OF = Object.freeze({ dog: FLAG.HOOK_DOG, squirrel: FLAG.HOOK_SQUIRREL, mouse: FLAG.HOOK_MOUSE });
export const STUB_OF = Object.freeze({ dog: FLAG.STUB_DOG, squirrel: FLAG.STUB_SQUIRREL, mouse: FLAG.STUB_MOUSE });

// Everything she can hold, by the number saved in slot 0.
export const MOUTH = Object.freeze(['', 'stub-dog', 'stub-squirrel', 'stub-mouse', 'pompom', 'flannel', 'towel', 'sock1', 'sock2', 'sock3', 'button']);
export const codeOf = (/** @type {string} */ id) => Math.max(0, MOUTH.indexOf(id));
export const LABELS = Object.freeze({
  'stub-dog': 'stub of wool', 'stub-squirrel': 'stub of wool', 'stub-mouse': 'stub of wool',
  pompom: 'woolly pompom', flannel: 'wet flannel', towel: 'big towel',
  sock1: 'sock', sock2: 'sock', sock3: 'sock', button: 'button',
});

/** @typedef {{ flags: number, mouth: string, trail: number, open: number }} SockState */

/** @returns {number} */
export function stepOf(/** @type {number} */ f) {
  if ((f & SOCKS_HOME) === SOCKS_HOME) return 5;
  if (f & FLAG.WARM) return 4;
  if (f & FLAG.NAMED) return 3;
  if ((f & HOOKS) === HOOKS) return 2;
  return (f & CLUES) === CLUES ? 1 : 0;
}

/** Whether the thing numbered `id` can really be in her mouth in this state. */
function holdable(/** @type {number} */ f, /** @type {number} */ open, /** @type {string} */ id) {
  if (id.startsWith('stub-')) return !(f & FLAG.NAMED) && !!(f & STUB_OF[/** @type {keyof typeof STUB_OF} */ (id.slice(5))]);
  if (id === 'button') return open === 1 && !(f & FLAG.BUTTON);
  if (id.startsWith('sock')) return !!(f & FLAG.WARM) && !(f & SOCK_FLAGS[Number(id.slice(4)) - 1]);
  return !!(f & FLAG.NEST) && !(f & FLAG.WARM);
}

// A saved record as the story's state. Two devices' records merged may not agree (flags are both's, the slot one's): whatever
// the slot says that the flags rule out is dropped.
/** @param {{ flags: number, slot: number[] }} rec @returns {SockState} */
export function readState(rec) {
  const flags = rec.flags;
  const open = rec.slot[2] === 1 && !(flags & FLAG.BUTTON) && (flags & SOCKS_HOME) === SOCKS_HOME ? 1 : 0;
  const id = MOUTH[rec.slot[0]] ?? '';
  const trail = flags & FLAG.NAMED ? 0 : rec.slot[1] === 1 || rec.slot[1] === 2 ? rec.slot[1] : 0;
  return { flags, mouth: id && holdable(flags, open, id) ? id : '', trail, open };
}

// She shows the woman a stub. 'wait': a new trail to follow first. 'right': the thief is named. 'wrong': a shrug, another
// sock goes, and its trail (the other of the two) must be followed first.
/** @param {SockState} st @returns {{ result: 'wait' | 'right' | 'wrong', st: SockState } | null} */
export function show(st) {
  if (!st.mouth.startsWith('stub-') || st.flags & FLAG.NAMED) return null;
  if (st.trail) return { result: 'wait', st };
  if (st.mouth === 'stub-mouse') return { result: 'right', st: { ...st, mouth: '', flags: st.flags | FLAG.NAMED } };
  const trail = st.mouth === 'stub-dog' ? 1 : 2;
  return { result: 'wrong', st: { ...st, mouth: '', trail, flags: st.flags | FLAG.WRONG } };
}
