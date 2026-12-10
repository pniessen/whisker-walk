// Shapes the Snowville tales use (the sound plan and the night Points writer).
export type FortPiece = [number, number, number, number, number, number, number[], boolean];
/** put(slot, cell, x, y, z, rgb, alpha, size): writes one slot of the night Points. */
export type PutSlot = (i: number, cell: number, x: number, y: number, z: number, rgb: number[], a: number, size: number) => void;
export type AudioLike = { getMaster?: () => AudioNode | null | undefined } & Record<string, unknown>;
export interface BedWeights { hearth: number; pines: number; sign: number; pond: number; hill: number }
export type Offsets = Record<string, number>;
