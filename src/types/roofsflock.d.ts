// Shapes of the Rooftops flock's plan (src/world/roofsflock.js): perches, links, flights and the birds that choose them.
export interface Pt3 { x: number; y: number; z: number }
/** A kind of bird: its critter, size, hop range, the perch kinds it lands on and the height it keeps under. */
export interface BirdKind { critter: string; scale: number; hop: { min: number; max: number }; perches: readonly string[]; below: number; leads: boolean }
export type BirdKindName = 'pigeon' | 'sparrow' | 'gull';
/** A spot a bird sits on. */
export interface Perch { id: string; x: number; y: number; z: number; kind: string; peck: boolean; aliases: readonly string[] }
/** A perch while it is built (its aliases still grow). */
export interface PerchDraft { id: string; x: number; y: number; z: number; kind: string; peck: boolean; aliases: string[] }
/** A flight from a perch to another. */
export interface Link { to: string; kind: string; d: number; shape: string }
export interface FlightPlan { d: number; h: number; time: number; shape: string; top: number }
/** A rail she walks: its id, kind and points. */
export interface Crossing { id: string; kind?: string; points: Pt3[] }
/** A gap, climb or drop: its id, the two ends, and a skill if one is needed. */
export interface Hop { id: string; from: Pt3; to: Pt3; requires?: unknown }
export interface Traversal { crossings?: Crossing[]; gaps?: Hop[]; climbs?: Hop[]; drops?: Hop[] }
export interface Ground { y: (x: number, z: number) => number }
export interface FlockGraph { links: Map<string, readonly Link[]>; homeDist: Map<string, number>; moveEnds: Set<string>; landable: Readonly<Record<string, Set<string>>> }
/** A bird as the choice sees it. */
export interface FlockBird { index: number; kind: string; at: string; flights: number; guideStep: number }
/** A flight chosen: the perch id, the link's kind and shape, the guide's next step. */
export interface Choice { to: string; kind: string; shape: string; guideStep?: number }
/** A bird's home, as ROOFS_BIRDS lists it. */
export interface BirdHome { id: string; kind: string; home: string }
/** A critter spawn. */
export interface CritterSpawn { type: string; x: number; z: number; roofBird: string; labelAs?: string }
/** A perch roofs.js draws and passes in. */
export interface DrawnPerch { id: string; kind: string; x: number; y: number; z: number }
/** A chosen flight, before the guide's step is added. */
export interface Flight { to: string; kind: string; shape: string }
