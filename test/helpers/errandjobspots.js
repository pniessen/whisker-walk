// Where the hand-built jobs and the errands of the day begin (their givers, things to pick up and creatures to follow), for test/errandspots.test.js:
// walking up to an errand must not walk into one of them. Read from each job's own data, so a job that moves is seen. -> [{ name, x, z, reach }]
const PICK = 1.8; // a thing picked up, or a giver spoken to, with a press
const WAKE = 4.5; // a creature that sets off by itself when she comes near

export async function jobPoints(place, area) {
  const out = [];
  const add = (name, p, reach = p?.reach ?? PICK) => { if (p) out.push({ name, x: p.x, z: p.z, reach }); };
  const all = (name, list) => (list ?? []).forEach((p, i) => add(`${name} ${i}`, p));
  if (place === 'farm') for (const k of ['coopDoor', 'pastureGate', 'trough', 'farmhouseDoor', 'grainStoreDoor', 'scarecrow']) add(k, area.anchors[k]);
  if (place === 'market') {
    const { ERRAND, musicianSpot } = await import('../../src/world/marketerrands.js');
    for (const k of ['GLOVE_OWNER', 'STRAY_SPOT', 'FISH_HEAD_SPOT']) add(k, ERRAND[k]);
    all('mouse', ERRAND.MOUSE_SPOTS);
    all('table', ERRAND.TABLES);
    add('the fiddler', musicianSpot);
  }
  if (place === 'lighthouse') all('kitten', (await import('../../src/world/lighthouseplan.js')).KITTEN_SPOTS);
  if (place === 'greenhouse') {
    const { POTTING } = await import('../../src/world/greenhouseplan.js');
    add('the seed tray', POTTING.tray);
    add('the watering can', POTTING.canHome);
  }
  if (place === 'reef') {
    const E = await import('../../src/world/reeferrand.js');
    all('glove', E.GLOVE_SPOTS);
    add('hat', E.HAT);
    add('snail', E.SNAIL);
    add('school', E.SCHOOL.start, WAKE);
  }
  if (place === 'crystal') {
    const E = await import('../../src/world/crystalerrand.js');
    all('spot', E.SPOTS);
    add('stone', E.STONE);
    add('bug', E.BUG);
    add('spark', E.SPARK.start, WAKE);
    all('deep spot', (await import('../../src/world/crystaldeeperrand.js')).SPOTS);
  }
  if (place === 'moon') {
    const E = await import('../../src/world/moonjob.js');
    all('glove', E.GLOVE_SPOTS);
    add('tray', E.SAMPLE_TRAY);
  }
  if (place === 'treehouse') all('spot', (await import('../../src/world/treehousejob.js')).ALL_SPOTS);
  if (place === 'jungle') all('spot', (await import('../../src/world/junglejob.js')).ALL_SPOTS);
  if (place === 'snowville') {
    const E = await import('../../src/world/snowvillejob.js');
    all('spot', E.ALL_SPOTS);
    add('glint', E.GLINT.start, WAKE);
  }
  return out;
}
