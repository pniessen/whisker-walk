// The walk session as the couch chunk (src/coop/index.js) reads and writes it: only the fields it touches.
// The full list of a session's fields is src/game/session.js; fields filled in after the walk starts are optional here.
import type * as THREE from 'three';
import type { groundOf } from '../ground.js';
import type { createRemoteCats } from '../remotecats.js';
type Bumps = { x: number; z: number; r: number }[];
export interface CoopSession {
  scene: THREE.Scene;
  cat: THREE.Object3D;
  areaId: string;
  areaData: Parameters<typeof groundOf>[0];
  areaLife?: unknown;
  ground: ReturnType<typeof groundOf>;
  remotes: ReturnType<typeof createRemoteCats>;
  reducedMotion?: boolean;
  started?: boolean;
  net?: unknown;
  cameraMode?: boolean;
  prompt?: unknown;
  idleTime: number;
  traversal?: { busy?: boolean };
  fair?: { riding?: unknown; hopping?: unknown; show?: { bumps?: Bumps }; friendSeat?: unknown };
  fx?: { burst?: (pos: THREE.Vector3, color: number, count: number) => void };
  critters?: { bumps?: Bumps };
  collectibleMeshes: Map<string, THREE.Object3D>;
}
