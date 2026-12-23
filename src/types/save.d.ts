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
  /** a Travelling Cart piece: the week of its cycle (0 to 7) it is sold in */
  cart?: number;
  /** an Upstairs room (src/denrooms.js): owned, never placed */
  room?: boolean;
  /** an Upstairs room's piece: placed only on that room's spots */
  forRoom?: string;
  /** a den style pack's piece (src/denpacks.js) */
  pack?: 'cabin' | 'sea' | 'star' | 'tea';
  /** a style's paper or floor: stands only on the pseudo-spot style-wall / style-floor */
  surface?: 'wall' | 'floor';
  /** a bigger-shop piece (src/shophook.js): its collection; sold only with ?newshop=1 */
  shop?: string;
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
  /** once converted: the stat whose stars `have` and `need` count */
  stat?: string;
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
  recordFeat?(type: string, again?: boolean, key?: string): unknown;
}

// ============================================================================
// ---- Wave 2: progression.js / customcats.js / enemies.js / fightmoves.js ----
// ============================================================================

// ---- customcats.js ---------------------------------------------------------
/** A cleaned cat look (sanitizeLook). `scar` appears only when set (never 'none'). */
export interface CatLook {
  coat: string;
  marks: string;
  pattern: string;
  fur: string;
  eyes: string;
  size: number;
  scar?: string;
  /** The 1 or 2 scars after `scar` (multi-scars); only with a `scar`. */
  moreScars?: string[];
}
/** One of her own cats (sanitizeCustomCats). `catRole` appears only off the default role. */
export interface CustomCat {
  /** 'mine1'..'mine5' */
  id: string;
  name: string;
  personality: string;
  look: CatLook;
  catRole?: CatRole;
  /** only on a sleeping cat: her rank, kept while she has no slot (src/catranks.js) */
  rank?: CatRank;
  /** only on a sleeping cat: her stats record, kept while she has no slot (src/catmerge.js) */
  stats?: CatStatsRecord;
  /** only on a sleeping cat: her earned special roles, kept while she has no slot (src/catroles.js) */
  roles?: CatRoles;
}
/** A cat's earned special roles (src/catroles.js). A cat with nothing has no entry. */
export interface CatRoles {
  /** PICK_ROLES ids she has earned, no repeats, in PICK_ROLES order */
  held: string[];
  /** the role she wears now (one of `held`), or null: her rank */
  on: string | null;
  /** her one open quest: a role id not in `held`, or null */
  quest: string | null;
  /** deeds done per unfinished quest: role id (not held) -> 1..7 (bit 0 deed 1, bit 1 deed 2, bit 2 deed 3) */
  deeds: Record<string, number>;
}
/** A cat's stored rank (src/catranks.js): 1 apprentice, 2 warrior. Absent means a kit. */
export type CatRank = 1 | 2;
/** One cat's stats record (src/catstats/save.js): growth above her starting profile, in points per stat, and her skills. */
export interface CatStatsRecord {
  grow: Record<string, number>;
  skills: string[];
}
/** What activeCat() reports: a custom cat's preset breed and look, or the equipped preset. */
export interface ActiveCat {
  breed: string;
  look: CatLook | null;
  name: string;
  custom: string | null;
}
export interface OwnRecord {
  cat: CustomCat;
  stored: CatRole;
  walks: number;
  /** her earned step: 0 kit, 1 apprentice, 2 warrior */
  step: number;
}
export interface OwnRole {
  id: string;
  role: string | null;
  scale: number;
  name: string;
  stem: number | null;
}
/** The facts the special roles ask of her game. */
export interface RoleFacts {
  walks: number;
  homeGroup: boolean;
  adopted: boolean;
}
export interface CatProfileFields {
  breed: string;
  accessories: Record<string, unknown>;
}
/** A palette entry of customcats.js. */
export interface Swatch {
  readonly hex: number;
  readonly belly?: number;
  readonly label: string;
}

// ---- fightmoves.js ---------------------------------------------------------
export interface FightMove {
  readonly id: string;
  readonly name: string;
  readonly short: string;
  /** a CLUES key, or 'any' */
  readonly answers: string;
  readonly action: string;
  readonly earnAt: number;
  /** paw points, or null when it can only be earned */
  readonly price: number | null;
  readonly hint: string;
  readonly when: string | null;
}
/** The slice of a session that takeMoveLines reads and clears. */
export interface MoveLineSession {
  moveLines?: string[] | null;
}

// ---- enemies.js ------------------------------------------------------------
/** What createEnemyWalkLog persists for a walk (snapshot) and accepts back. */
export interface EnemyWalkSnapshot {
  scuffled: string[];
  forgiven: string[];
}
export interface EnemyWalkLog {
  snapshot(): EnemyWalkSnapshot;
  allowScuffle(name: unknown): boolean;
  scuffleCount(): number;
  markForgiven(name: unknown): void;
  wasForgiven(name: unknown): boolean;
}

