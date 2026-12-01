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

  // Event handlers read `e.target.id`, `.closest(...)`, `.value` and the like straight off the click/input
  // target, which the DOM lib types as the bare EventTarget. Every one of those targets is one of the game's own
  // elements, so give EventTarget the element members the handlers use (all optional; no runtime effect).
  interface EventTarget {
    id?: string;
    value?: any;
    checked?: boolean;
    disabled?: boolean;
    dataset?: DOMStringMap;
    classList?: DOMTokenList;
    style?: CSSStyleDeclaration;
    closest?(selectors: string): HTMLElement | null;
    matches?(selectors: string): boolean;
  }
  interface Event { detail?: any }
  // The form controls the panels build are queried as plain elements.
  interface HTMLElement { value?: any; checked?: boolean; disabled?: boolean; style: CSSStyleDeclaration; dataset: DOMStringMap }
  interface SVGElement { style: CSSStyleDeclaration; dataset: DOMStringMap }
  interface Window { webkit?: any; __split?: any; __ww?: any }
}

// Code walks scene children and tests `.isMesh` before touching `.geometry` / `.material`.
declare module 'three' {
  interface Object3D {
    isMesh?: boolean;
    geometry?: any;
    material?: any;
  }
}
