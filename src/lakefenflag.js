// DEFAULT: OFF. Glim's Light (Lake and Fen at Dusk's story) runs only with ?lakefen=1 (the dev-switch world's own address, src/devworlds.js).
/** @type {boolean | null} */ let forced = null;
export const lakefenOn = () => forced ?? new URLSearchParams(globalThis.location?.search ?? '').get('lakefen') === '1';
export const setLakefen = (/** @type {unknown} */ v) => { forced = v === null || v === undefined ? null : !!v; };
