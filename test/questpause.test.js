import { describe, it, expect } from 'vitest';
import { questPaused, questForSigns, syncQuestSigns } from '../src/game/questpause.js';
import { createQuest } from '../src/quests.js';
import { questTrailStep } from '../src/questscent.js';
import { stepNear } from '../src/game/stepnear.js';
import { readSource } from './helpers/readsrc.js';

const SPOTS = [{ x: 10, z: 0 }];
const walk = (state, jobActive) => {
  const quest = createQuest(() => 0, SPOTS);
  if (state === 'active') quest.accept();
  return {
    quest,
    job: jobActive ? { active: true } : null,
    questGiver: { marker: { visible: true } },
    questObject: { visible: state === 'active' },
  };
};

describe('a villager quest waits while a place job is open', () => {
  it('is paused only while session.job.active', () => {
    expect(questPaused(walk('offered', false))).toBe(false);
    expect(questPaused(walk('offered', true))).toBe(true);
    expect(questPaused({ job: { active: false } })).toBe(false);
  });

  it('hides the offered cone during a job and brings it back after', () => {
    const s = walk('offered', true);
    syncQuestSigns(s);
    expect(s.questGiver.marker.visible).toBe(false);
    s.job = null;
    syncQuestSigns(s);
    expect(s.questGiver.marker.visible).toBe(true);
  });

  it('hides the taken quest\'s column during a job, keeps its state, and brings it back', () => {
    const s = walk('active', false);
    s.job = { active: true };
    syncQuestSigns(s);
    expect(s.questObject.visible).toBe(false);
    expect(s.quest.state).toBe('active');
    s.job = { active: false };
    syncQuestSigns(s);
    expect(s.questObject.visible).toBe(true);
    expect(s.questGiver.marker.visible).toBe(false);
  });

  it('shows neither sign once the quest is complete', () => {
    const s = walk('active', false);
    s.quest.tryComplete({ x: 10, z: 0 });
    syncQuestSigns(s);
    expect(s.questObject.visible).toBe(false);
    expect(s.questGiver.marker.visible).toBe(false);
  });

  it('gives the pin, the trail and the near-step test no quest during a job', () => {
    const s = walk('active', true);
    expect(questForSigns(s, s.quest)).toBe(null);
    const trail = questTrailStep({ quest: questForSigns(s, s.quest), scent: { trailTo() { return {}; } }, catPos: { x: 0, z: 0 }, since: 99 });
    expect(trail.laid).toBeFalsy();
    s.job = null;
    expect(questForSigns(s, s.quest)).toBe(s.quest);
    expect(stepNear({ quest: s.quest, job: { active: true, near: () => false } }, { x: 10, z: 0 }, false)).toBe(false);
    expect(stepNear({ quest: s.quest }, { x: 10, z: 0 }, false)).toBe(true);
  });

  it('is wired into the prompts, the trail, the objective line, the tip, the map pin and the frame', () => {
    expect(readSource('src/game/interactprompts.js')).toMatch(/questPaused/);
    expect(readSource('src/game/interactprompts.js')).toMatch(/syncQuestSigns/);
    expect(readSource('src/game/interactsenses.js')).toMatch(/questForSigns/);
    expect(readSource('src/game/tips.js')).toMatch(/questForSigns/);
    expect(readSource('src/boot/walkframe.js')).toMatch(/questForSigns/);
    expect(readSource('src/game/stepnear.js')).toMatch(/questForSigns/);
  });
});
