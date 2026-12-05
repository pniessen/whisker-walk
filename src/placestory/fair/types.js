// The shapes the Fairground story's files hand each other. No code.

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {At & { yaw: number, r: number, seatKind: string, rideId: string }} Seat */
/** @typedef {{ sim: { mgr: { offOnly: boolean, horses: Seat[] }, swept(x: number, z: number): boolean }, riding: Seat | null, games: { bell: { lent: boolean, primed: number, level: number, rung: boolean, hits: number } }, show: import('./crowd.js').Show | null }} Fair  the walk's session.fair (src/fairlive.js) */
/** @typedef {{ x: number, y: number, z: number, kind: string, pose?: string, storyBack?: boolean, storyRoof?: boolean }} Perch */
/** @typedef {{ inputActive: boolean, perchY: number, halt?(): void, startClimb?(arc: object): void, climbOffset?: At }} Player */
/** @typedef {StoryHost['session'] & { fair?: Fair, cat: import('three').Object3D, pounceTime?: number, perchHold?: object | null, climbT?: number, cameraMode?: boolean }} Session */
/** @typedef {{ trill?(v: number): void } & Parameters<typeof import('../../catvoice.js').callVoice>[0]} Audio */

/**
 * What every part of the story is given.
 * @typedef {object} Ctx
 * @property {StoryHost} host
 * @property {Session} session
 * @property {Fair} fair
 * @property {Player} player
 * @property {Audio | undefined} audio
 * @property {ReturnType<typeof import('./rival.js').createRival>} rival
 * @property {ReturnType<typeof import('./crowd.js').createCrowd>} crowd
 * @property {ReturnType<typeof import('./things.js').buildFairCast>} cast
 * @property {() => import('../../types/placestory.js').PlaceStoryRecord} saved  her record, as last read
 * @property {() => void} read  reads it again, after a write
 * @property {() => boolean} friend
 * @property {(volume?: number, pitch?: number) => void} voice
 * @property {(who: 'his' | 'hers', n: number) => void} ribbons
 */
export {};
