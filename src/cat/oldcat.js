// THE OLD-CAT SWITCH (?oldcat, cat motion, look only; design: docs/superpowers/specs/2026-12-10-cat-motion-elder-design.md).
// The camp elders' slower settle, lying stretch and half bow are OFF unless the address bar says ?oldcat=1. Read once when
// the module loads (a page-load switch, so no URL parse per frame). Node tests have no address bar, so they stay off and
// the cat's motion is exactly what it was before the elder motions were added.
const search = typeof globalThis.location?.search === 'string' ? globalThis.location.search : '';
export const OLD_CAT_ON = new URLSearchParams(search).get('oldcat') === '1';
