// The Treehouse's festival switch (beauty pass 11, treehousefest.js). Its own tiny module, so the critters (the story stage, treehousecritters.js) can read it without
// loading the festival itself, which the branches stage carries (treehousestagebranches.js, ST.festival). treehousefest.js re-exports this very object, so the
// picture page's `FEST.on = false` (tools/verify) reaches the same switch from either file. Pure: no import, no clock, no random number.
export const FEST = { on: true }; // the picture page switches this off for its 'before' shots
