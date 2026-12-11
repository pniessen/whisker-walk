// Shapes inside game/clanfight.js: the walk session fields it reads, and the beat it is playing.
import type * as THREE from 'three';
/** The walk session fields the fight reads and writes (the full list is src/game/session.js). */
export interface FightSession {
  cat: THREE.Object3D;
  cameraMode?: unknown; chasing?: unknown; perched?: unknown; fight?: unknown;
  fightGait?: number; fightLift?: number; fightPitch?: number; fightRoll?: number; fightPose?: unknown;
}
/** A round's result event from fight.js (the fields the fight reads; the rest travel with it). */
export interface FightRound { type?: string; won?: boolean; move?: string; answer?: string; special?: boolean; [key: string]: unknown }
/** The beat being played: its kind and clock, plus what a round beat adds. */
export interface FightBeat {
  kind: string; t: number;
  beat?: number; move?: string; answer?: string; won?: boolean; bursts?: number; landed?: boolean;
  ev?: FightRound; a?: FightAction; len?: number; prevU?: number;
  slashed?: boolean; thumped?: boolean; feathered?: boolean;
  /** ?flow=1: the action runs on into the beat; a combo's missed second reply. */
  carry?: boolean; missed?: boolean;
}
/** What actionFor says a round plays as. */
export interface FightAction { kind: string; by?: string; big?: boolean; [key: string]: unknown }
/** A round's beat once it has its action: the clocks and the action are set. */
export interface RoundBeat extends FightBeat { ev: FightRound; a: FightAction; len: number; prevU: number }
