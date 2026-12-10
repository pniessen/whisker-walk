// The shape of what a stage is handed and gives back (types only).
/**
 * @typedef {{
 *   host: import('../../types/placestory.js').StoryHost,
 *   S: ReturnType<typeof import('./scene.js').createParkScene>,
 *   cat: import('three').Object3D,
 *   audio?: { trill?: (v?: number, p?: number) => void, cluck?: (v?: number, p?: number) => void },
 *   stalking: () => boolean,
 *   scare: () => void,
 *   complete: () => void,
 * }} Ctx
 * @typedef {{
 *   update(dt: number, p: { x: number, y: number, z: number }, speed: number): void,
 *   targets?(): { x: number, z: number, h?: number }[],
 *   prompt?(p: { x: number, y: number, z: number }): string | null,
 *   interact?(): void,
 *   dispose?(): void,
 * }} Stage
 */
/** What a stage with no mark hands back: one list for all of them, so asking each frame makes nothing. Never written to. */
export const NO_MARKS = /** @type {{ x: number, z: number, h?: number }[]} */ ([]);
