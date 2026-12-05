// TRIAL ONLY: how near any dog gets to P2: the best margin for each cat alone and for both at once.
import * as C from '../../src/dev/parkruncourse.js';
process.env.PARKRUN = 'lib';
const { table, judge } = await import('./park-run.mjs');
for (const course of [C.COURSE_1, C.COURSE_2]) {
  for (const style of ['straight', 'keys', 'wobbly']) {
    const t = { ordinary: table(course, { skill: 'ordinary', pace: 4.2, style }), long: table(course, { skill: 'long', pace: 4.2, style }) };
    const top = { ordinary: 0, long: 0, both: 0 };
    const dogs = { ordinary: 0, long: 0, both: 0 };
    for (let k = 0.8; k <= 2; k += 0.005) {
      for (let shake = 0; shake <= 5; shake += 0.02) {
        const a = judge(course, t.ordinary, 4.2, k, shake), b = judge(course, t.long, 4.2, k, shake);
        const ok = (j) => j.wins >= 2 && j.wins <= 6;
        for (const [key, good, m] of [['ordinary', ok(a), a.margin], ['long', ok(b), b.margin], ['both', ok(a) && ok(b), Math.min(a.margin, b.margin)]]) {
          if (good) { top[key] = Math.max(top[key], m); if (m >= 0.25) dogs[key]++; }
        }
      }
    }
    console.log(course.name, style.padEnd(8), Object.keys(top).map((k) => `${k}: best margin ${top[k].toFixed(2)} s, passing dogs ${dogs[k]}`).join(' | '));
  }
}
