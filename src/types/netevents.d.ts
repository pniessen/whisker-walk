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
