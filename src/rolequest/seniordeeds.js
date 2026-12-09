// The role quests' second download (start-up diet 5): the deputy's and the leader's deeds and duties, with the border and the intruder
// routes only they read. Fetched beside the runner (index.js's joinRoleQuest) before the controller is built, so the runner never
// imports these two statically: one chunk would be over a story's 30 kB ceiling now that the intruders are not part of start-up.
export { markDeed, patrolDeed, strangerDeed, sendDeed } from './deputydeeds.js';
export { rockDeed, peaceDeed, gatherDeed, callDeed } from './leaderdeeds.js';
