// The Sunreed postcard (the Postcard Album's shape): one true fact and one thing to know, and where each was read. The only file of the story that names the real place, because a postcard says where its fact is from.
// The wording is the design's (docs/superpowers/specs/2026-12-09-pyramids-design.md, sections 1 and 2.1), made plain, and it leaves out the tomb: the spec's own rule says the game never speaks of tombs.
// NOT VERIFIED: the design says the grain-store reason is its author's recollection and no source seen says it, and the sources were seen as search summaries. An adult (and the Egyptian reader the design asks for) checks both lines before a store release.
export const POSTCARD = Object.freeze({
  title: 'A postcard from Giza, Egypt',
  fact: 'People and cats have lived together beside the Nile for thousands of years. Cats were welcome because they kept mice away from the grain.',
  lookFor: 'The Great Pyramid is about 4,500 years old, and people still look after it: we look, we don’t climb.',
  sources: Object.freeze(['https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza', 'https://www.brooklynmuseum.org/objects/4197']),
});
export const POSTCARD_LINES = Object.freeze([POSTCARD.fact, POSTCARD.lookFor]);
