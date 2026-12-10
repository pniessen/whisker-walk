// Shapes src/fairgames.js takes and hands out: the Fairground's three games.
import type { Spot } from './woods.js';

export type FairGameId = 'cans' | 'ducks' | 'bell';
export type FairGameState = 'offer' | 'playing' | 'won';
/** A perch, as far as the tin-can counter cares. */
export interface FairPerch extends Spot { y: number }
/** What the games read of the cat each step (fairshow.js readCat). */
export interface FairCat extends Spot { y?: number; perched?: boolean; perch?: unknown; inWater?: boolean; speed: number; pouncing?: boolean; fx?: number; fz?: number; mouthFull?: boolean }
/** A duck's model in the pool (world/fair.js rides.ducks). */
export interface FairDuckModel { position: { x: number; z: number }; rotation: { y: number } }
/** What the games read of world/fair.js's record. */
export interface FairArea {
  anchors: { tinCanCounter: FairPerch; tinCanPlay: Spot; duckPool: Spot & { r: number }; bellPad: Spot };
  perches?: readonly FairPerch[];
  rides?: { ducks?: readonly FairDuckModel[] };
}
/** What E would do for a game where the cat stands. */
export type FairAction =
  | { kind: 'play'; game: FairGameId; again: boolean; duck?: undefined }
  | { kind: 'bat'; game?: undefined; duck?: undefined }
  | { kind: 'pick'; duck: number; game?: undefined };
/** One thing that happened, as takeEvents() hands it over (fairgamefinds.js adds the finds). */
export interface FairEvent { type: string; game?: FairGameId; auto?: boolean; ids?: number[]; left?: number; duck?: number; n?: number; level?: number; ring?: boolean; tries?: number; id?: string; x?: number; z?: number }
