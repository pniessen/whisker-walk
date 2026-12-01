// A DOM event whose target is known to be one of the game's own elements (strictNullChecks typing).
export type TargetEvent<E extends Event = Event> = E & { target: HTMLElement };
/** The friend a typed code resolved to, waiting for her to confirm (the Friend codes section of the home screen). */
export interface FriendCodeCandidate { playerId: string; petName: string; breed: string }
