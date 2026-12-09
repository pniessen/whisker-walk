// The options createScope (world/moonscope.js) takes: the page, the solver and hint of world/moonstars.js, the star sky and the callbacks.
import type { createSolver, createHint, CONSTELLATIONS } from '../world/moonstars.js';
export interface ScopeSkyStar { b: number; e: number; m: number }
export interface ScopeOpts {
  doc: Document;
  win: Window;
  solver: ReturnType<typeof createSolver>;
  hint: ReturnType<typeof createHint>;
  sky?: ScopeSkyStar[];
  reducedMotion?: boolean;
  lite?: boolean;
  pictures?: readonly (typeof CONSTELLATIONS)[number][];
  line?: (key: string) => string;
  pads?: () => (Gamepad | null)[];
  onResult?: (res: { kind: string; c: number; i: number; bits: number }) => void;
  onClose?: () => void;
  onAsk?: () => void;
  onEarth?: () => void;
  onFound?: () => void;
  intro?: () => boolean;
  after?: () => string;
}
