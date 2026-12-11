// Shapes shared by the cat's wear builders (src/cat/hats.js, glasses.js, cape.js, coat.js, waterlook.js, redress.js).
import type * as THREE from 'three';

/** One head's glasses spec (glasses.js GLASSES.cat, GLASSES.hen); only the cat's has a `yaw`. */
export interface GlassesSpec {
  eyes: ReadonlyArray<readonly number[]>;
  normal: string;
  yaw?: number;
  skull: readonly number[];
  ringR: number;
  tube: number;
  lift: number;
  glintR: number;
  bridge: { rise: number; out: number; attach: number };
}
/** A material a freed tree may carry, with the colour map it may own. */
export type FreeableMaterial = THREE.Material & { map?: THREE.Texture | null };
/** What a traverse() meets when a build is freed: any object, which may hold a geometry and materials. */
export interface FreeableNode extends THREE.Object3D { isSprite?: boolean; isLight?: boolean; geometry?: THREE.BufferGeometry; material?: FreeableMaterial | FreeableMaterial[] }
/** What the cape's tie keeps out of (cape.js clear): the body's scale, the torso's centre height and the underside's chest and belly balls. */
export interface TieShape { bs: readonly number[]; cy: number; chestCentre: number[]; balls: ReadonlyArray<{ at: readonly number[]; r: readonly number[] }> }
/** capeTieGeometry's options (model.js capeOn). */
export interface CapeTieOpts { simple?: boolean; clasp?: boolean; throat: number[]; band: THREE.ColorRepresentation; gold: THREE.ColorRepresentation; shape: TieShape; C?: CapeCloth }
/** A cape's cloth (cape.js CAPE, CAPE_SIT). */
export interface CapeCloth { zFront: number; zBack: number; zBackSide: number; wrapFront: number; wrapMid: number; wrapBack: number; inflate: number; flare: number }
/** What coat.js coatFromStyle reads of a STYLE row (model.js): its colours and markings. */
export interface CoatStyle { base: number; belly: number; accent: number; patches?: boolean; patch2?: number; calicoMore?: boolean; cow?: boolean; band?: boolean; stripes?: boolean; bib?: boolean; body?: readonly number[] }
/** What waterlook.js reads of a water state (src/waterstate.js): its mode and shake; applyWaterLook also writes `sink`. */
export interface WaterLook { mode: string; shake: number; sink: number }
/** A colour, or a colour per vertex (column i, row j) of a hat's grid: a weave, a check. */
export type Paint = THREE.ColorRepresentation | ((i: number, j: number) => THREE.ColorRepresentation);
/** One vertex of hats.js grid(): its point, its colour and (optionally) the way its face should point. */
export interface GridVertex { p: THREE.Vector3; c: THREE.ColorRepresentation; out?: THREE.Vector3 | null }
/** hats.js tube()'s section: its sides, and radius and colour per centre i and angle a round it. */
export interface TubeOpts { closed?: boolean; sides: number; radius: (i: number, a: number) => number; colour: (i: number, a: number) => THREE.ColorRepresentation }
/** A row of a draped brim's profile (hats.js drapedBrim). */
export interface BrimRow { r: number; d: number; c: Paint; out?: number }
/** A point on a brim hat's wall and its outward direction, [point, dir] (hats.js brimHat). */
export type WallAt = (th: number, f: number, out?: number) => THREE.Vector3[];
/** A round hat's spec (hats.js BRIM_HATS, cartwear.js CART_BRIMS); see the comment over BRIM_HATS. */
export interface BrimSpec {
  at: readonly number[]; crownR: number; taper: number; flare?: readonly number[]; crownH: number; crownTop: string;
  brimW: number; brimDroop: number; segs?: number; domeRows?: number;
  crown: Paint; brim?: Paint; edge?: Paint;
  wall?: ReadonlyArray<readonly [number, THREE.ColorRepresentation | null]>;
  wallSimple?: ReadonlyArray<readonly [number, THREE.ColorRepresentation | null]>;
  cap?: ReadonlyArray<readonly [number, THREE.ColorRepresentation]>;
  rings?: ReadonlyArray<readonly [number, Paint, number?]>;
  wave?: (th: number, f: number) => number;
  peak?: { len: number; slope: number; span: number; c: THREE.ColorRepresentation; shine: THREE.ColorRepresentation };
  extra?: (parts: THREE.BufferGeometry[], kit: { wallAt: WallAt }, simple: boolean) => void;
}
/** A peaked cap's colours (hats.js CAP_LOOKS, cartwear.js CART_CAPS). */
export interface CapLook { panel: readonly number[]; peak: number; stitch: number; button?: number; fleck?: number; check?: number }
