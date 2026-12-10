// Shapes for the HUD, the den shop, the cat stage, the fight UI, the guide bubble, the role card and the place card (src/ui/).
import type * as THREE from 'three';
import type { buildCat } from '../cat/model.js';

// ---- hud.js ----------------------------------------------------------------
export interface Discovery { type: string; label: string; points?: number; repeat?: boolean }
export interface ToastOpts {
  merge?: string | null;
  mergeText?: (count: number, points: number) => string;
  story?: boolean;
  onShown?: () => void;
}
/** A toast line waiting its turn. */
export interface ToastItem {
  key: string | null;
  count: number;
  points: number;
  build: (count: number, points: number) => string;
  story: boolean;
  onShown?: () => void;
}
/** A toast on screen, with its timers. */
export interface LiveToast extends ToastItem {
  el: HTMLElement;
  shownAt: number;
  ripe: boolean;
  held: boolean;
  life: number | null;
  ripeTimer: number | null;
  gone: number | null;
}
/** A row of Today's errands. */
export interface HudGoal {
  text: string;
  target: number;
  progress: number;
  done?: boolean;
  how?: string;
  howSlots?: Record<string, unknown>;
}

// ---- den shop --------------------------------------------------------------
export interface DenStage { kind: string; id: string; from?: string | null }
export interface DenShopUi {
  note?: string;
  stage?: DenStage | null;
  tab?: string;
  grid?: boolean;
  home?: boolean;
  padKeysHtml?: string;
  wishesHtml?: string;
  cartHtml?: string;
  /** the spots of the den's other room */
  otherSpots?: import('./save.js').DenSpot[];
}
export interface PlanCell { col: number; row: number }
/** An event target the den sheet asks for its data- buttons. */
export interface DenTarget { closest(selectors: string): { dataset: Record<string, string> } | null }

// ---- catstage.js -----------------------------------------------------------
export interface StageBounds { minY: number; maxY: number; radius: number }
export type StageAccessories = Parameters<typeof buildCat>[1];
export interface CatStageDeps {
  buildCat: typeof buildCat;
  thumbs?: { cats?: Record<string, string> } | null;
  poseCat?: (cat: THREE.Object3D | null) => void;
  createRenderer?: () => THREE.WebGLRenderer;
  raf?: (cb: FrameRequestCallback) => number;
  caf?: (id: number) => void;
  ResizeObserverCtor?: typeof ResizeObserver;
  createElement?: (tag: string) => HTMLElement;
  win?: Window;
}
export interface CatStage {
  failed: boolean;
  readonly pose: string;
  mount(target: HTMLElement): void;
  show(nextBreed: string, accessories?: StageAccessories, look?: object | null, scars?: unknown[]): void;
  setPose(next: string, opts?: { redraw?: boolean }): boolean;
  spinBy(rad: number): boolean;
  setVisible(v: unknown): void;
  dispose(): void;
}

// ---- fightui.js ------------------------------------------------------------
export interface FightAsk { name: string; clan: string; ask?: string; off?: string }
export interface FightSpecial { id: string; name: string; used: boolean }
export interface FightSheetModel {
  phase: string;
  clue?: { icon: string; text: string } | null;
  wins: number;
  losses: number;
  line?: string | null;
  specials?: unknown;
}

// ---- guidebubble.js --------------------------------------------------------
export interface Box { left: number; right: number; top: number; bottom: number }
export type RingNeighbour = Box & { solid?: Box };
export interface RingRect { left: number; top: number; width: number; height: number }
export interface RingBox extends RingRect { radius: number; arrow: string }
export interface GuideView {
  text: string;
  pic?: string;
  keys?: string[] | null;
  more?: string | null;
  chip?: string | null;
  ring?: string | null;
  grow?: boolean | null;
  thumb?: string | null;
}

// ---- rolecard.js -----------------------------------------------------------
export type RoleLock =
  | { kind: 'walks'; toGo: number }
  | { kind: 'rank'; name: string }
  | { kind: 'home' | 'pair' | 'before' | 'story' };
export type RoleQuest = true | { done: number; ceremony: boolean };
export interface RolePick { id: string; word: string; chosen: boolean; lock: RoleLock | null; held: boolean; quest?: RoleQuest }
export interface RoleNames { list: { stem: number; text: string; chosen: boolean }[]; more: boolean; keepChosen: boolean }
export interface RoleNext { word: string; deed?: string; toGo?: number }
export interface RoleCardModel {
  catId: string;
  name: string;
  shown: string;
  role: string | null;
  word: string;
  earnedWord: string;
  next: RoleNext | null;
  picks: RolePick[];
  hasPick: boolean;
  names: RoleNames | null;
}

// ---- placecard.js ----------------------------------------------------------
export interface PlaceRegion {
  areaId: string | null;
  name: string;
  status: string;
  locked?: boolean;
  owned?: boolean;
  selected?: boolean;
  canOpen?: boolean;
  price: number;
  line: string;
}
export interface PlaceTeaser { title: string; line: string | null; finished: boolean }
export interface PlaceCard {
  id: string;
  name: string;
  line: string;
  locked: boolean;
  action: 'go' | 'open' | null;
  label: string | null;
  townNote?: string;
  story?: PlaceTeaser;
  storyLine?: Parameters<typeof import('../ui/storyline.js').storyLineHtml>[0] | null;
}
