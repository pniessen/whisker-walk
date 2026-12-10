// Shapes the Old House festival, the holiday finds and the Gorge life are handed (typing only, no runtime).
import type * as THREE from 'three';

export interface PointXYZ { x: number; y: number; z: number }
export interface FestivalSounds { isMuted?: () => boolean; purr?: (level: number) => void; playTune?: (tune: readonly { freq: number; at: number; dur: number }[], gain: number) => void; fanfare?: () => void }
export interface CaveRect { minX: number; maxX: number; minZ: number; maxZ: number }
export interface CaveRecord { id: string; y: number; rects: CaveRect[] }
export interface HolidayFindPlan { id: string; kind: string; holiday?: string; x: number; z: number; look?: string }
export interface HolidayFindEntry extends HolidayFindPlan { worldY: number; group: THREE.Group; twinkle: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; taken: boolean; armed: boolean }
export interface FindFrame { x: number; z: number; pawsY: number; camera?: { position: PointXYZ }; remotes?: { water?: { placed?: boolean }; toPos?: { x: number; z: number }; petName?: string | null }[]; busy?: boolean }
export interface FindArrival { find: HolidayFindEntry | null; by: string; petName: string | null }
export interface FindLog { count: (key: string) => number; mark: (key: string) => void }
export interface FindHud { toast: (line: string) => void }
export interface GorgeGround { y: (x: number, z: number) => number }
export interface GorgeSession { remotes?: { list?: { local?: boolean; group?: { position?: PointXYZ } }[] } }
export interface GorgeFriend { setAmbientMix: (mix: { high: number; cave: number }) => void }
export interface GorgeWeather { setSheltered: (on: boolean) => void }
