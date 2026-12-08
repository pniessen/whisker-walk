// The Moon: "Pip on the Moon" (src/world/moonmission.js, moonbaselive.js, moonstarlive.js, moonlaunchlive.js). The relay, sled and cave tales are not filmed here.
import { arrive, words, rec, by, meowShot } from './_f4.js';

export default {
  id: 'story-moon', place: 'moon', title: 'Pip on the Moon',
  premise: 'Card: “A little robot named Pip is asleep by the lander. Wake him, then find two power cells and take them to the dome.” (ui/storycardwords.js)',
  async *run(h) {
    yield* arrive(h, { place: 'moon' });
    const P = await h.mod('/src/world/moonplan.js');
    const T = {
      wake: await words(h, 'moon.pip.prompt'), cell: await words(h, 'moon.cell.prompt'), plug: await words(h, 'moon.core.prompt'),
      desk: await words(h, 'moon.desk.prompt'), rocket: await words(h, 'moon.rocket.prompt'), launch: await words(h, 'moon.launch.prompt'),
    };
    const G = (x, z) => h.S().ground.y(x, z);
    const moon = () => rec(h, 'moon');
    const step = () => moon().step ?? 0;
    const pip = P.PIP_SLEEP;
    yield* h.step({ title: 'wake Pip', kind: 'meet', intent: '“A little robot named Pip is asleep by the lander. Wake him”', cue: pip, at: by(h, pip, 1.7), face: pip, act: () => h.press(T.wake), check: () => step() >= 1, after: 1500 });
    yield* meowShot(h, 'meow-1', P.SKIP[1]);

    const core = P.CORE, atCore = { x: core.x + 2.5, z: core.z };
    const rc = { x: P.RIDGE_CELL.x, z: P.RIDGE_CELL.z }, ry = G(rc.x, rc.z) + P.RIDGE_CELL.y;
    const mark = P.RIDGE_MARK ?? { x: 6.3, z: -32.1 };
    await h.stand({ x: mark.x - 3, z: mark.z + 7 }, P.SKIP[1]);
    yield h.shot('ridge-from-below', 'mid', 'the tall rocks with the first cell, from the dust below (a child jumps up two pillars)');
    yield* h.step({
      title: 'take the cell on the tall rocks', kind: 'climb+take', intent: '“Find two power cells: one on the tall rocks”', cue: rc,
      go: () => h.stand({ x: rc.x - 0.9, z: rc.z + 0.2, y: ry }, rc), act: () => h.press(T.cell), after: 900,
    });
    yield* h.step({ title: 'plug it into the Core in the dome', kind: 'deliver', intent: '“Take each one to the Core in the dome.”', cue: core, go: () => h.stand(atCore, core), act: () => h.press(T.plug), check: () => step() >= 2, after: 1500 });
    const rv = P.ROVER_CELL;
    await h.sleep(1500);
    yield* h.step({ title: 'take the cell at the far beacon', kind: 'take', intent: '“one at the far beacon” (walk 70 m or drive Dot)', cue: rv, go: () => h.stand(by(h, rv, 1.2), rv), act: () => h.press(T.cell), after: 900 });
    yield* h.step({ title: 'plug in the second cell: the base wakes', kind: 'deliver', intent: '“Both power cells are in! Go to the dome and watch the base wake up.”', cue: core, go: () => h.stand(atCore, core), act: () => h.press(T.plug), check: () => step() >= 3, after: 2000 });
    await h.until(() => step() >= 4, 'the base to wake', 30000).catch(() => h.note('the base never woke'));
    await h.sleep(2500);
    yield h.shot('base-awake', 'mid', 'the wake-up beat is over');

    const O = P.OBSERVATORY; // (the hill is ground: no perch height there)
    await h.stand({ x: -22, z: -18 }, O);
    yield h.shot('star-hill', 'mid', 'Star Hill from below');
    yield* h.step({
      title: 'find Earth with the telescope on Star Hill', kind: 'minigame', intent: '“Climb Star Hill and use the telescope. Join the stars: the Mouse, then the Cat.”', cue: O,
      go: () => h.stand({ x: O.x + 1.8, z: O.z + 0.9 }, O),
      act: async () => {
        await h.press();
        await h.sleep(1800);
        h.note('step 5 (telescope): the page is opened for real; the two star pictures are NOT traced by hand: state.moon.scope was set to 3');
        await h.key('Escape');
        h.progression.state.moon = { ...moon(), scope: 3 };
      },
      check: () => step() >= 5, after: 300,
    });
    await h.sleep(1000);
    await h.press();
    await h.sleep(2000);
    yield h.shot('telescope-page', 'mid', 'the telescope page, as E opens it');
    await h.key('Escape');
    await h.sleep(3000);

    const desk = P.MESSAGE_DESK, atDesk = { x: desk.x + (P.DOME.x - desk.x) * 0.25, z: desk.z + (P.DOME.z - desk.z) * 0.25 };
    yield* h.step({
      title: 'write a postcard at the Message Desk', kind: 'choose', intent: '“Earth is found! Write a postcard at the Message Desk in the dome.”', cue: desk,
      go: () => h.stand(atDesk, desk),
      act: async () => { await h.press(T.desk); await h.sleep(1500); await h.key('Digit1'); }, after: 1200,
    });
    const rk = P.ROCKET;
    yield* h.step({ title: 'post it in the rocket', kind: 'deliver', intent: '“Then post it in the rocket.”', cue: rk, go: () => h.stand(by(h, rk, 2.9), rk), act: () => h.press(T.rocket), check: () => step() >= 6, after: 1500 });
    const lau = P.LAUNCH_DESK;
    yield* h.step({ title: 'press the big red button', kind: 'use', intent: '“Press the big red button at the launch desk to send it!”', cue: lau, go: () => h.stand(by(h, lau, 1.8), lau), act: () => h.press(T.launch), after: 4000 });
    await h.sleep(9000);
    yield h.shot('launch', 'mid', 'about 15 s after the button');
    await h.until(() => step() >= 7, 'the rocket to go', 30000).catch(() => h.note('the rocket never counted as sent'));
    await h.sleep(30000);
    const rock = P.BINOCULARS, topY = G(rock.x, rock.z) + rock.y;
    yield* h.step({
      title: 'wait on Earthrise Rock for Earth’s answer', kind: 'wait', intent: '“Your postcard is on its way to Earth! Wait on Earthrise Rock. Earth will answer.”', cue: rock,
      go: () => h.stand({ x: rock.x - 1, z: rock.z + 9.5 }, rock, 500),
      act: () => h.stand({ x: rock.x - 1.4, z: rock.z + 0.6, y: topY }, { x: rock.x, z: rock.z - 20 }, 3000), check: () => step() >= 8, after: 1500, last: true,
    });
    await h.sleep(3000);
    yield h.shot('finish', 'bottom', 'the end');
  },
};
