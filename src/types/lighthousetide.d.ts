// The state of Lighthouse Point's tide module (src/world/lighthousetide.js), shared with its drawing passes. Type-only.
export interface LighthouseTideState {
  hour: number;
  tide: number;
  day: { wash: number, tea: number, dusk: number, sleep: number };
  ferry: number;
  horned: number;
  bottle: number;
  bottleOn: boolean;
  meowAt: number;
  counts: { horn: number, meow: number, sweep: number, wish: number, whale: number, puff: number, tap: number, hop: number, mend: number };
  night: { d: number, pass: number, wished: boolean };
  shoot: number;
  whale: number;
  hearth: number;
  d15: { sang: boolean };
  /** the rare surprises' levels, each set by its own pass once it has drawn */
  turtle?: number;
  balloon?: number;
  otter?: number;
  rabbit?: number;
  fledge?: number;
}
