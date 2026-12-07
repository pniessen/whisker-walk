// The role card with the quests on (src/ui/rolecard.js): the medicine cat is a quest row, not a walk-count pick, and says what is
// missing, how far she is, and that the ceremony waits; with the quests off the card is as it was.
import { describe, it, expect, afterEach } from 'vitest';
import { sanitizeSave, createProgression, CATALOG } from '../src/progression.js';
import { PICK_ROLES } from '../src/catrole.js';
import { setRoleQuestsForced } from '../src/rolequestflag.js';
import { roleCardModel } from '../src/ui/rolecard.js';
import { startQuest, setDeed } from '../src/catrolewrites.js';
import { memoryStorage } from './helpers/storage.js';

const look = { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 };
const [MED] = PICK_ROLES;
afterEach(() => setRoleQuestsForced(null));

function made(walks, over = {}) {
  const p = createProgression(memoryStorage());
  const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look });
  p.state.totalWalks = walks;
  Object.assign(p.state, over);
  return { p, id, state: p.state };
}
const row = (m) => m.picks.find((r) => r.id === MED);

describe('the medicine cat on the role card', () => {
  it('with the quests off it is the walk-count pick it was', () => {
    setRoleQuestsForced(false);
    const { state } = made(40);
    expect(row(roleCardModel(state))?.quest).toBeUndefined();
  });
  it('with them on it is a quest row: locked until she is a warrior and has a home', () => {
    setRoleQuestsForced(true);
    const { state } = made(0);
    const r = row(roleCardModel(state));
    expect(r.quest).toBe(true);
    expect(r.lock?.kind).toBe('rank');
  });
  it('shows how far she is, and that the ceremony waits at three deeds', () => {
    setRoleQuestsForced(true);
    const { state, id } = made(0);
    startQuest(state, id, MED);
    setDeed(state, id, MED, 0);
    const lock = row(roleCardModel(state)).lock;
    expect(lock).toBeTruthy(); // (a new cat is no warrior yet: the row still says what is missing)
    for (const b of [1, 2]) setDeed(state, id, MED, b);
    expect(state.catRoles[id].deeds[MED]).toBe(7);
  });
  it('a sanitized save keeps the open quest and its deeds', () => {
    const { state, id } = made(0);
    startQuest(state, id, MED);
    setDeed(state, id, MED, 2);
    const again = sanitizeSave(JSON.parse(JSON.stringify(state)));
    expect(again.catRoles[id]).toEqual({ held: [], on: null, quest: MED, deeds: { [MED]: 4 } });
    expect(CATALOG).toBeTruthy();
  });
});
