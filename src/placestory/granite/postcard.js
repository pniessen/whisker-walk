// The Granite Valley postcard (the Postcard Album's shape, docs/superpowers/specs/2026-12-10-postcard-album-design.md): one true fact, one thing to look for, and where each was read.
// The only file of the story that names the real park, because a postcard says where its fact is from. Both facts are the cautious ones; the sources are the park service's pages, read as search
// summaries on 2026-12-10 (the design's "Not verified"), so a person should open them before a store release.
export const POSTCARD = Object.freeze({
  title: 'A postcard from Granite Valley',
  fact: 'In Yosemite, campers lock their food in metal bear lockers, so bears stay wild and safe. Never feed a wild animal.',
  lookFor: 'Some evenings in February, one waterfall there glows orange in the sunset, if it is flowing and the sky is clear.',
  sources: Object.freeze(['https://www.nps.gov/yose/planyourvisit/lockers.htm', 'https://www.nps.gov/yose/planyourvisit/horsetailfall.htm']),
});
export const POSTCARD_LINES = Object.freeze([POSTCARD.fact, POSTCARD.lookFor]);
