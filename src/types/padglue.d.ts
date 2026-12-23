// The game controller glue (src/gamepad.js): what it is handed. Types only.
export interface MenuNav {
  alt: (d: string) => void; step: (d: string, clock: number) => void; scroll: (x: number, y: number) => void;
  press: () => void; zoom?: (d: string) => void; settle?: () => void; enter: () => void;
}
// `id` is optional because a PadSnapshot (src/types/coop.d.ts) may carry none; a browser's own Gamepad always has one.
export interface PadInfo { id?: string; vendor: string | null }
export type PadHookArg = (info: PadInfo) => void;
export interface PadGlueOptions {
  win?: Window; nav?: Navigator;
  getEngaged?: () => boolean; getCameraMode?: () => boolean; isFighting?: () => boolean; isWalkingOn?: () => boolean; canResume?: () => boolean; stickWalks?: () => boolean; padOwned?: () => boolean;
  onMove?: (v: { x: number; z: number; mag: number } | null) => void; onOrbit?: (dx: number, dy: number) => void; onAction?: (name: string) => void;
  onKick?: (k: boolean) => void; onResume?: () => void; toast?: (text: string) => void;
  onPadUse?: PadHookArg; onPadConnect?: PadHookArg; onPadDisconnect?: PadHookArg;
  onMenuButton?: (i: number) => boolean | void; onLook?: (rad: number) => boolean | void;
  menuNav?: MenuNav | null; menuNavFactory?: (() => MenuNav) | null; padBack?: (() => void) | null; doc?: Document | null;
}
