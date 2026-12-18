// Shapes the Old House plan's rows share (src/world/houseplan.js), so its helpers can type their parameters on one line.
export interface Rect { minX: number, maxX: number, minZ: number, maxZ: number }
export interface Room extends Rect { id: string, level: string, zone?: string, open?: boolean, wallH?: number }
export interface Stair { id: string, from: string, to: string, x0: number, z0: number, x1: number, z1: number, width: number, owner?: string, open?: boolean, wallH?: number }
export interface Piece { id: string, room: string, level: string, kind: string, x: number, z: number, rotY: number, w: number, d: number, h: number, r: number, look?: string | null, ledge?: boolean, fade?: boolean, free?: boolean }
export interface Doorway { id: string, rooms: readonly string[], axis: string, x: number, z: number, width: number, open?: boolean }
export interface Win { room: string, side: string, at: number, width: number, sill: number, head: number, round: boolean }
export interface Pt { x: number, z: number }
export interface Leaf { hinge: Pt, d: number, w: number }
export type Plan = typeof import('../world/houseplan.js').OLD_HOUSE_PLAN & { stack?: { climb?: number, gap?: number, slab?: number } | null, lawn?: readonly object[], maxGrade?: number, windowEach?: boolean, doorH?: number }
export interface Circle { x: number, z: number, r: number, level?: string, guard?: boolean }
export interface Ledge extends Rect { id: string, room: string, level: string, y: number }
export interface Edge { fixed: number, run: string, lo: number, hi: number }
