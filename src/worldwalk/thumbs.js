// The baked picture of a place for the map's card: public/places/thumb/<id>.webp, 400x225, made by scripts/bake-places.mjs
// from the real area under a fixed camera. Fetched only when a card shows it (an <img>), never at start-up.
/** @param {string} id */
export const thumbUrl = (id) => `${import.meta.env.BASE_URL}places/thumb/${id}.webp`;
