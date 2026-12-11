// Shapes the Market's voice layer (world/marketvoice.js) reads: the fest's sheet painters and pooled-point hooks, the cat and the sound.

/** The sheet painters marketfest.js hands paintVoice. */
export interface VoicePaint {
  g: CanvasRenderingContext2D;
  at: (i: number, f: () => void) => void;
  R: (c: string, x: number, y: number, w: number, h: number) => void;
  E: (c: string, x: number, y: number, rx: number, ry: number) => void;
}
/** A puddle on the cobbles: its middle and its two half-widths. */
export interface VoicePuddle { x: number; z: number; rx: number; rz: number }
/** createVoice's hooks into the fest's pooled Points (marketfest.js). */
export interface VoiceHooks {
  put: (j: number, x: number, y: number, z: number, s: number, c: number, a: number, f?: number) => void;
  alpha: Float32Array;
  tintOf: (j: number, c: number[]) => void;
  I: Record<string, number>;
  gy: number;
  reduced?: boolean;
  night?: boolean;
  force?: string | null;
  puddles?: VoicePuddle[];
}
/** Her place (the fest passes x and z; the meow, landing and puddle read her height too). */
export interface VoiceCat { x: number; y: number; z: number }
/** The sound hooks (the market's sound object carries others too). */
export interface VoiceSound { voice?: (kind: string, dist: number) => void; [key: string]: unknown }
