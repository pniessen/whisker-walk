// Shapes inside world/moonguidelive.js: what the Moon's written guide reads from the life that makes it (world/moonlife.js).
import type * as THREE from 'three';
export interface GuideGoalPoint { x: number; y: number; z: number; g: { kind: string; [key: string]: unknown } }
export interface GuideBase {
  goal: () => GuideGoalPoint | null;
  beacon?: unknown;
  pip?: { position: { x: number; z: number } } | null;
  bubble: { on: boolean; g: unknown; x: number; y: number; z: number; a: number };
  state: { beat?: unknown };
}
export interface GuideJob { state?: { kind?: string; taken?: number; next?: number; glove?: unknown }; plan?: { kind?: string } }
export interface GuideLaunch { state?: { open?: boolean; flight?: { real?: boolean; demo?: boolean } }; second?: { stage?: number } }
export interface GuideCtx {
  doc: Document;
  win?: Window;
  base: GuideBase;
  job?: GuideJob | null;
  launch?: GuideLaunch | null;
  star?: { state?: { open?: boolean } } | null;
  deep?: { state?: { finale?: number | null } } | null;
  rover?: { state?: { riding?: boolean } } | null;
  progression?: { state?: { moon?: { scope?: number } } } | null;
  reducedMotion?: boolean;
}
/** The guide's pixel sizes (phone, laptop, TV). */
export interface GuideSizes { D: number; tri: number; font: number; label: number; chip: number; top: number; side: number; edge: number; mapW: number; touch?: boolean; tv?: boolean; s?: number }
export type GuidePoint = { x: number; y: number; z: number };
export type GuideCamera = THREE.Camera;
