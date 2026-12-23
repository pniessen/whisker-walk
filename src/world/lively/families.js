// LIVELY WORLDS: THE FAMILIES (docs/lively.md). One word in a plan (`family`) says what kind of small things a world is dressed with: a wild wood has
// logs, mossy stones and mushrooms, a farm has apple crates and pumpkins, a market has crates and jars. A family turns the kit's general pieces into its
// own (`swap`), builds its climbable stacks from its own pieces (`stacks`, the top part sized to fit the stack's perch), says what an open box is
// (`box`), tints a piece (`tint`), colours the soft shadow under its things (`shade`), and lists the pieces a cluster is made of (`palette`: one large,
// two middle, some small and a leaner, for scripts/livelyplace.mjs). A cluster or a stack may name its own family (a dig camp's crates in a wild wood).
// Data only: draw.js and plan.js read it.

/** @typedef {string | [string, number]} Swap */
/** @typedef {[string, number, number?][]} FamilyStack */
/** @typedef {{ large: string[], middle: string[], small: string[], leaner: string[] }} Palette */
/** @typedef {{ swap: Record<string, Swap>, stacks: Record<string, FamilyStack>, box: string, tint: Record<string, number>, shade: number, palette: Palette }} Family */

const MOSSY = 0x7a7348;

/** The families. A stack part's size 0 means "fit": as big as the stack's perch height needs. */
/** @type {Readonly<Record<string, Family>>} */
export const FAMILIES = Object.freeze({
  village: { swap: {}, stacks: { bales: [['parcelc', 1], ['parcelc', 0]] }, box: 'parcel', tint: {}, shade: 0x4a4034, palette: { large: ['crate', 'barrel'], middle: ['sack', 'basket', 'jar'], small: ['bucket', 'pot', 'rope'], leaner: ['broom', 'tool'] } },
  market: { swap: {}, stacks: { bales: [['parcelc', 1], ['parcelc', 0]] }, box: 'parcel', tint: {}, shade: 0x5a4a38, palette: { large: ['crate', 'jar'], middle: ['sack', 'basket', 'pot'], small: ['pot', 'bucket', 'lantern'], leaner: ['broom'] } },
  harbour: { swap: {}, stacks: {}, box: 'parcel', tint: {}, shade: 0x3e4448, palette: { large: ['barrel', 'crate'], middle: ['bollard', 'net', 'sack'], small: ['float', 'rope', 'bucket'], leaner: ['tool'] } },
  dig: { swap: { bale: 'crate', basket: 'bucket' }, stacks: { bales: [['parcelc', 1], ['parcelc', 0]] }, box: 'parcel', tint: {}, shade: 0x5a4a34, palette: { large: ['crate', 'barrel'], middle: ['sack', 'bucket'], small: ['stone', 'rope', 'lantern', 'jar'], leaner: ['tool', 'plank'] } },
  farm: { swap: { crate: 'applecrate', pot: 'pumpkin', jar: 'milkcan' }, stacks: { low: [['applecrate', 0]], high: [['applecrate', 1.1], ['applecrate', 1], ['applecrate', 0]] }, box: 'nestbox', tint: {}, shade: 0x5a4a2a, palette: { large: ['bale', 'applecrate', 'barrel'], middle: ['sack', 'basket', 'milkcan', 'pumpkin', 'wheel'], small: ['bucket', 'pumpkin', 'stone', 'rope'], leaner: ['tool', 'broom'] } },
  wild: { swap: { crate: 'stump', barrel: 'snag', sack: 'mossrock', basket: 'fern', bucket: 'stone', pot: 'mushrooms', jar: 'stick', bale: 'boulder', rope: 'branch', tool: 'stick', broom: 'stick', stool: 'stump', wheel: 'branch', lantern: 'mushrooms' }, stacks: { low: [['mossrock', 0]], high: [['boulder', 1.2], ['boulder', 0.9], ['mossrock', 0]], barrel: [['snag', 0]], bales: [['boulder', 1.2], ['mossrock', 0]] }, box: 'hollowlog', tint: {}, shade: 0x3c4a2a, palette: { large: ['boulder', 'logs'], middle: ['mossrock', 'stump', 'snag'], small: ['stone', 'mushrooms', 'cones', 'fern', 'branch'], leaner: ['stick'] } },
  grove: { swap: { bale: 'poles', sack: 'mossrock', rope: 'stone' }, stacks: { bales: [['poles', 1], ['poles', 1], ['poles', 0]] }, box: 'hollowlog', tint: { crate: MOSSY }, shade: 0x34442c, palette: { large: ['boulder', 'poles', 'crate'], middle: ['mossrock', 'jar', 'basket', 'stump'], small: ['stone', 'mushrooms', 'fern', 'pot', 'bucket'], leaner: ['broom', 'stick'] } },
  pueblo: { swap: { bale: 'jar', rope: 'agave' }, stacks: { bales: [['logs', 1], ['logs', 0]] }, box: 'parcel', tint: {}, shade: 0x6a5038, palette: { large: ['crate', 'jar'], middle: ['pot', 'jar', 'basket', 'sack'], small: ['pot', 'bucket', 'stone', 'agave'], leaner: ['broom', 'tool'] } },
  desert: { swap: { crate: 'boulder', sack: 'agave', basket: 'agave', bale: 'boulder', rope: 'stone' }, stacks: { bales: [['boulder', 1.2], ['mossrock', 0]] }, box: 'parcel', tint: { boulder: 0xb08a62, mossrock: 0xb08a62, stone: 0xb89a72 }, shade: 0x6a5038, palette: { large: ['boulder', 'jar'], middle: ['agave', 'pot', 'cactus'], small: ['stone', 'pot', 'pebbles'], leaner: ['tool'] } },
  wet: { swap: { crate: 'stump', sack: 'mossrock', basket: 'reeds', bucket: 'pebbles', rope: 'driftwood', bale: 'boulder', tool: 'stick', broom: 'reeds' }, stacks: { bales: [['boulder', 1.2], ['mossrock', 0]] }, box: 'hollowlog', tint: {}, shade: 0x3e4a3c, palette: { large: ['boulder', 'logs'], middle: ['mossrock', 'reeds', 'stump'], small: ['pebbles', 'driftwood', 'reeds'], leaner: ['stick'] } },
  snow: { swap: { crate: 'snowrock', sack: 'stone', basket: 'stone', bale: 'snowrock', rope: 'branch', pot: 'cones' }, stacks: { bales: [['snowrock', 1.2], ['mossrock', 0]], low: [['snowrock', 0]] }, box: 'hollowlog', tint: {}, shade: 0x6a7480, palette: { large: ['snowrock', 'logs'], middle: ['mossrock', 'stump'], small: ['stone', 'branch', 'cones'], leaner: ['stick'] } },
});

