// The picture kit for the world map's wave 2 slices: the real map (src/worldwalk/) over preset saves, with the frames driven by
// hand at fixed times, so the same code draws the same pixels twice (before and after a change).
//
//   ?state=fresh|mid|full   the save (mid is the default)          ?area=<place>  where she stands
//   ?style=board            the board-game style                  ?reduced=1     reduced motion
//   ?hour=19.5              the hour ctx.now() gives (day and night, a later slice)
//
//   npx vite --port 5231 &
//   node scripts/record-page.mjs --url 'http://localhost:5231/tools/verify/world-map-seams.html?state=full' \
//     --out tools/verify/world-map-seams/after --size 1280x720 --shots close,mid,whole,card,walk,gate
import { CATALOG } from '/src/progression.js';
import { buildCat } from '/src/cat/model.js';
import { createWalkMap } from '/src/worldwalk/index.js';
import { drawLandmark } from '/src/worldwalk/places.js';
import { createWorldScene } from '/src/worldwalk/scene.js';
import { boardScene } from '/src/worldwalk/boardstyle.js';

const ids = Object.keys(CATALOG.areas);
const base = (o) => ({ edition: 'canon', equipped: { cat: 'tabby' }, jobs: { done: {}, last: {}, album: {} }, placeStories: {}, ...o });
export const PRESETS = {
  fresh: base({ points: 0, area: 'neighborhood', walks: { neighborhood: 0 }, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }),
  mid: base({ points: 120, area: 'neighborhood', walks: { neighborhood: 6, park: 3, docks: 2, woods: 1, fair: 1, farm: 1, seaside: 2, den: 0 }, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'park', 'docks', 'seaside', 'fair', 'market', 'woods'] }, jobs: { done: { 'park-picnic': 2 }, last: {}, album: {} } }),
  full: base({ points: 5000, area: 'neighborhood', walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), unlocked: { cats: ['tabby'], accessories: [], areas: ids } }),
};

export function startKit(host = document.getElementById('host')) {
  const q = new URLSearchParams(location.search);
  const state = structuredClone(PRESETS[q.get('state') ?? 'mid'] ?? PRESETS.mid);
  if (q.get('area')) state.area = q.get('area');
  const make = q.get('style') === 'board' ? boardScene(null) : createWorldScene;
  let next = null, t = 0, scene = null, renders = 0;
  const hour = Number(q.get('hour') ?? 12);
  const map = createWalkMap({
    landmarks: drawLandmark,
    state, catalog: CATALOG, reduced: () => q.get('reduced') === '1', getIsTouch: () => false,
    makeCat: () => buildCat('tabby', {}), picture: (id) => `/places/thumb/${id}.webp`, // (as the door does: thumbs.js)
    now: () => new Date(2026, 11, 8, Math.floor(hour), Math.round((hour % 1) * 60)),
    raf: (cb) => { next = cb; return 1; }, caf: () => { next = null; },
    createScene: (o) => { scene = make(o); const r = scene.render; scene.render = (s) => { renders++; r(s); }; return scene; },
  });
  map.attach(host);
  const step = (n) => { for (let i = 0; i < n; i++) { const f = next; next = null; t += 1000 / 60; f?.(t); } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const click = (sel) => document.querySelector(sel)?.click();
  /** The picture itself: one last render at a fixed time, so what bobs is where it was last time. */
  const still = () => { scene?.render(5); };
  const kit = {
    map, state, step, wait, still,
    get scene() { return scene; },
    get renders() { return renders; },
    async shot(name) {
      if (name === 'close') step(240);
      if (name === 'mid') { document.querySelector('.wwm-view').dispatchEvent(new WheelEvent('wheel', { deltaY: 600, bubbles: true, cancelable: true })); step(240); }
      if (name === 'whole') { click('[data-wwm-whole]'); step(360); }
      if (name === 'card') { click('[data-wwm-whole]'); step(360); map.visit(state.area); step(120); await wait(900); }
      if (name === 'walk') { click('[data-wwm-close]'); map.visit('park'); step(45); }
      if (name === 'gate') { step(240); map.update({ ...state, unlocked: { ...state.unlocked, areas: ids } }); step(40); }
      still();
      await wait(250);
      still();
      return name;
    },
  };
  window.__map = map; window.__kit = kit; window.__shot = (n) => kit.shot(n);
  wait(1200).then(() => { step(120); window.__ready = true; });
  return kit;
}
