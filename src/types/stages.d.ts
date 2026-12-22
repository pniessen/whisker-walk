// Shapes of the per-area lazy-stage registries (`ST` in src/world/*stages.js). Type-only: no runtime effect.
// Each stage chunk fills its slot when it loads; a slot nobody has filled is undefined, so readers use `ST.slot?.`.
// Slots a walk reads without `?.` are required here: the area loader awaits their chunk before build() or the life runs, so the registry
// is cast to its type where it is made. The slots a milestone may leave empty (jungle c, treehouse lift, crystal deep) stay optional.
// A slot's contents are the stage chunk's own frozen object of builders, so a slot is loosely typed on purpose:
// the registry's job is to name the slots, which catches a misspelt `ST.stroy` at check time.

/** What a stage chunk puts in a slot or on the registry (builders, colliders, life factories). */
export type StageMember = any;

/** A slot: the object a stage chunk fills in. */
export interface StageSlot { [member: string]: StageMember }

export interface JungleStages { b?: StageSlot; c?: StageSlot; story?: StageSlot }
export interface ReefStages { lab: StageSlot; wreck: StageSlot; ride: StageSlot; story: StageSlot }
export interface FairStages { live: typeof import('../fairlive.js'); show: typeof import('../fairshow.js') }
export interface HouseStages { wing: StageSlot; story: StageSlot }
export interface GardenStages { undergrowth?: { makeGardenUndergrowth: typeof import('../world/gardenundergrowth.js').makeGardenUndergrowth } }
export interface LighthouseStages { story: StageSlot; ground: StageSlot; undergrowth?: StageSlot }
export interface CrystalStages { wingc?: StageSlot; play?: StageSlot; deep?: StageSlot; story: StageSlot; grotto?: StageSlot }
export interface MarketStages { live: typeof import('../marketlive.js'); life: StageSlot; shops?: typeof import('../world/marketshops.js') }
export interface SnowvilleStages { b?: StageSlot; c?: StageSlot; story: StageSlot; hill?: StageSlot }
export interface TreehouseStages { branches?: StageSlot; lift?: StageSlot; story?: StageSlot; festival?: StageSlot }
/** The Moon's stages put their builders straight on the registry (the stage's sentinel names one of them), so it is a slot itself. */
export interface MoonStages extends StageSlot { decorRows: Record<string, readonly StageMember[]>; station?: StageSlot }
