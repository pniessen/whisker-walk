// Shapes src/fairshowpieces.js reads: what src/fairshow.js hands createPieces.
import type * as THREE from 'three';

/** The game pieces world/fair.js built (its `rides`, as far as the pieces use them). */
export interface FairPieceRides {
  tinCans?: THREE.Object3D[];
  ducks?: THREE.Object3D[];
  bell?: { marker: THREE.Object3D; from: number; to: number };
  crystalBall?: THREE.Object3D;
}

/** The show's own meshes the pieces pose. */
export interface FairPieceMeshes {
  balloon: THREE.Object3D;
  wisp: THREE.Object3D;
  face: THREE.Sprite;
  faceMat: THREE.SpriteMaterial;
}

/** createPieces's options. */
export interface FairPiecesDeps {
  area: { rides: FairPieceRides };
  games: ReturnType<typeof import('../fairgames.js').createFairGames>;
  built: FairPieceMeshes;
  simCat?: unknown;
  A: { tinCanCounter: { x: number; z: number } };
  gy: (x: number, z: number) => number;
  camera: THREE.Camera | null;
  portrait: () => string | null;
  reducedMotion: boolean;
  disposable: { dispose(): void }[];
}
