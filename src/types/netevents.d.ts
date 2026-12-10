// What a co-walker's world events (src/game/networld.js) reach of the walk session: only the calls made there.
// The full list of a session's fields is src/game/session.js.
import type * as THREE from 'three';

type XZ = { x: number; z: number };
type Visit = number | string;
export type NetRemote = Remote;
type Remote = { playerId?: string; petName?: string; breed?: string; group: THREE.Object3D };
type Foe = {
  current(): { visit: Visit; member: { name: string } } | null | undefined;
  hold(visit: Visit, id: string | undefined, at: XZ): void;
  release(visit: Visit, id: string | undefined): void;
};
type ClanCat = { id: string; buddy?: { target?: THREE.Object3D } | null };
type Item = { id: string; gone?: boolean };

export interface NetSession {
  areaId: string;
  areaData: { bounds?: { minX: number; maxX: number; minZ: number; maxZ: number }; collectibles: { id: string; x: number; z: number; label: string }[] };
  remotes: { list: Remote[] };
  colonyWalk?: unknown;
  job?: { credit?(step: { job: string; step: number; two?: boolean }): void } | null;
  intruders?: (Foe & { flee(visit: Visit): void }) | null;
  rival?: { foe?: Foe | null } | null;
  clanFight?: { hideChallengeFor?(visit: Visit): unknown; chasedOffTogether?(visit: Visit, who: string): unknown } | null;
  clanCats?: { list: ClanCat[]; startBuddy(cat: ClanCat, target: THREE.Object3D, opts: { remote: boolean }): unknown; endBuddy(cat: ClanCat): unknown } | null;
  carry?: {
    items?: { list: Item[]; hold(id: string, on: THREE.Object3D): void; placeAt(id: string, x: number, z: number): void };
    mouth?: { held?: { id?: string } | null; dropped?: { delete(id: string): unknown } };
    onDeck?(x: number, z: number): unknown;
  } | null;
  market?: { remotePick(remote: Remote, itemId: string): unknown } | null;
  strayCats?: { strays?: { name: string; group: THREE.Object3D }[] } | null;
  fx: { burst(pos: THREE.Vector3, color: number, count: number): void };
  // What game/netevents.js reads and writes on top of the above (the walk's own types are in session.d.ts).
  playerId?: string;
  walkStamp?: unknown;
  cat: THREE.Object3D;
  scene: THREE.Scene;
  ground?: { y(x: number, z: number): number } | null;
  net?: { sendEvent(ev: object): void } | null;
  isBlocked?(id: string | undefined): unknown;
  pendingBoop?: { withId?: string; until: number } | null;
  incomingBoop?: { fromId: string | undefined; until: number } | null;
  rally?: { count: number; lastId: string | undefined; at: number } | null;
  duetWindow?: { withId: string | undefined; until: number } | null;
  tippables: { list: { id: string; group: THREE.Object3D }[]; tipById(id: unknown): unknown };
  knockables?: { list: { id: string; kind: string; group: THREE.Object3D }[]; knockById(id: string): unknown } | null;
  secrets: { list: { key: string; group: THREE.Object3D }[] };
  scent: { digById(id: unknown): { id: string; x: number; z: number } | null | undefined };
  collectibleMeshes: Map<unknown, THREE.Object3D>;
  critters: { reactToMeow(pos: THREE.Vector3): unknown };
  farm?: { reactToMeow(pos: THREE.Vector3): unknown } | null;
  toy: { active: boolean; claimed?: boolean; held?: boolean; mesh: THREE.Object3D; retrieve(): unknown; setPosition(p: THREE.Vector3): unknown };
  batReady?: boolean;
  remoteToy?: unknown;
  yarnGrace?: number;
  tagChain: { completed?: boolean };
  goals?: { noteDuoRemote(id: unknown): unknown } | null;
  areaLife?: { credit?(ev: object): unknown } | null;
}

/** One event as it came off the wire. The types are only what each field claims to be: every one is checked where it is read. */
export interface NetEvent {
  type: string;
  id?: string;
  job?: unknown;
  step?: number;
  done?: unknown;
  area?: unknown;
  visit?: Visit;
  fled?: unknown;
  catId?: unknown;
  on?: unknown;
  itemId?: unknown;
  pos?: unknown;
  cat?: unknown;
  quiet?: boolean;
  tipId?: unknown;
  knockId?: unknown;
  treatId?: unknown;
  collectibleId?: unknown;
  breed?: string;
  toId?: string;
  withId?: string;
  goalId?: unknown;
  ev?: unknown;
}

export interface NetHud { toast(text: string): unknown }
export interface ColonyPartner { playerId?: unknown; petName?: unknown }

/** The co-walker roster as game/netevents.js wraps it (remotecats.js): the calls it makes and replaces. */
export interface NetRemotes {
  list: Remote[];
  upsert: (profile: { playerId?: string } | null | undefined, ...rest: unknown[]) => Remote | null | undefined;
  remove: (...args: unknown[]) => unknown;
  update: (...args: unknown[]) => unknown;
}
/** The walk's carryables as netevents reads them. */
export interface NetItems { list: (Item & { holder?: unknown })[]; take(id: string): unknown; hold(id: string, on: THREE.Object3D): void }
/** The deps createNetEvents is given: only the calls it makes. */
export interface NetLog { awardOnce(kind: string, key: string, text: string): number }
export interface NetAudio { purr(): unknown }
export interface NetSamples { has(breed: unknown): boolean; play(breed: unknown, opts: { rate: number; volume: number }): unknown }
export interface NetCloud { recordGreet(id: string | undefined, secret: unknown, otherId: string | undefined, walkStamp: unknown): Promise<number> }
export interface MetPlayersLike { add(id: string | undefined): unknown }
export type NetHandler = { bivarianceHack(s: NetSession, ev: NetEvent): unknown }['bivarianceHack'];
export interface NetDeps {
  MP?: boolean;
  getCloud: () => NetCloud | null | undefined;
  getPsecret: () => unknown;
  log: NetLog;
  hud: NetHud;
  audio: NetAudio & object;
  samples: NetSamples;
  catVoice: (rate: number) => unknown;
  applyGoalResult: { bivarianceHack(s: NetSession, result: unknown): unknown }['bivarianceHack'];
  getPartner?: () => ColonyPartner | null | undefined;
  onBorderCross?: NetHandler;
  onWalkOn?: NetHandler;
  onWalkOnAsk?: NetHandler;
  onWalkOnHave?: NetHandler;
  metPlayers?: MetPlayersLike | null;
}
