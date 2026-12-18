// Shapes of the Reef's vertex-colour "soup" drawing kit (src/world/reefsealsparts.js, reefdiversparts.js).
import type { Soup } from '../world/reefsealsparts.js';
/** An sRGB triple, 0..255. */
export type Rgb = readonly number[];
/** One vertex colour: top and bottom, plus a ring-by-ring colour, a mottle, spots. */
export interface SoupCol { top?: Rgb; bot?: Rgb; spots?: number; seed?: number; ring?: (s: number) => SoupCol; mot?: (k: number, i: number, w: number) => Rgb | null | false | undefined }
/** A point a tube's spine fills in. */
export interface SpineOut { x: number; y: number; z: number }
export type Spine = (s: number, o: SpineOut) => void;
/** The two radii at s along a tube. */
export type Radius = (s: number) => readonly number[];
/** The soup's drawing calls, handed to a stage chunk by useKit. */
export interface SoupKit {
  tube: (soup: Soup, spine: Spine, rad: Radius, rings: number, sides: number, m: ArrayLike<number>, col: SoupCol) => void;
  ellipsoid: (soup: Soup, m: ArrayLike<number>, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, col: SoupCol, rings?: number, sides?: number) => void;
  paddle: (soup: Soup, m: ArrayLike<number>, a: readonly number[], b: readonly number[], w: number, th: number, col: SoupCol, rings?: number, sides?: number) => void;
  bodyMatrix: (x: number, y: number, z: number, yaw: number, pitch: number, roll: number, size: number) => ArrayLike<number>;
}
/** A seal (reefseals.js) as the drawing sees it. */
export interface SealLook { tone: 'spotted' | 'pale'; id: number; size: number }
/** A seal's pose (sealPose, sleeperPose): x y z yaw pitch roll breathe beat paddle, all numbers, some missing. */
export type SealPose = Record<string, number>;
/** A den or an octopus's place: x, z, yaw. */
export interface RockAt { x: number; z: number; h: number; r: number }
export interface DenAt { x: number; z: number; yaw: number }
/** An octopus pose (octopusPose): tone, then numbers (peek, bz, eyes). */
export interface OctoPose { tone: Rgb; [k: string]: number | Rgb }
/** A dolphin's pose: x y z yaw pitch roll size beat. */
export type DolPose = Record<string, number>;
/** A diver's pose (reefdivers.js): place, wave, kick, beat, look, swing, roll, grip. */
export interface DiverPose { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; wave: number; kick: number; beat: number; swing: number; grip: number; look: { accent: Rgb; skin: Rgb; hair?: Rgb | null; style?: string } }
/** The big spotted shark's pose. */
export type SharkPose = Record<string, number>;
