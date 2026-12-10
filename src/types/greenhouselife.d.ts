// What the Greenhouse life reads from its ctx (greenhouse.js builds it). Every field is optional: a bare test life skips them.
import type * as THREE from 'three';
export interface GreenhouseCtx {
  scene?: THREE.Scene;
  ground?: { y: (x: number, z: number) => number };
  reducedMotion?: boolean;
  roomSeed?: number | string | null;
  visits?: number;
  rooms?: boolean;
  dusk?: boolean;
  night?: boolean;
  quality?: string;
  now?: Date;
  season?: string;
  jobActive?: boolean;
  jobSet?: boolean;
  holidayDecor?: string;
  fest?: unknown;
  jobFlags?: unknown;
  fx?: { rainbow?: number | null; [key: string]: unknown } | null;
  audio?: { findChime?: () => void; [key: string]: unknown } | null;
  mist?: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null;
  roomMist?: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null;
  koi?: THREE.Object3D | null;
  shafts?: THREE.Object3D | null;
  roomShafts?: THREE.Object3D[];
  butterflies?: { lift?: () => void; update: (dt: number, t: number, at: { x: number; y: number; z: number } | null) => void; land: (at: { x: number; y: number; z: number }) => void; [key: string]: unknown } | null;
  weather?: { isRaining: () => boolean; setSheltered: (on: boolean) => void; [key: string]: unknown } | null;
  log?: { awardOnce: (type: string, key: string, label: string) => number; count?: (key: string) => number; [key: string]: unknown } | null;
  progression?: { state?: object; addPoints?: (n: number) => unknown; recordSighting?: (page: string) => void; [key: string]: unknown } | null;
  [key: string]: unknown;
}