// ---- progression.js: the save state ----------------------------------------
export interface Friend {
  breed: string;
  greets: number;
  /** 'walk-<ms>' stamp of the last greet, or null */
  lastWalk: string | null;
}
export interface Streak {
  /** YYYY-MM-DD or null */
  last: string | null;
  count: number;
}
export interface Race {
  date: string | null;
  area: string | null;
  bestMs: number | null;
}
export interface MoonState {
  step: number;
  cells: number;
  /** -1 none */
  stamp: number;
  scope: number;
  jump: Record<string, number>;
  relay: number;
}
export interface ReefState {
  step: number;
  shells: number;
  album: number;
  lab: number;
  wreck: number;
}
export interface CrystalState {
  step: number;
  sparks: number;
  album: number;
  forge: number;
  songs: number;
  deep: number;
  chimes: number;
}
export interface SnowvilleState {
  step: number;
  candles: number;
  album: number;
}
export interface TreehouseState {
  step: number;
  letters: number;
  album: number;
}
export interface JungleState {
  step: number;
  fruit: number;
  album: number;
}
export interface DenState {
  owned: string[];
  /** spot id -> item id */
  placed: Record<string, string>;
}
/** A gift tucked away at a scenic spot. */
export interface Gift {
  area: string;
  spot: string;
}
export interface Equipped {
  cat: string;
  collar: string | null;
  head: string | null;
  face: string | null;
  neck: string | null;
  body: string | null;
  back: string | null;
  feet: string | null;
  custom: string | null;
}
export interface Unlocked {
  cats: string[];
  accessories: string[];
  areas: string[];
}
export interface ClanName {
  name: string | null;
  adopted: boolean;
  /** position of the title's word; present only once a name is set */
  word?: number;
}
export interface ClanPick {
  mine: string | null;
  partner: string | null;
  partnerId: string | null;
}
/** The two den-role verdicts, each a stray name or null. */
export interface ClanRoles {
  medicine: string | null;
  deputy: string | null;
}
export type TutorialFirst = null | 'part' | 'done' | 'skipped' | 'old';
export interface Tutorial {
  first: TutorialFirst;
  camp: boolean;
  /** hint id -> times shown */
  hints: Record<string, number>;
  told: { thing: string | null; visits: number };
  guide?: string;
  gift?: true;
}
/** Facts about the rest of a cleaned save that sanitizeTutorial reads. */
export interface TutorialFacts {
  walked?: boolean;
  earned?: boolean;
  homeWalked?: boolean;
}
/** The save state: what sanitizeState/defaultState produce and createProgression holds. */
export interface State {
  version: number;
  /** SAVE_FORMAT of the build that wrote it (src/saveformat.js): higher than a build's own means "update the game" */
  format: number;
  /** ms of the last change to a choice field on a device, 0 = never recorded (compared by the merge) */
  changedAt: number;
  points: number;
  /** area id -> completed walks */
  walks: Record<string, number>;
  unlocked: Unlocked;
  equipped: Equipped;
  customCats: CustomCat[];
  moreCatSlots: boolean;
  outfits: Outfit[];
  usage: Usage;
  area: string;
  lifetimePoints: number;
  bestWalk: number;
  /** stray name -> greet record */
  friends: Record<string, Friend>;
  petName: string | null;
  /** journal type -> count */
  journal: Record<string, number>;
  golden: string[];
  streak: Streak;
  kitten: { stage: number };
  race: Race;
  moon: MoonState;
  reef: ReefState;
  /** place jobs (additive; SAVE_VERSION unchanged): the last job per place, the done counts, the postcards */
  jobs?: { last: Record<string, string>; done: Record<string, number>; album: Record<string, number> };
  crystal: CrystalState;
  snowville: SnowvilleState;
  treehouse: TreehouseState;
  jungle: JungleState;
  den: DenState;
  /** the new place stories' records (src/placestory/save.js), one per place started */
  placeStories: import('./placestory.js').PlaceStories;
  /** the den cats' wishes and feasts (src/denwishes.js), this child's own */
  denWishes: import('../denwishes.js').DenWishes;
  skills: string[];
  /** feat type -> lifetime tally */
  feats: Record<string, number>;
  duskWalks: number;
  fightsWon: number;
  /** FIGHT_MOVE_IDS entries, catalogue order */
  fightMoves: string[];
  /** preset or custom cat key -> its scars */
  scars: Record<string, Scar[]>;
  scarredIntruders: ScarredIntruder[];
  gifts: Gift[];
  /** names of the strays that are cross with her (the grudges) */
  grudges: string[];
  colony: Colony;
  clanRoles: ClanRoles;
  clan: ClanName;
  marks: Marks;
  retired: string[];
  redeemed: string[];
  visits: number;
  visitPrizesSeen: number;
  visitPrizePending: string | null;
  mapMode: 'north' | 'turn';
  edition: string;
  wordSet: 'on' | 'off' | null;
  clanPick: ClanPick;
  keptOffers: string[];
  tutorial: Tutorial;
  foundWear: string[];
  events: string[];
  /** holiday key -> bitmask of earned pieces */
  holidays: Record<string, number>;
  /** holiday key -> finds kept (christmas, hanukkah; snowstar<year>, up to 12), or { areaId: lit thirds 0..3 } (winter) */
  holidayFinds: Record<string, number | Record<string, number>>;
  sleepingCats: CustomCat[];
  /** the monthly errand's finds so far (src/monthlysave.js): the month id and the ids picked up, or '' and none */
  monthly: { month: string; found: string[] };
  /** the Secret Garden: seeds found and four beds (src/gardenseeds.js) */
  garden: { seeds: Record<string, number>; beds: ({ kind: string; planted: string; watered: string } | null)[] };
  /** the skill-trial rule's one-time migration marker: 1 once run (src/skillwrites.js), 0 on a save from before it */
  trialRule: number;
  /** cat id (preset or made) -> her stats record; absent means the starting profile and no skills */
  catStats: Record<string, CatStatsRecord>;
  /** the day (YYYY-MM-DD) the one-time per-cat conversion ran, null before it (src/catstats/save.js) */
  catStatsSince: string | null;
  /** cat id (preset or made) -> her rank; absent means a kit */
  catRanks: Record<string, CatRank>;
  /** the day (YYYY-MM-DD) the one-time rank conversion ran, null before it (src/catranks.js) */
  catRanksSince: string | null;
  /** cat id (preset or made) -> her earned special roles; a cat with none has no entry (src/catroles.js) */
  catRoles: Record<string, CatRoles>;
}
export interface Rank {
  at: number;
  title: string;
}
export interface RankInfo {
  title: string;
  next: Rank | null;
}
/** What the cloud "Load from cloud" preview shows of a save. */
export interface SavePreview {
  rank: string;
  points: number;
  lifetimePoints: number;
  bestWalk: number;
}
export interface LoadedState {
  state: State;
  changed: boolean;
  farewell: string | null;
  failed?: boolean;
  keepMain?: boolean;
}
/** A copy of a raw save kept beside the save: { at, raw, code }. `code` is the cloud code of the cat it belongs to (null: none). */
export interface SaveBackup {
  at: number | null;
  raw: string;
  code?: string | null;
}
export type BackupKind = 'unreadable' | 'reset' | 'cloud' | 'merge' | 'restore';
export interface BackupInfo {
  kind: string;
  at: number | null;
  newer: boolean;
  restorable: boolean;
  points: number | null;
  lifetimePoints: number | null;
}
/** localStorage, or a stand-in with the same three calls. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}
export interface WalkOpts {
  dusk?: boolean;
  countArea?: boolean;
}
export interface CustomCatInput {
  name?: string;
  personality?: string;
  look?: unknown;
}
/** A reward a redeem code carries. */
export interface RedeemReward {
  points?: number;
  cats?: string[];
  accessories?: string[];
  areas?: string[];
  events?: string[];
  confetti?: boolean;
}
export interface RedeemItem {
  kind: string;
  id: string;
  name: string;
  owned: boolean;
  refund: number;
}
export type RedeemResult =
  | { ok: false; reason: 'bad-hash' | 'used' }
  | { ok: true; items: RedeemItem[]; points: number; events?: string[]; confetti?: true };
