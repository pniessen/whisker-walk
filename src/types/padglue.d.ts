// The game controller glue (src/gamepad.js): what it is handed. Types only.
export interface MenuNav {
  alt: (d: string) => void; step: (d: string, clock: number) => void; scroll: (x: number, y: number) => void;
  press: () => void; zoom?: (d: string) => void; settle?: () => void; enter: () => void;
}
export interface PadInfo { id: string; vendor: string | null }
// src/tvseam.js types its pad hooks as taking a number, while the glue hands them a { id, vendor } (see PadInfo): the type follows the hooks, the call site casts.
export type PadHookArg = (info: number) => void;
export interface PadGlueOptions {
  win?: Window; nav?: Navigator;
  getEngaged?: () => boolean; getCameraMode?: () => boolean; isFighting?: () => boolean; isWalkingOn?: () => boolean; canResume?: () => boolean; stickWalks?: () => boolean;
  onMove?: (v: { x: number; z: number; mag: number } | null) => void; onOrbit?: (dx: number, dy: number) => void; onAction?: (name: string) => void;
  onKick?: (k: boolean) => void; onResume?: () => void; toast?: (text: string) => void;
  onPadUse?: PadHookArg; onPadConnect?: PadHookArg; onPadDisconnect?: PadHookArg;
  onMenuButton?: (i: number) => boolean | void; onLook?: (rad: number) => boolean | void;
  menuNav?: MenuNav | null; menuNavFactory?: (() => MenuNav) | null; padBack?: (() => void) | null; doc?: Document | null;
}
