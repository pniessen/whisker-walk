// TRIAL ONLY: P1 (no way round), P5 (corners), P6 (triangles), P7 (room) for the Meadow Run courses.
import * as THREE from 'three';
import { stubCanvasDocument } from '../../test/helpers/canvas.js';
import * as C from '../../src/dev/parkruncourse.js';
import { waterClearance } from '../../src/world/water.js';

stubCanvasDocument();
process.env.PARKRUN = 'lib';
const { run } = await import('./park-run.mjs');
const { build } = await import('../../src/world/park.js');
const { addGatewayDressing } = await import('../../src/world/gateway.js');
const { addBorderDressing } = await import('../../src/world/borderpost.js');
const { createRace } = await import('../../src/race.js');
const { buildCourse, raceSpawn } = await import('../../src/dev/parkrun.js');
const { propsFor } = await import('../../src/propsets.js');
const { endsFor } = await import('../../src/gateways.js');
const { createPlayer, BASE_ZOOM_TUNING, LONG_ZOOM_CHARGE_TIME, LONG_ZOOM_HOLD_TIME } = await import('../../src/player.js');

const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return Math.round(n); };
const segDist = (p, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z;
  const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p.x - a.x - dx * u, p.z - a.z - dz * u);
};

const base = new THREE.Scene();
const area = build(base, { gateEnds: endsFor('park') });
const built = tris(base);
addGatewayDressing(base, 'park');
const dressed = tris(base);
let border = dressed;
try { addBorderDressing(base, 'park'); border = tris(base); } catch { /* no border post here */ }
console.log(`park triangles: built ${built}, with gateways ${dressed}, with border dressing ${border} (limit 40000)`);

for (const course of [C.COURSE_1, C.COURSE_2]) {
  console.log(`\n== ${course.name}`);
  // P6: the most things at once (all trays), hoops and pad, and the 5-box stand-in dog
  const s = new THREE.Scene();
  s.add(buildCourse(course, 'SSS'));
  createRace(s, C.hoops(course, 'SSS'), raceSpawn(course));
  const dogTris = 7 * 12;
  console.log(`course triangles ${tris(s) + dogTris} (stand-in dog ${dogTris}); park total ${border + tris(s) + dogTris}`);

  // P1: every spot that counts a splash hoop is in the water
  let dry = 0, spots = 0;
  for (const m of course.mid) {
    const waters = C.trays(course, 'SSS');
    for (let x = -1.2; x <= 1.2; x += 0.02) for (let z = -1.2; z <= 1.2; z += 0.02) {
      if (Math.hypot(x, z) >= C.HOOP_COUNT_R) continue;
      spots++;
      if (!(waterClearance(waters, m.s.x + x, m.s.z + z) < 0)) dry++;
    }
  }
  const perchNear = Math.min(...area.perches.flatMap((p) => course.mid.map((m) => Math.hypot(p.x - m.s.x, p.z - m.s.z))));
  console.log(`P1: ${dry} dry spots of ${spots} that count a splash hoop; nearest Park perch to a splash hoop ${perchNear.toFixed(1)} m; box centres ${(C.TRAY_HALF + C.BOX_R).toFixed(2)} m out`);
  // P1 by the real mover: pounce at the hoop from 8 directions, dashing, both skills
  let bad = 0, counted = 0;
  for (const tune of [BASE_ZOOM_TUNING, { chargeTime: LONG_ZOOM_CHARGE_TIME, holdTime: LONG_ZOOM_HOLD_TIME }]) {
    for (let k = 0; k < 8; k++) for (const lead of [1.2, 1.6, 2, 2.4, 3, 3.6]) {
      const player = createPlayer(new THREE.PerspectiveCamera(), null, { headless: true });
      const cat = new THREE.Object3D();
      player.setAvatar(cat, 5.1); player.enable(); player.setZoomTuning(tune);
      const a = (k * Math.PI) / 4, hoop = course.mid[0].s, dir = { x: Math.cos(a), z: Math.sin(a) };
      cat.position.set(hoop.x - dir.x * 30, 0, hoop.z - dir.z * 30);
      player.setTouchMove({ ...dir, mag: 1 });
      const waters = C.trays(course, 'SSS'), colliders = C.boxes(course, 'SSS');
      let pounced = false;
      for (let i = 0; i < 900; i++) {
        const d = Math.hypot(cat.position.x - hoop.x, cat.position.z - hoop.z);
        if (!pounced && d < C.HOOP_COUNT_R + lead) { player.pounce(); pounced = true; }
        player.update(1 / 60, colliders, null, waters);
        if (Math.hypot(cat.position.x - hoop.x, cat.position.z - hoop.z) < C.HOOP_COUNT_R) {
          // counted on this frame: the water takes the dash by the next
          player.update(1 / 60, colliders, null, waters);
          counted++;
          if (player.zooming || !player.inWater) bad++;
          break;
        }
      }
    }
  }
  console.log(`P1 pounces: ${counted} counted the hoop, ${bad} of them still dry or still dashing`);

  // P5: dry-run corners on the straight line, and where a dash was lost
  for (const skill of ['ordinary', 'long']) {
    console.log(`P5 DDD ${skill}: dash lost approaching hoop`, JSON.stringify(run(course, 'DDD', { skill, wet: false }).lost.map((l) => l.at)));
  }

  // P7: room
  const all = ['SSS', 'DDD'].map((l) => [course.pad, ...C.hoops(course, l)]);
  const pts = all.flat();
  const inBounds = pts.every((p) => p.x >= area.bounds.minX && p.x <= area.bounds.maxX && p.z >= area.bounds.minZ && p.z <= area.bounds.maxZ);
  let near = Infinity, what = null;
  for (const c of area.colliders) for (const line of all) for (let i = 1; i < line.length; i++) {
    const d = segDist(c, line[i - 1], line[i]) - c.r;
    if (d < near) { near = d; what = c; }
  }
  // the dog yard and its kennel are added at walk time (propsets.js), not by the area's build
  const { dogYard } = propsFor('park');
  for (const line of all) {
    let k = Infinity, y = Infinity;
    for (let i = 1; i < line.length; i++) {
      k = Math.min(k, segDist(dogYard.kennel, line[i - 1], line[i]));
      y = Math.min(y, segDist(dogYard, line[i - 1], line[i]) - dogYard.r);
    }
    console.log(`P7: kennel centre ${k.toFixed(2)} m from the running line; line ${y < 0 ? `runs ${(-y).toFixed(1)} m inside` : `stays ${y.toFixed(1)} m outside`} the dog's lawn`);
  }
  console.log(`P7: inside bounds ${inBounds}; nearest Park collider to the running lines ${near.toFixed(2)} m (at ${what.x}, ${what.z})`);
}