export interface VisitResult {
  visits: number;
  milestone: null | {
    visit: number;
    index: number;
    style: VisitStyle;
    prize: { id: string; name: string; slot: string; isNew: boolean };
  };
}
export type GreetRung = 'met' | 'friend' | 'best';
export type FriendLevel = GreetRung | 'none';
export interface HolidayFindResult {
  count: number;
  done: boolean;
  earned: boolean;
  /** Winter Lights (snow-stars) only: the piece this find gave (or null), and the piece the next three are for (or null). */
  piece?: string | null;
  next?: string | null;
}
export interface FairWinResult {
  first: boolean;
  prize: string | null;
  worn: boolean;
}
export interface ColonyFeedResult {
  result: CanFeedResult | string;
  tamedNow: boolean;
  progress: TamingProgress | null;
}
/** A walk-time shown-set for markColonySeen. */
export interface ColonyShown {
  feedKeys?: string[];
  tamed?: string[];
  trades?: number[];
  day?: string | null;
}
/** A value read from a save file, a cloud payload or the wire: every field is re-checked before use. */
export type Untrusted = any;
/** feedColonyCat's argument: the cat fed, who fed it, and where. */
export interface FedCat {
  name?: string;
  by?: string;
  walk?: string;
  area?: string;
  x?: number;
  z?: number;
}
/** setColonyLink's argument: either field left out keeps the current one. */
export interface ColonyLink {
  id?: string | null;
  partner?: ColonyPartner | null;
}

/** What the progression method groups (src/prog*api.js) share with createProgression's closure: the live state and its helpers. */
export interface ProgCtx {
  storage: SaveStorage;
  save(): void;
  adopt(loaded: LoadedState): void;
  settleRoles(colony: Colony): boolean;
  state: State;
  pendingMoves: string[];
  keepMain: boolean;
  keyChanged: boolean;
  api: ReturnType<typeof import('../progression.js').createProgression>;
}
