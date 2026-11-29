// Type-only declarations for the plain-JS source (no runtime effect; used by `npm run typecheck`).
// Deliberately loose. Tighten these as the code is typed.
/// <reference types="vite/client" />
import 'three';

declare global {
  // The game's DOM queries return its own HTMLElement markup (buttons, panels, inputs), not SVG,
  // so default the lookups to HTMLElement instead of the bare Element the DOM lib gives.
  interface ParentNode {
    querySelector<E extends HTMLElement = HTMLElement>(selectors: string): E | null;
    querySelectorAll<E extends HTMLElement = HTMLElement>(selectors: string): NodeListOf<E>;
  }
}

// Code walks scene children and tests `.isMesh` before touching `.geometry` / `.material`.
declare module 'three' {
  interface Object3D {
    isMesh?: boolean;
    geometry?: any;
    material?: any;
  }
}
