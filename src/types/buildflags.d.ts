// Build-time flags the bundler substitutes (vite.config.js `define`); in plain Node they do not exist, hence the `typeof` guards at their uses.
declare const __PRIVATE_FAMILY__: boolean;
// True in the Board console builds (vite --mode board, board-family): src/board/ loads and the graphics are held for the console.
declare const __BOARD__: boolean;
// False only when features/editions.json turns the `dadShowSigns` line off for this build's edition (src/world/dadshow.js).
declare const __DAD_SHOW_SIGNS__: boolean;
// Vite's glob import (src/family/index.js reads the private submodule through it, so a checkout without it still builds; src/world/areas.js and
// holidayspots.js read the worlds' own files through it, docs/new-world.md).
interface ImportMeta { glob(pattern: string, options?: { eager?: boolean, import?: string }): Record<string, unknown>; }
