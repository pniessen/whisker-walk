// Her own custom cat's name tag on her own walk (cat builder). A ready-made
// cat gets nothing. Kept out of walk.js so it can be tested headless.
import { activeCat, ownRole } from '../customcats.js';
import { rankWord, RANK_KEYS } from '../wordset.js';
import { phrase } from '../clanphrases.js';
import { clanName, clanTitleOfWord } from '../clanhomes.js';
import { makeNameTag } from '../nametag.js';

// Smaller than a co-walker's tag: hers is on screen the whole walk, right
// above the cat the camera follows (a co-walker's comes and goes).
export const OWN_TAG_SCALE = 0.75;
// Drawn after everything else, with no depth test, so a tall hat (the top
// hat) can never cut through the letters.
export const OWN_TAG_RENDER_ORDER = 999;

// The second line of her tag: her role's word, and her group after it once she has one
// ("<role> of <group>", the line a camp cat's tag has). Her group is her own colony's title
// when she leads (a leader leads only her OWN colony), else her home group; none yet = the role word alone.
/** @param {import('../types/gameplay.js').SaveState} state @param {string | null} role */
export function ownTagSub(state, role) {
  const mine = state?.clanPick?.mine;
  // no home group picked yet: the role word alone (the colony's minted title is not a group she chose)
  const home = mine ? clanName(mine) : '';
  const group = home && role === RANK_KEYS.leader ? (clanTitleOfWord(state?.clan?.word) ?? home) : home;
  return group ? phrase('tag.rankOfGroup', rankWord(role), group) : rankWord(role);
}

// Marks `cat` as her custom cat (userData.custom / customName) and gives it
// its tag. Returns the tag (null for a ready-made cat, or with no document).
/** @param {import('three').Object3D} cat @param {import('../types/gameplay.js').SaveState} state */
export function attachOwnTag(cat, state) {
  const active = activeCat(state);
  if (!cat || !active.custom) return null;
  cat.userData.custom = active.custom;
  const me = /** @type {NonNullable<ReturnType<typeof ownRole>>} */ (ownRole(state));
  cat.userData.customName = me.name;
  cat.userData.role = me.role; // an id (RANK_KEYS), never a word
  // her role's title line under the name, by rank id (the leader's tag goes on top, as a camp leader's does)
  const tag = makeNameTag(cat.userData.customName, { fit: true, sub: ownTagSub(state, me.role), top: me.role === RANK_KEYS.leader });
  if (!tag) return null;
  // a kit or apprentice is drawn smaller (catrole.js); the tag keeps its own size
  if (me.scale !== 1) {
    cat.scale.multiplyScalar(me.scale);
    cat.userData.roleScale = me.scale;
    tag.scale.divideScalar(me.scale);
  }
  tag.scale.multiplyScalar(OWN_TAG_SCALE);
  tag.material.depthTest = false;
  tag.material.depthWrite = false;
  tag.renderOrder = OWN_TAG_RENDER_ORDER;
  tag.visible = true;
  cat.add(tag);
  cat.userData.ownTag = tag; // kept upright through a fight's pitch and roll (game/avatar.js)
  return tag;
}

// Her rank changed on this walk (a Long Dry ceremony): the same tag with the new name and role line, in the old one's place and size.
// (The cat keeps the size it was built at until her next walk.)
/** @param {import('three').Object3D | null | undefined} cat @param {import('../types/gameplay.js').SaveState} state */
export function refreshOwnTag(cat, state) {
  const old = cat?.userData?.ownTag;
  const me = old ? ownRole(state) : null;
  if (!old || !me) return null;
  const tag = makeNameTag(me.name, { fit: true, sub: ownTagSub(state, me.role), top: me.role === RANK_KEYS.leader });
  if (!tag) return null;
  cat.userData.customName = me.name;
  cat.userData.role = me.role;
  tag.position.copy(old.position);
  tag.scale.copy(old.scale);
  tag.material.depthTest = false;
  tag.material.depthWrite = false;
  tag.renderOrder = OWN_TAG_RENDER_ORDER;
  tag.visible = old.visible;
  old.parent?.remove(old);
  old.material?.map?.dispose();
  old.material?.dispose();
  cat.add(tag);
  cat.userData.ownTag = tag;
  return tag;
}
