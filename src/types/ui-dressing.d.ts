// Shapes shared by the dressing room, the cat builder, the My cat sheet and the fresh-cat card (src/ui/). Types only.
import type { CatLook } from './save.js';

// ---- dressingroom.js / dressingroomview.js ----------------------------------
export interface DressCat { name: string; price: number; code?: unknown }
export interface DressAccessory {
  name: string;
  slot: string;
  price: number;
  code?: unknown;
  /** the area id a find-only outfit is hidden in */
  find?: string;
  emoji?: string;
  prize?: unknown;
  monthly?: string;
  holiday?: string;
  fair?: unknown;
  season?: string;
  cart?: number;
}
export interface DressArea { name: string; price: number; requires?: { area: string; walks: number }; edition?: string }
/** The slice of CATALOG the dressing room reads. */
export interface DressCatalog {
  cats: Record<string, DressCat>;
  accessories: Record<string, DressAccessory>;
  areas: Record<string, DressArea>;
}
/** Pictures as data URLs, each map keyed its own way. */
export interface Thumbs {
  cats?: Record<string, string>;
  accessories?: Record<string, string>;
  mine?: Record<string, string>;
  worn?: Record<string, string>;
  wearing?: Record<string, string>;
  outfits?: Record<string, string>;
  outfitPics?: Record<string, string>;
}
/** The view's cache once getThumbs has made the maps the snaps write into. */
export type SnapThumbs = Thumbs & Required<Pick<Thumbs, 'mine' | 'worn' | 'outfits'>>;
export interface TryOn { slot: string; id: string }
export type DressModel = ReturnType<typeof import('../ui/dressingroom.js').buildDressingModel>;
/** The UI state renderDressingRoomHtml reads. */
export interface DressViewUi {
  builderHtml?: string;
  heroName?: string;
  heroBlurb?: string;
  pose?: string | null;
  statsHtml?: string;
  wardrobe?: boolean;
  moreCats?: boolean;
  openSlot?: string | null;
  outfitAsk?: string | null;
  pickerHtml?: string;
}
/** A tapped control, or the stand-in handleKeydown hands to handleClick. */
export interface DrNode { closest?: (selector: string) => HTMLElement | null }
export interface SavedFocus { pose?: boolean; start?: number | null; end?: number | null }

// ---- catbuilder.js -----------------------------------------------------------
export interface CatDraft { name: string; personality: string; look: CatLook }
export interface Builder {
  mode: string;
  id: string | null;
  start: CatDraft;
  draft: CatDraft;
  confirmLeave: boolean;
  scarFull?: boolean;
}
export interface BuilderAction { type: string; field?: string; value?: unknown }
export interface BuilderRow {
  key: string;
  title: string;
  kind: string;
  /** the swatch, pill and personality rows have them; the range and name rows never read it */
  options: { id: string; label: string; hex?: string }[];
  value: string | number;
  values?: string[];
  multi?: boolean;
  dimmed?: boolean;
  note?: string;
}
export type BuilderModel = ReturnType<typeof import('../ui/catbuilder.js').buildBuilderModel>;
/** The model as rendered: the view adds the name ideas and the TV letter picker's label. */
export type BuilderViewModel = BuilderModel & { pickerLabel?: string; ideas?: string[] };

// ---- catlogin.js -------------------------------------------------------------
export interface HopView { phase: string; hop?: string; code?: string; error?: string }
export interface HopRun {
  cancel?(): unknown;
  allow?(): unknown;
  deny?(): unknown;
}
export interface Hop { kind: string; run: HopRun | null; view: HopView }
export interface PreviewSide { rank: string; points: number; lifetimePoints: number; bestWalk: number }
export interface LoadPreview { local: PreviewSide; cloud: PreviewSide }
/** The My cat sheet's state, kept by homebase. */
export interface CatLoginState {
  busy: boolean;
  error?: string | null;
  status?: string | null;
  /** a LoadPreview while one waits for a confirm */
  preview?: unknown;
  bringing?: { name: string } | null;
  bringOpen?: boolean;
  moreOpen?: boolean;
  typed?: string;
  notKept?: boolean;
  hop?: Hop | null;
  hopEntry?: boolean;
  hopTyped?: string;
}
export interface SyncAnswer { ok: boolean; error?: string; code?: string; message?: string; notKept?: boolean; preview?: unknown }
/** The slice of the cloud sync the My cat sheet and the fresh-cat card call. */
export interface CatSheetSync {
  available?: boolean;
  getCode(): string | null;
  catStatus?(): { name: string; state: string; line?: string } | null;
  saveToCloud(): Promise<SyncAnswer>;
  syncNow(): Promise<SyncAnswer>;
  previewLoad(code: string): Promise<SyncAnswer>;
  confirmLoad(preview: unknown): Promise<unknown>;
  changeCode(): Promise<SyncAnswer>;
  catchUp?(): Promise<unknown>;
  unlink(): unknown;
  hopHost?(): { cloud: object; code: string; secret: string } | null | undefined;
  hopCloud?(): object | null | undefined;
}
/** A querySelector whose finds default to an input, the widest of the sheet's controls. */
export interface SheetRoot {
  querySelector?<E extends Element = HTMLInputElement>(selector: string): E | null;
}
export interface ConfirmAsk {
  text: string;
  note?: string;
  yes: string;
  no?: string;
  danger?: boolean;
  returnFocus?: () => unknown;
  onYes: () => unknown;
}
/** The start-up helpers homebase hands to its lazy chunks. */
export interface SheetApi {
  escapeHtml(value: unknown): string;
  phrase(id: string, ...args: unknown[]): string;
  addPhrases(table: typeof import('../ui/freshcatwords.js').LINES | typeof import('../ui/catloginwords.js').LINES): void;
  root: SheetRoot;
  confirmCard: { ask(ask: ConfirmAsk): unknown };
  sync?: CatSheetSync | null;
  notice?(text: string): unknown;
}
export interface CatLoginApi extends SheetApi {
  sync: CatSheetSync;
  render(): void;
  afterConfirm(result: unknown): void;
  sheetOpen?: () => boolean;
  newPlayer?: { room(): boolean | null; start(): boolean };
}

// ---- freshcat.js -------------------------------------------------------------
export interface FreshProgression {
  reset(): unknown;
  replaceFromPayload(payload: unknown): unknown;
}
export interface PadSource {
  getGamepads?(): (Gamepad | null)[];
}
export interface HoldApi extends Pick<SheetApi, 'escapeHtml' | 'phrase'> {
  reduced?(): unknown;
  tvState?: { input: string; html: ((s: string) => string) | null };
}
export interface FreshApi extends SheetApi, HoldApi {
  progression: FreshProgression;
  album?: { clear?: () => void } | null;
  storage(): Storage | null | undefined;
  rooms?(): unknown;
  reload(): void;
  notice(text: string): unknown;
  doc?: Document;
  nav?: PadSource;
  now?: () => number;
}
export interface FreshCtx {
  a: FreshApi;
  code: string | null;
  state: string;
  busy: boolean;
  /** both set by enhance(), as soon as the card is up */
  paint: () => void;
  stop: () => void;
}
