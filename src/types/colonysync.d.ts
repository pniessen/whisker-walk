// What colony sync (src/game/colonysync.js) and its parts are handed.
import type { createLiveCloud } from '../cloud.js';
import type { createProgression } from '../progression.js';

type LiveCloud = ReturnType<typeof createLiveCloud>;
export type ColonyCloud = Pick<LiveCloud, 'fetchProfiles' | 'colonyInviteOpen' | 'colonyInviteJoin' | 'colonyInviteAnswer' | 'colonySync' | 'colonyFeed' | 'colonyDress' | 'colonyTradeOffer' | 'colonyTradeAnswer' | 'colonyTradeCancel'>;

export interface ColonySyncDeps {
  MP: boolean;
  pid: string;
  getCloud: () => ColonyCloud | null;
  getPsecret: () => string;
  progression: ReturnType<typeof createProgression>;
}

/** What the home base's actions (src/game/colonyactions.js) need of the pull side. */
export interface ActionHooks {
  hasName: () => unknown;
  status: () => { mode: string };
  pull: () => Promise<unknown>;
  notifyIfChanged: () => void;
  ensureProfile: () => Promise<unknown>;
  forgetProfile: () => void;
  running: () => Promise<unknown> | null;
}
