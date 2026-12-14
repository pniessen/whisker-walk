// Shapes the Treehouse critters write and read: the out-parameters of the pose functions, and the life context.
/** A bird on a post: where it is, whether it is mid-flight, which way it faces, how far it pecks. */
export interface BirdPose { k: number; x: number; y: number; z: number; flying: boolean; yaw: number; bob: number }
/** A firefly or a mote: a place and how bright it is. */
export interface GlowPoint { x: number; y: number; z: number; glow: number }
/** A falling leaf; `u` runs 0 (up in the leaves) to 1 (on the ground). */
export interface LeafPoint { u: number; x: number; y: number; z: number }
/** A leaf thrown up by a landing: a place and how much of it is left. */
export interface BurstPoint { x: number; y: number; z: number; fade: number; glow: number }
/** The one scratch object the surprise's poses are written into (lantern, heart, owl): every field any of them sets. */
export interface SurprisePoint { x: number; y: number; z: number; hue: number[]; fade: number; glow: number; pitch: number; yaw: number; bank: number; spread: number; away: boolean }
/** What the sound functions read of the audio module. */
export interface CritterAudio { getContext?: () => AudioContext | null; getMaster?: () => AudioNode; isMuted?: () => boolean }
/** walk.js's life context, as the Treehouse critters read it. */
export interface CritterCtx {
  scene: import('three').Scene; reducedMotion?: boolean; tier?: { shadows?: boolean; bare?: boolean; name?: string; rung?: number } | null; audio?: CritterAudio | null;
  roomSeed?: number; visits?: number; dusk?: boolean; weather?: { condition?: string } | null; surprise?: string | null; surpriseAt?: number; tea?: boolean;
  jobFlags?: { quiet?: boolean; owl?: { on?: boolean; yaw: number; up: number } | null };
  holidayDecor?: string; now?: Date; post?: boolean; doc?: Document | null; ground?: { y?: (x: number, z: number) => number }; eve?: string | null;
  [key: string]: unknown;
}
