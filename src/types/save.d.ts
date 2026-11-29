// Shapes of the sanitized save data the rules modules produce and accept.
// Ground truth is each module's sanitize*/empty* function. Types only.

// ---- colony.js -------------------------------------------------------------
export interface ColonyCat {
  name: string;
  finder: string;
  area: string;
  x: number;
  z: number;
  /** accessory id, or null */
  wear: string | null;
  tamedBy: string | null;
  /** 'walk-<ms>' stamp; only ever set while tamedBy is set */
  tamedWalk: string | null;
}
export interface ColonyFeed {
  cat: string;
  by: string;
  walk: string;
  /** 0..HEAD_START_MAX */
  head: number;
}
export type TradeStatus = 'offered' | 'accepted' | 'declined' | 'cancelled';
export interface ColonyTrade {
  id: number;
  from: string;
  to: string;
  give: string;
  want: string;
  status: TradeStatus;
}
export interface ColonyPartner {
  playerId: string;
  petName: string;
  wardrobe: string[];
}
export interface ColonySeen {
  feedKeys: string[];
  tamed: string[];
  trades: number[];
  /** YYYY-MM-DD or null */
  day: string | null;
}
export interface Colony {
  id: string | null;
  partner: ColonyPartner | null;
  cats: ColonyCat[];
  feeds: ColonyFeed[];
  trades: ColonyTrade[];
  tradesApplied: number[];
  rewarded: string[];
  seen: ColonySeen;
}
/** What the server shares of a pairing: no tradesApplied / rewarded / seen. */
export interface ColonyRemote {
  id: string;
  partner: ColonyPartner;
  cats: ColonyCat[];
  feeds: ColonyFeed[];
  trades: ColonyTrade[];
}
export type ColonySnapshot =
  | { status: 'bad' }
  | { status: 'denied' }
  | {
      status: 'unpaired';
      invite: { code: string; expiresAt: string | null; joinerPetName: string | null } | null;
      joining: { inviterPetName: string } | null;
    }
  | { status: 'paired'; remote: ColonyRemote };
export interface TamingProgress {
  have: number;
  need: number;
  headStart: number;
  byPlayer: { by: string; n: number }[];
  feeders: number;
  tamed: boolean;
  needsSecondFeeder: boolean;
}
export type CanFeedResult = 'bad' | 'full' | 'ok' | 'tamed' | 'fed-this-walk' | 'waiting';
export interface ColonyNews {
  lines: string[];
  any: boolean;
  seen: ColonySeen;
}
export interface ColonyOpts {
  members?: number;
  now?: number;
}
export interface KnownItemsOpts {
  knownItems?: Set<string>;
}

// ---- marks.js --------------------------------------------------------------
export type MarkKind = 'scratch' | 'dig' | 'drop' | 'border' | 'den';
export type MarkArea =
  | 'neighborhood' | 'park' | 'seaside' | 'docks' | 'woods' | 'river' | 'moor' | 'pines'
  | 'gorge' | 'farm' | 'fair' | 'roofs' | 'market' | 'lighthouse' | 'den';
export interface Mark {
  kind: MarkKind;
  /** prop id; null for a dig */
  id: string | null;
  x: number;
  z: number;
  at: number;
  contested: boolean;
  /** CARRY_KINDS entry for a drop or den keepsake, else null */
  item: string | null;
}
export type Marks = Record<MarkArea, Mark[]>;

// ---- scars.js --------------------------------------------------------------
export type ScarSite = 'face' | 'shoulder' | 'back' | 'side' | 'hind';
export type ScarStage = 'full' | 'half' | 'faint';
export interface Scar {
  site: ScarSite;
  /** walks left, 0..SCAR_WALKS */
  left: number;
}
export interface ScarredIntruder {
  id: string;
  scars: Scar[];
}
export interface RenderedScar {
  site: ScarSite;
  stage: ScarStage;
  side: 'l' | 'r';
}

// ---- outfits.js ------------------------------------------------------------
/** slot -> accessory id; empty slots left out */
export type WearMap = Partial<Record<'collar' | 'head' | 'face' | 'neck' | 'body' | 'back' | 'feet', string>>;
export interface Outfit {
  /** 'o1'..'o5' */
  id: string;
  wear: WearMap;
}
export interface AccessoryCatalog {
  accessories: Record<string, { slot: string }>;
}

// ---- usage.js --------------------------------------------------------------
export interface UsageEntry {
  n: number;
  last: number;
}
export type Usage = Record<string, UsageEntry>;

// ---- catrole.js ------------------------------------------------------------
export interface CatRole {
  born: number;
  /** RANK_KEYS id of a special role, or null */
  pick: string | null;
  stem: number | null;
  /** 0..2 */
  seen: number;
}

// ---- clanhomes.js ----------------------------------------------------------
export interface ClanHome {
  readonly neighbours: readonly string[];
  readonly pickable: boolean;
}

// ---- den.js ----------------------------------------------------------------
export interface DenItem {
  name: string;
  price: number;
}
export interface DenSpot {
  id: string;
  x: number;
  z: number;
}

// ---- skills.js / discoveries.js / visits.js --------------------------------
export interface SkillProgress {
  have: number;
  need: number;
}
export interface FriendRungs {
  met: number;
  friend: number;
  best: number;
}
export type VisitStyle = 'A' | 'B' | 'C';
export interface VisitPrize {
  id: string;
  isNew: boolean;
}

export interface DiscoveryLog {
  startWalk(): void;
  entries(): [string, number][];
  restore(entries: Iterable<[string, number]>): void;
  count(key: string): number;
  mark(key: string): void;
  award(type: string, key: string, label?: string): number;
  awardOnce(type: string, key: string, label?: string): number;
}
/** The slice of progression that discoveries.js needs (a stand-in works in tests). */
export interface DiscoveryProgression {
  addPoints(points: number): unknown;
  recordFeat?(type: string): unknown;
}
