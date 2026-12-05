// Build-time flags the bundler substitutes (vite.config.js `define`); in plain Node they do not exist, hence the `typeof` guards at their uses.
declare const __PRIVATE_FAMILY__: boolean;
// Vite's glob import (src/family/index.js reads the private submodule through it, so a checkout without it still builds).
interface ImportMeta { glob(pattern: string, options?: { eager?: boolean }): Record<string, unknown>; }
