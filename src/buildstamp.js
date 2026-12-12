// vite.config.js writes the stamp into the page (<meta name="build-stamp">), never into the code, so that a
// deploy renames only the files whose source changed. Without that page (Vitest, bare node) it is a plain
// 'dev', which keeps the settings sheet rendering.
export const BUILD_STAMP = globalThis.document?.querySelector?.('meta[name="build-stamp"]')?.getAttribute?.('content') || 'dev';
