// The clan's own cat steps aside while her cat wears the role (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.4, the owner's
// answer 2): the camp's deputy (slot 9) is a warrior for the walk, in what the clan says to her and on her name tag, and is the deputy again
// when the walk ends (or she switches role: the controller is built afresh from the save each walk). Only the walk's own list is touched,
// never the save and never the cast. The way back is what this returns. Lazy, with the role quests' chunk.
import { clanCast, tagOptsFor } from '../clancast.js';
import { makeNameTag } from '../nametag.js';
import { RANK_KEYS } from '../wordset.js';

/** @typedef {{ id: string, rank: string, slot?: number, clan?: string, name: string, group: import('three').Object3D, tag: import('three').Object3D | null, home?: import('three').Vector3 }} Cat */

/** @param {unknown} session @param {string} place @param {string} rank the rank the camp's cat holds while she wears it @param {{ as?: string, to?: { x: number, y: number, z: number } }} [o] `as`: the rank it holds meanwhile (a warrior); `to`: where it sits meanwhile (the old leader joins the elders), its seat there too @returns {() => void} */
export function stepAside(session, place, rank, { as = RANK_KEYS.warrior, to } = {}) {
  const list = /** @type {Cat[]} */ (/** @type {{ clanCats?: { list?: unknown[] } }} */ (session).clanCats?.list ?? []);
  const cat = list.find((c) => c.rank === rank && c.clan === place);
  if (!cat) return () => {};
  const member = clanCast(place).find((/** @type {import('../types/clancast.js').CastMember} */ m) => m.id === cat.id);
  const old = cat.tag;
  const retag = (/** @type {string} */ to) => {
    if (!old || !member) return null;
    const tag = makeNameTag(member.name, tagOptsFor({ ...member, rank: to }));
    if (!tag) return null;
    tag.scale.copy(old.scale);
    tag.position.copy(old.position);
    return tag;
  };
  const fresh = retag(as);
  cat.rank = as;
  const was = to ? cat.group.position.clone() : null;
  const seatWas = to && cat.home ? cat.home.clone() : null;
  if (to) { cat.group.position.set(to.x, to.y, to.z); cat.home?.set(to.x, to.y, to.z); }
  if (fresh && old) { old.removeFromParent(); cat.group.add(fresh); cat.tag = fresh; }
  return () => {
    cat.rank = rank;
    if (was) cat.group.position.copy(was);
    if (seatWas) cat.home?.copy(seatWas);
    if (fresh && old && cat.tag === fresh) { fresh.removeFromParent(); cat.group.add(old); cat.tag = old; }
  };
}
