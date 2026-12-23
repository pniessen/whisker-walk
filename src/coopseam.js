// The start-up side of couch play (two cats, one screen): a flag and one slot
// for the chunk (src/coop/*, loaded only when couch play is on). No imports, and
// nothing here may import src/coop/ (scripts/buildjson.mjs fails the build).
// Off: `poll` stays null, so the frame loop's extra line does nothing.
export const coop = /** @type {import('./types/coop.js').CoopSeam} */ ({ two: false, mate: false, oneOwn: false, lost: false, poll: null, pad: null, frame: null, late: null }); // lost: the "controller went to sleep" card is up, so no pad walks on from under it; poll(dt): its per-frame work; pad: cat one's pad (null: as today); frame/late: after player.update / the interactions
export const coopWanted = (search) => /[?&]coop=1\b/.test(search);
export const coopMode = (search, on) => !/[?&]coop=0\b/.test(search) && (coopWanted(search) || on === true); // ?coop=0/1 beat the Settings switch
