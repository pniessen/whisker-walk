// What house.js hands createHouseLife as areaData.house (the fields houselife.js reads). Opaque rows stay `unknown`: they pass through to the stage modules untouched.
import type * as THREE from 'three';
import type { activePlan } from '../world/houseplan.js';
import type { createWallSink, createCellarLid } from '../housewalls.js';
import type { createLevelDrawing } from '../houselevels.js';

type Section = Parameters<typeof createWallSink>[0][number];
export interface LifeHouse {
  levels: Parameters<typeof createLevelDrawing>[1]['levels']; links: Parameters<typeof createLevelDrawing>[1]['links']; start: Parameters<typeof createLevelDrawing>[1]['start']; wing?: Parameters<typeof createLevelDrawing>[1]['wing'];
  sections: (Section & { id: string; base: number })[]; sectionMeshes: Map<string, THREE.Object3D>; panes: Map<string, THREE.Object3D[]>;
  lid?: Parameters<typeof createCellarLid>[0] | null; lidMeshes?: THREE.Object3D[]; plan?: ReturnType<typeof activePlan> & { stack?: { climb?: number } | null }; dress?: { settle?: (...a: unknown[]) => void; update?: (...a: unknown[]) => void; dispose?: () => void } | null;
  secret?: { group?: THREE.Object3D | null; stair?: object[]; open?: object[]; shut?: object[] } | null; wardrobe?: unknown; wonder?: { lightUnder?: THREE.Object3D | null } | null; reveal?: unknown;
  floor: { y: (x: number, z: number) => number; stacked?: boolean; focusY: () => number }; finds?: unknown[]; wingFinds?: unknown[]; wingSlots?: unknown[];
  sun?: { material?: THREE.MeshBasicMaterial } | null; parts?: { frontDoor?: { left: THREE.Object3D; right: THREE.Object3D } | null } & Record<string, unknown>;
  glow?: { update: (...a: unknown[]) => void } & Record<string, unknown> | null; fading?: readonly { obj: THREE.Object3D; minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }[];
}
