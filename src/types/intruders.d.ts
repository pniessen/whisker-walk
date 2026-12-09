// The visit createIntruders holds while a neighbouring warrior is on the map (strictNullChecks typing).
import type * as THREE from 'three';
export type IntruderGround = { y(x: number, z: number): number; tilt(x: number, z: number, yaw: number, out: { pitch: number; roll: number }): unknown };
export interface IntruderStage { pose: string; x: number; z: number; y: number; pitch: number; roll: number }
export interface IntruderVisit {
  visit: number; clan: string;
  member: ReturnType<typeof import('../clancast.js').clanCast>[number];
  route: readonly { readonly x: number; readonly z: number }[];
  len: number; start: number; s: number;
  state: 'walking' | 'catching' | 'held' | 'fleeing' | 'gone';
  holders: Map<string, { since: number; local: boolean }>;
  face: { x: number; z: number } | null;
  stage: IntruderStage | null;
  hostile: boolean; noticed: boolean; fled: boolean;
  run: { from: number; to: number; dur: number; el: number } | null;
  group: THREE.Group;
  tag: THREE.Sprite | null;
  inScene: boolean;
}
