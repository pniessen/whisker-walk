// A villager quest waits while a place job is open (the same test interactions.js uses for a job): no offer prompt, no cone,
// no violet column, no trail, no objective line, no pin, no tip. Nothing about the quest changes, so it is all back the moment the job ends.

/** @typedef {{ job?: { active?: boolean } | null, quest?: { state?: string } | null, questGiver?: { marker?: { visible: boolean } } | null, questObject?: { visible: boolean } | null }} QuestWalk */

/** @param {QuestWalk} s @returns {boolean} */
export const questPaused = (s) => !!s.job?.active;

/** The quest as the signals see it: null while it waits. @template {{ state?: string }} Q @param {{ job?: { active?: boolean } | null }} s @param {Q | null | undefined} quest @returns {Q | null} */
export const questForSigns = (s, quest) => (quest && !questPaused(s) ? quest : null);

/** Shows the giver's cone while the quest is offered and its object (with the column) while it is active, unless a job is open. @param {QuestWalk} s */
export function syncQuestSigns(s) {
  if (!s.quest) return;
  const open = !questPaused(s);
  if (s.questGiver?.marker) s.questGiver.marker.visible = open && s.quest.state === 'offered';
  if (s.questObject) s.questObject.visible = open && s.quest.state === 'active';
}
