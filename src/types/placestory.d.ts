// The new place stories (docs/story-host.md): the saved record, the register's row, and what a story module gets and gives.
import type * as THREE from 'three';
import type { State } from './save.js';

/** One place's saved record, in state.placeStories[place] (src/placestory/save.js). */
export interface PlaceStoryRecord {
  step: number;
  done: number;
  flags: number;
  keeps: number;
  best: number[];
  time: number[];
  slot: number[];
  /** cut scenes watched, 30 bits; absent when none */
  seen?: number;
}
export type PlaceStories = Record<string, PlaceStoryRecord>;

/** A change to a record. step, done, flags, keeps, best and time only ever move one way; slot is replaced. */
export interface PlaceStoryChange {
  step?: number;
  done?: boolean;
  flags?: number;
  keeps?: number;
  seen?: number;
  /** [index, score]: kept when higher */
  best?: [number, number];
  /** [index, milliseconds]: kept when faster */
  time?: [number, number];
  /** [index, value] */
  slot?: [number, number];
}

/** Text of a story: a string, or a function read when it is shown (a phrase() call). */
export type StoryText = string | (() => string);

/** A find-only thing to wear, owned once its keepsake bit is set. */
export interface StoryWear {
  id: string;
  name: string;
  slot: string;
  /** 0..29 */
  bit: number;
}
/** A bonus story's book on the journal's shelf (journalpage.js): where it is, how many days, its keepsake, its colour. */
export interface StoryBook {
  where: string;
  days: number;
  keep: string;
  /** the keepsake's emoji */
  keepEmoji: string;
  /** the book's colour, '#rrggbb' */
  colour: string;
}
/** One built story, in src/placestory/list.js (start-up). */
export interface StoryRow {
  /** the story's module, for the build's lazy-chunk check: 'src/placestory/<place>/index.js' */
  module: string;
  load: () => Promise<{ story: PlaceStory }>;
  /** the place's cut scenes (cutscenes design): ?scenes=1 only, its own lazy file (src/placestory/<place>/scenes.js) */
  scenes?: () => Promise<{ SCENES: Scene[] }>;
  /** the saved record this row reads and writes, when it is not the place's own (the Long Dry's five rows share 'longdry') */
  record?: string;
  /** ids of place jobs that stay quiet until this story is done (they borrow its character or prop) */
  quiet?: readonly string[];
  wear?: readonly StoryWear[];
  journal?: { emoji: string; title: StoryText; line: (rec: PlaceStoryRecord, group: string) => string | null; book?: StoryBook };
}
/** The start-of-walk card of a story (src/placestory/cards.js, lazy). */
export interface StoryCardDef {
  title: StoryText;
  preview: StoryText;
  /** the card once she has started, from the record; never about what is still to come */
  soFar?: (rec: PlaceStoryRecord) => StoryText[];
  /** the card once it is done; without it the place's usual card is back */
  done?: StoryText[];
  /** the whole card, when it depends on more than this record: null is no card (the Long Dry) */
  lines?: (rec: PlaceStoryRecord | undefined, state: { clanPick?: { mine?: string | null } } | null | undefined) => StoryText[] | null;
}

export interface StoryItem {
  id: string;
  kind: string;
  label: string;
  mesh?: THREE.Object3D;
  x: number;
  z: number;
  /** how near she must come to be offered it, if further than a carried thing's own reach (metres) */
  reach?: number;
}

/** What a story's start(host) is handed (src/placestory/host.js). */
export interface StoryHost {
  readonly place: string;
  /** true on a walk picked up again */
  readonly resumed: boolean;
  /** the cue marks are here (placestory/cuestory.js loaded and built): a story hides its old glints only then, never by the switch alone */
  readonly marks: boolean;
  /** the walk's session, for what the host has no helper for */
  readonly session: StorySession;
  readonly scene: THREE.Scene;
  readonly areaData: StoryAreaData;
  readonly ground: { y(x: number, z: number): number };
  readonly cat: THREE.Object3D;
  readonly progression: { state: State };
  readonly reducedMotion: boolean;
  /** the walk's player, hud, audio, camera, critters, discovery log and people factory, as walk.js made them */
  readonly walk: Record<string, unknown>;
  /** a seeded 0..1 stream of this story's own (never the walk's) */
  rng(): number;
  record(): PlaceStoryRecord;
  step(): number;
  isDone(): boolean;
  advance(step: number): boolean;
  finish(label: string): boolean;
  /** one part of a story told in parts: sets `bit` (with `change`) and pays once ever, without finishing the story */
  part(bit: number, label: string, change?: PlaceStoryChange): boolean;
  /** A deed that raises the rank of the cat she walks: 1 apprentice, 2 warrior (src/catranks.js). Never lowers. */
  rank(rank: 1 | 2): boolean;
  setFlags(bits: number): boolean;
  hasFlags(bits: number): boolean;
  keep(bit: number): boolean;
  best(index: number, score: number): boolean;
  time(index: number, ms: number): boolean;
  slot(index: number): number;
  setSlot(index: number, value: number): boolean;
  say(text: string): void;
  jobBusy(): boolean;
  add<T extends THREE.Object3D>(object: T): T;
  addPerch(perch: object): void;
  addCollider(collider: object): void;
  addItem(item: StoryItem): boolean;
  holding(): string | null;
  hold(id: string): boolean;
  removeItem(id: string): void;
}

