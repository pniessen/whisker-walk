// What a co-walker's world events (src/game/networld.js) reach of the walk session: only the calls made there.
// The full list of a session's fields is src/game/session.js.
import type * as THREE from 'three';

type XZ = { x: number; z: number };
type Visit = number | string;
type Remote = { playerId?: string; petName?: string; group: THREE.Object3D };
type Foe = {
  current(): { visit: Visit; member: { name: string } } | null | undefined;
  hold(visit: Visit, id: string | undefined, at: XZ): void;
  release(visit: Visit, id: string | undefined): void;
};
type ClanCat = { id: string; buddy?: { target?: THREE.Object3D } | null };
type Item = { id: string; gone?: boolean };

export interface NetSession {
  areaId: string;
  areaData?: { bounds?: { minX: number; maxX: number; minZ: number; maxZ: number } };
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
  fx?: { burst(pos: THREE.Vector3, color: number, count: number): void } | null;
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
}

export interface NetHud { toast(text: string): unknown }
export interface ColonyPartner { playerId?: unknown; petName?: unknown }

// ── What src/game/netevents.js reaches: the session, a remote event and the factory's helpers (only the calls made there) ──
type Placed = { id: string; group: THREE.Object3D };
/** A boop this cat asked for (withId) or was asked for (fromId), open until `until` (nowSec). */
type BoopAsk = { withId?: string; fromId?: string; until: number };

export interface NetEventsSession extends NetSession {
  ground?: { y(x: number, z: number): number } | null;
  net?: { sendEvent(ev: object): void } | null;
  playerId?: string;
  walkStamp?: string;
  cat: THREE.Object3D;
  scene: { remove(obj: THREE.Object3D | undefined): unknown };
  fx: { burst(pos: THREE.Vector3, color: number, count: number): void };
  isBlocked?: (id: string | undefined) => boolean;
  pendingBoop?: BoopAsk | null;
  incomingBoop?: BoopAsk | null;
  rally?: { count: number; lastId: string | undefined; at: number } | null;
  tagChain?: { completed?: boolean } | null;
  duetWindow?: { withId: string | undefined; until: number } | null;
  tippables: { list: Placed[]; tipById(id: string | undefined): unknown };
  knockables?: { list: (Placed & { kind?: string })[]; knockById(id: string): unknown } | null;
  secrets: { list: { key: string; group: THREE.Object3D }[] };
  scent: { digById(id: string | undefined): { id: string; x: number; z: number } | null | undefined };
  collectibleMeshes: Map<string | undefined, THREE.Object3D>;
  areaData: NonNullable<NetSession['areaData']> & { collectibles: { id: string; x: number; z: number; label: string }[] };
  critters: { reactToMeow(pos: THREE.Vector3): unknown };
  farm?: { reactToMeow(pos: THREE.Vector3): unknown } | null;
  toy: { active: boolean; claimed?: boolean; held: boolean; mesh: THREE.Object3D; retrieve(): void; setPosition(pos: THREE.Vector3): void };
  batReady?: boolean;
  remoteToy?: unknown;
  yarnGrace?: number;
  goals?: { noteDuoRemote(goalId: string | undefined): unknown } | null;
  areaLife?: { credit?(ev: object): unknown } | null;
}

/** A remote event as netevents.js reads it: each field is what the sender claims, checked where it matters. */
export interface RemoteEvent extends NetEvent {
  quiet?: boolean;
  tipId?: string;
  knockId?: unknown;
  treatId?: string;
  collectibleId?: string;
  breed?: string;
  toId?: string;
  withId?: string;
  goalId?: string;
  ev?: unknown;
}

/** What createNetEvents is handed (src/boot/systems.js). Methods, so a caller's narrower parameters still fit. */
export interface NetEventsDeps {
  MP?: boolean;
  getCloud(): { recordGreet(myId: string | undefined, mySecret: unknown, otherId: string | undefined, walkStamp: string | undefined): Promise<number> } | null | undefined;
  getPsecret(): unknown;
  log: { awardOnce(type: string, key: string, label: string): number };
  hud: NetHud;
  audio: { purr(): void };
  samples: { has(breed: string | undefined): boolean; play(breed: string | undefined, opts: { rate: number; volume: number }): unknown };
  catVoice(pitch: number): unknown;
  applyGoalResult(s: NetEventsSession, res: unknown): unknown;
  getPartner?: () => ColonyPartner | null | undefined;
  onBorderCross?(s: NetEventsSession, ev: RemoteEvent): unknown;
  onWalkOn?(s: NetEventsSession, ev: RemoteEvent): unknown;
  onWalkOnAsk?(s: NetEventsSession, ev: RemoteEvent): unknown;
  onWalkOnHave?(s: NetEventsSession, ev: RemoteEvent): unknown;
  metPlayers?: { add(id: string | undefined): unknown } | null;
}

/** A remote cat as takeHeldItemsWithRemotes reads it (src/remotecats.js). */
export type RosterCat = { playerId?: string; petName?: string; breed?: string; group: THREE.Object3D };
/** The walk's remote cats, whose upsert/remove/update takeHeldItemsWithRemotes wraps. Methods, so the real ones fit. */
export interface RemoteRoster {
  list: RosterCat[];
  upsert(...args: unknown[]): unknown;
  remove(...args: unknown[]): unknown;
  update(...args: unknown[]): unknown;
}
/** The carryable items (src/carryables.js), as far as netevents.js moves them. */
export interface HeldItems {
  list: { id: string; holder?: THREE.Object3D | null; gone?: boolean }[];
  take(id: string): unknown;
  hold(id: string, on: THREE.Object3D): unknown;
}
/** The walk's clan cats, read when a co-walker is rebuilt: each one's escort (buddy) may follow her new cat. */
export type ClanList = { list?: ({ buddy?: { target?: THREE.Object3D | null; attached?: boolean } | null } | null)[] };
