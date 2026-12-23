#!/usr/bin/env node
// The first minute in each new world (Pirate Cove, Castle Hill, Night Market): a fresh walk, the cat stands still, and the words on the screen are listed every 10 s.
// The story speaks first: none of the words may be a job's (the asker's call, the job card, "help here") while the story's own first step is open.
//   node tools/verify/jobs-newworlds-first-minute.mjs   (needs dist/, a build without .env.local)
import { openGame } from '../../scripts/playtest/game.mjs';
import { itemById } from '../../scripts/playtest/items.mjs';
import { RECIPES as PC } from '../../src/jobs/places/piratecove.js';
import { RECIPES as CH } from '../../src/jobs/places/castlehill.js';
import { RECIPES as NM } from '../../src/jobs/places/nightmarket.js';

const JOB_WORDS = /help here|bring it back|Go to the .* and press E|wind (blew|took)|slid off|job/i;
let bad = 0;
for (const [place, id] of [['piratecove', 'piratecove-kite'], ['castlehill', 'castlehill-flag'], ['nightmarket', 'nightmarket-parcel']]) {
  const game = await openGame({ place: itemById(id).place, item: itemById(id) });
  try {
    for (let t = 0; t <= 60; t += 10) {
      const st = await game.state();
      const words = (await game.look()).text;
      const jobWords = words.filter((w) => JOB_WORDS.test(w));
      if (jobWords.length) bad++;
      console.log(`${place} t=${t}s job=${JSON.stringify(st.job)} ${jobWords.length ? 'JOB SPOKE: ' + jobWords.join(' | ') : 'story only'}: ${words.join(' | ').slice(0, 150)}`);
      await game.idle(10000);
    }
    // then stand 3 m from the asker (the job's call is noticed from 6 m): the story's step is still open, so the job must stay quiet
    const a = [...PC, ...CH, ...NM].find((r) => r.id === id).cast[0].at, d = Math.hypot(a.x, a.z) || 1;
    await game.place(a.x - (a.x / d) * 3, a.z - (a.z / d) * 3);
    await game.idle(6000);
    const near = (await game.look()).text, said = near.filter((w) => JOB_WORDS.test(w) && !/^E — help here/.test(w)); // the quiet E offer by the asker is allowed; a card, pin line or job start is not
    if (said.length) bad++;
    console.log(`${place} by the asker job=${JSON.stringify((await game.state()).job)} ${said.length ? 'JOB SPOKE: ' + said.join(' | ') : 'quiet'}: ${near.join(' | ').slice(0, 150)}`);
  } finally { await game.close(); }
}
console.log(bad ? `FAIL: a job spoke in ${bad} looks` : 'OK: no job spoke before the story');
process.exit(bad ? 1 : 0);
