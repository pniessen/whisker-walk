// Shapes the rock relief reads (the Gorge's walks, masses, ceilings).
export interface RockShape {
  minX: number; maxX: number; minZ: number; maxZ: number;
  y0: number; y1: number;
  along?: string;
  kind?: string;
}
export interface RockKeep { x: number; z: number; r: number }
export interface RockCol { s: RockShape; kind: string }
export interface RockCap { s: RockShape; ceil: number; top: number }
export interface RockVoid { s: RockShape; floor: number; ceil: number }
export interface RockReliefInput {
  walks: RockShape[]; masses: RockShape[]; ceilings: RockShape[]; seed?: number; keep?: RockKeep[];
}
