// The clan gathered round one spot of its camp, for the Long Dry's two ceremonies (ceremony.js, apprentice.js): the leader on the
// camp's rock and the clan seated where she is to stand, each facing it. Built from the clan's cast (src/clancast.js, derived, never
// stored). The seats are offsets from the spot: more than are needed, the first clear ones taken. Lazy, with the chapters.
import * as THREE from 'three';
import { buildCat } from '../../cat/model.js';
import { castFor, RANK_SCALE } from '../../clancast.js';
import { campLayout } from '../../world/camplayout.js';
import { isWalkableAt } from '../../player.js';
import { RANK_KEYS } from '../../wordset.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ id: string, name: string, breed: string, rank: string, style: object }} Member */
/** @typedef {{ member: Member, group: THREE.Group, phase: number }} Seated */

const SEATS = Object.freeze([[-1.5, -0.8], [1.5, -0.8], [-1.2, -1.8], [1.2, -1.8], [-1.9, 0.1], [1.9, 0.1], [-1.9, -1.7], [1.9, -1.7], [-0.8, -2.8], [0.8, -2.8], [-2.6, -0.8], [2.6, -0.8], [-1.8, -2.7], [1.8, -2.7]]);
const SAT = 8;
// where she stands, south of each camp's rock
export const STAND = Object.freeze({
  woods: Object.freeze({ x: 2.5, z: -43.1 }),
  river: Object.freeze({ x: 6.2, z: 2.4 }),
  moor: Object.freeze({ x: -2.7, z: -42.2 }),
  pines: Object.freeze({ x: -39.6, z: 41.5 }),
  gorge: Object.freeze({ x: 8.5, z: 43.4 }),
});

/** @param {StoryHost} host @param {string} area @param {{ x: number, z: number }} stand @param {string} [ringName] the group's name; the leader is `<prefix>:onrock`, a seat `<prefix>:seatN` */
export function seatClan(host, area, stand, ringName = 'longdry:ceremony') {
  const L = campLayout(area);
  if (!L) return null;
  const prefix = ringName.slice(0, ringName.indexOf(':'));
  const ring = new THREE.Group();
  ring.name = ringName;
  host.add(ring);
  /** @type {Seated[]} */
  const cats = [];
  const sit = (/** @type {Member} */ member, /** @type {string} */ name, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    const group = buildCat(member.breed, undefined, { simple: true, style: member.style, scars: [] });
    group.name = name;
    group.scale.multiplyScalar(/** @type {Record<string, number>} */ (RANK_SCALE)[member.rank] ?? 1);
    group.position.set(x, y, z);
    group.rotation.y = Math.atan2(stand.x - x, stand.z - z) + Math.PI; // (the nose is at -z)
    group.traverse((o) => { o.userData.noCast = true; o.castShadow = false; });
    ring.add(group);
    cats.push({ member, group, phase: cats.length * 0.7 });
  };
  const clan = /** @type {Member[]} */ (castFor(area));
  const leader = clan.find((m) => m.rank === RANK_KEYS.leader) ?? clan[0];
  sit(leader, `${prefix}:onrock`, L.rock.x, host.ground.y(L.rock.x, L.rock.z) + L.rock.h, L.rock.z);
  const level = host.ground.y(stand.x, stand.z);
  const free = SEATS.map(([dx, dz]) => ({ x: stand.x + dx, z: stand.z + dz }))
    .filter((p) => isWalkableAt(/** @type {never} */ (host.areaData), p.x, p.z) && Math.abs(host.ground.y(p.x, p.z) - level) < 0.3);
  clan.filter((m) => m !== leader).slice(0, Math.min(SAT, free.length))
    .forEach((m, i) => sit(m, `${prefix}:seat${i + 1}`, free[i].x, host.ground.y(free[i].x, free[i].z), free[i].z));
  return { ring, cats, layout: L, leader };
}