/** What start(host) gives back. Every hook is optional. */
export interface StoryLive {
  update?(dt: number, t: number, catPos: THREE.Vector3): void;
  /** the interact line while she is by one of the story's things, else null */
  prompt?(catPos: THREE.Vector3): string | null;
  interact?(): void;
  meow?(catPos: THREE.Vector3): void;
  /** true when the story used the jump button */
  jump?(): boolean;
  /** true where the story will take the paw and nothing is to be climbed: the jump tip and the paw badge stay away */
  noClimb?(): boolean;
  /** true while a cat who crept onto the yard dog's lawn may stop there unnoticed */
  softPaws?(): boolean;
  /** the paw button's badge by one of the story's things ('up' | 'down'), else null */
  paw?(): 'up' | 'down' | null;
  /** each frame instead of update while a second cat is on this screen (what must not be seen or stay open then) */
  paused?(): void;
  /** ?cues=1: what the open step wants of her, for the shared marks (placestory/cuestory.js), or null */
  cue?(): import('../placestory/cuestory.js').Cue | null;
  /** each frame after the walk's own camera is placed: a cut sequence writes the camera here (the Long Dry's apprentice ceremony) */
  afterCamera?(dt: number): void;
  /** the walk has settled its view at its start (before any update): redraw what follows the area's own drawing */
  settled?(): void;
  dispose?(): void;
  /** true when only the story's own prompt offers its things (the walk's own "pick up" of them is put away) */
  ownItems?: boolean;
  /** where the open step points (what the glints show): near one, other offers keep quiet (game/stepnear.js) */
  targets?(): { x: number; z: number }[];
  /** true while a part of a story is being played: pick-ups and new-skill cards wait for it */
  busy?(): boolean;
}
export interface PlaceStory {
  start(host: StoryHost): StoryLive | null;
}

export interface StoryAreaData {
  perches?: object[];
  colliders?: object[];
}
export interface StorySession {
  cat: THREE.Object3D;
  /** the walk's guided lesson, if any: an unfinished one keeps stories off */
  lesson?: unknown;
  job?: { active?: boolean; claim?: (id: string) => boolean; release?: (id: string) => void } | null;
  /** seconds of her nose-down sniff left (game/avatar.js plays it) */
  sniffTime?: number;
  /** the thing she is up on, if any */
  perched?: object | null;
  fx?: { burst(at: { x: number; y: number; z: number }, color: number, count?: number): void };
  /** the Market Square's stallholders (src/marketlive.js); a stand-in elsewhere */
  market?: { keepers?: Record<string, { arm?: { rotation: { z: number } } } | undefined> } | null;
  carry?: {
    mouth: { held: { id: string } | null; grip: number };
    items: {
      addHidden(c: object): { story?: boolean; reach?: number } | null;
      placeAt(id: string, x: number, z: number): void;
      showAt(id: string, x: number, z: number): void;
      hold(id: string, holder: object): void;
      take(id: string): void;
      list: { id: string; onGround: boolean; label?: string; kind: string; job?: boolean; story?: boolean }[];
    };
  } | null;
  story?: unknown;
  glimpseHold?: boolean;
}

/** A cut scene: camera moves, actor actions, and captions played as a timeline. */
export interface Scene {
  id: string;
  place: string;
  story: string;
  when: 'open' | 'end';
  bit: number;
  skipTo: string;
  shots: SceneShot[];
  cast: Record<string, Record<string, unknown>>;
  end: Record<string, unknown>;
}

/** One shot of a cut scene: its camera stop, an action or two, and an optional caption. */
export interface SceneShot {
  at: number;
  dur: number;
  cam: { x: number; y: number; z: number; lookX: number; lookY: number; lookZ: number };
  action?: unknown;
  caption?: () => string;
}

/** What the scene player reads off the world and the host. */
export interface ScenePlayerWorld { camera: import('three').PerspectiveCamera }
export interface ScenePlayerHost { session?: Record<string, unknown>; reducedMotion?: boolean }
