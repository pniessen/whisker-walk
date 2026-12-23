// The button's own words for a place's line: the walk's "E — ..." in the pad's picture (a module of its own, so the finds' chunk is not fetched to say it).
export const padText = (/** @type {string | null | undefined} */ text) => (text ? `⟦interact⟧ ${text.replace(/^E\s*[—-]\s*/, '')}` : null);