/** The family a world has when its plan names none, by the plan's id. */
export const DEFAULT_FAMILY = Object.freeze(/** @type {Record<string, string>} */ ({ hollow: 'farm', bonebrook: 'wild', bamboo: 'grove', cenote: 'pueblo', souk: 'market', fjord: 'harbour' }));

/** The family of a plan (or of one of its clusters or stacks, when that names its own). */
export function familyOf(/** @type {{ id: string, family?: string }} */ plan, /** @type {string | undefined} */ own = undefined) {
  const name = own ?? plan.family ?? DEFAULT_FAMILY[plan.id] ?? 'village';
  const fam = FAMILIES[name];
  if (!fam) throw new Error(`lively: no family called ${name}`);
  return fam;
}

/** A piece as the family has it: its kind, and its colour (a plan's colour is dropped when the kind changes, unless the family gives one). */
export function familyPiece(/** @type {Family} */ fam, /** @type {string} */ kind, /** @type {number | undefined} */ c = undefined) {
  const sw = kind === 'box' ? fam.box : fam.swap[kind];
  if (sw == null || sw === kind) return { kind, c: c ?? fam.tint[kind] };
  const [k, sc] = typeof sw === 'string' ? [sw, undefined] : sw;
  return { kind: k, c: sc ?? fam.tint[k] };
}
