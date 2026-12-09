// Focused cue-mark pictures (?cues=1): a = arrival with the Call rings, d = the camera beat, b = a Twinkle close by, c = the Pillar (after a meow, then after 22 s).
export async function* arrival(h, secs = 9) {
  yield await h.arrive();
  for (let i = 1; i <= secs; i++) { await h.sleep(1000); if (i % 2 === 1 || i > 3) yield h.shot(`a-d-t${String(i + 4).padStart(2, '0')}`, 'a', `a/d: ${i + 4} s into the walk${h.S().glimpseHold ? ' (camera beat running)' : ''}`); }
}
export async function* twinkle(h, item, from) {
  h.put(from, item); await h.sleep(300);
  h.S().cat.position.set(from.x, h.S().ground.y(from.x, from.z), from.z);
  await h.sleep(1800);
  yield h.shot('b-twinkle', 'b', `b: ${Math.hypot(from.x - item.x, from.z - item.z).toFixed(1)} m from the thing to take`);
}
export async function* pillar(h, goal, from) {
  h.put(from, goal); await h.sleep(1500);
  yield h.shot('c-before', 'c', 'c: standing 14 m off, no help asked');
  await h.meow(); await h.sleep(1500);
  yield h.shot('c-meow', 'c', 'c: after one meow (the Pillar)');
}
export async function* pillarWait(h, goal, from) {
  h.put(from, goal); await h.sleep(22000);
  yield h.shot('c-wait', 'c', 'c: after 22 s standing still (the Pillar comes by itself)');
}
