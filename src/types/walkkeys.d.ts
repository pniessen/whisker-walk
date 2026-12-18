// What game/walkkeys.js is handed: main.js's own player, HUD, settings and the interaction actions.
import type { WalkSession } from './session.js';
import type { createPlayer } from '../player.js';
import type { createHud } from '../ui/hud.js';
import type { createSettings } from '../settings.js';
import type { createProgression } from '../progression.js';

export interface WalkKeysDeps {
  sessionStore: { get(): WalkSession | null };
  player: ReturnType<typeof createPlayer>;
  hud: ReturnType<typeof createHud>;
  settings: ReturnType<typeof createSettings>;
  progression: ReturnType<typeof createProgression>;
  homebase: { refresh(): void };
  overlay: HTMLElement;
  applySettings: () => void;
  handleInteract: (session: WalkSession) => void;
  doMeow: () => void;
  doPounceOrClimb: () => void;
  doCameraToggle: () => void;
  doHopIfAny?: () => boolean;
  zoomBy: (dir: number) => void;
  doc?: Pick<Document, 'addEventListener' | 'activeElement'>;
}
