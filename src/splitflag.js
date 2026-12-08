// Split screen (docs/split-screen-s1.md) comes with couch play: the screen splits only when the two cats
// part, and joins again when they meet. ?split=1 asks for it on its own; ?split=0 keeps one shared camera.
export const splitMode = (/** @type {string} */ search, /** @type {unknown} */ couch) => !/[?&]split=0\b/.test(search) && (/[?&]split=1\b/.test(search) || couch === true);
