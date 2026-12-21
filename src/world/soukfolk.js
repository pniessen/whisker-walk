// =============================================================================
// MARRAKECH SOUK (slice 2: life). THE THREE GROWN-UPS at their work: a spice seller, a wool dyer and a lamp maker, the game's own jointed people (src/people/) in its plain everyday clothes: existing garments only
// (jumper, coat, skirt, trousers), hat null on every one (no new garment, no veil, no fez, no robe; the spec's section 6 and 11). They have no names. They stand at their recesses, glad to see a cat: within NOTICE.folk
// they turn to her and wave, and they never chase, shoo or sell. Where each stands is marrakechsouklifeplan.js's. Part of the lazy stage; the people code is its own download, fetched when the life starts.
// The kit is given a stand-in camera and posed here by distance to the cat (near detail close up, far otherwise), so no camera is needed. Reduced motion: they stand still (time never moves). No random number, no clock.
// =============================================================================
import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import * as L from './marrakechsouklifeplan.js';
import { NOTICE, notice, turnToward } from './soukpose.js';

/** The three, by their trade: where each stands, which way they face at rest (into the lane), and their plain dress. The look's x only picks face, skin and hair from the spot's hash. */
export const FOLK = Object.freeze([
  { id: 'spice', at: L.SPICE_SELLER, yaw: Math.PI / 2, look: { kind: 'adult', sex: 'f', height: 1.62, girth: 1.02, hairStyle: 'bob', hairColor: 'dark', top: { kind: 'jumper', color: 0xc9772e }, bottom: { kind: 'skirt', color: 0x4a5f8a }, shoes: 0x4a3426, hat: null, glasses: false }, x: 3.1 },
  { id: 'wool', at: L.WOOL_DYER, yaw: -Math.PI / 2, look: { kind: 'older', sex: 'm', height: 1.7, girth: 1.06, hairStyle: 'short', hairColor: 'grey', top: { kind: 'coat', color: 0x3f6f86 }, bottom: { kind: 'trousers', color: 0x6a5a48 }, shoes: 0x3a3330, hat: null, glasses: false }, x: 7.4 },
  { id: 'lamp', at: L.LAMP_MAKER, yaw: -Math.PI / 2, look: { kind: 'adult', sex: 'm', height: 1.76, girth: 1.1, hairStyle: 'crop', hairColor: 'black', top: { kind: 'jumper', color: 0x8f4a3a }, bottom: { kind: 'trousers', color: 0x3e4a66 }, shoes: 0x3a3330, hat: null, glasses: false }, x: 11.9 },
]);
const NEAR_DETAIL = 14, SHOWN = 30, TURN = 3;

/** @typedef {typeof import('../people/index.js')} PeopleModule */
/** @param {{ scene: THREE.Object3D, reducedMotion?: boolean }} o */
export function createSoukFolk({ scene, reducedMotion = false }) {
  /** @type {{ id: string, at: { x: number, z: number }, rest: number, yaw: number, holder: THREE.Group, person: import('../types/people.js').Person, wave: number }[]} */ const folk = [];
  /** @type {ReturnType<PeopleModule['createPeopleKit']> | null} */ let kit = null;
  let dead = false, T = 0;
  const spec = { mode: 'stand', t: 0, walked: 0, reducedMotion };
  const ready = import('../people/index.js').then((m) => {
    if (dead) return;
    const k = kit = m.createPeopleKit({ camera: new THREE.PerspectiveCamera(), reducedMotion, lodNear: () => NEAR_DETAIL });
    withLocalUuids('souk-folk', () => {
      for (const f of FOLK) {
        const spot = k.buildSpot({ ...f.look, x: f.x, z: 0 });
        const person = spot.people[0];
        for (const p of spot.people.slice(1)) { k.people.splice(k.people.indexOf(p), 1); p.dispose(); } // (a pair's child: never)
        const holder = new THREE.Group();
        holder.name = `souk:folk:${f.id}`;
        holder.add(person.figure);
        holder.traverse((o) => Object.assign(o.userData, { noCast: true, noContactShadow: true, noMerge: true }));
        holder.position.set(f.at.x, 0, f.at.z);
        holder.rotation.y = f.yaw + Math.PI;
        scene.add(holder);
        folk.push({ id: f.id, at: f.at, rest: f.yaw, yaw: f.yaw, holder, person, wave: 0 });
      }
    });
  }).catch((e) => { console.warn('souk folk', e); });
  return {
    /** Settles once the figures exist (tests and the picture harness wait on it). */
    ready,
    get folk() { return folk; },
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (dead || !kit) return;
      if (!reducedMotion) T += Math.min(dt, 0.1);
      for (const f of folk) {
        const d = cat ? Math.hypot(cat.x - f.at.x, cat.z - f.at.z) : Infinity;
        f.person.inView = d < SHOWN;
        const want = f.person.detail === 'near' ? d > NEAR_DETAIL + 1 : d < NEAR_DETAIL - 1;
        if (want) f.person.setDetail(f.person.detail === 'near' ? 'far' : 'near');
        if (!f.person.inView) continue;
        const w = f.wave = notice(f.at.x, f.at.z, cat, NOTICE.folk);
        const face = cat && w > 0 ? Math.atan2(cat.x - f.at.x, cat.z - f.at.z) : f.rest;
        f.yaw = turnToward(f.yaw, face, Math.min(1, dt * TURN + (dt ? 0 : 1)));
        f.holder.rotation.y = f.yaw + Math.PI; // (yaw here faces atan2(dx, dz); the figure itself faces -z at 0)
        spec.mode = w > 0.6 && !reducedMotion ? 'wave' : 'stand';
        spec.t = T;
        kit.pose(f.person, spec);
        kit.applyPose(f.person, dt);
      }
    },
    dispose() {
      if (dead) return;
      dead = true;
      for (const f of folk) scene.remove(f.holder);
      folk.length = 0;
      kit?.dispose();
      kit = null;
    },
  };
}
