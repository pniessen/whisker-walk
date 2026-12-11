// Records the rock relief builds its shape index from (the shapes themselves are worldprops.d.ts's).
import type { RockShape } from './worldprops';
export type { RockShape };
export interface RockCol { s: RockShape; kind: string }
export interface RockCap { s: RockShape; ceil: number; top: number }
export interface RockVoid { s: RockShape; floor: number; ceil: number }
