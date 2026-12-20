// The shape of one row of the world manifest, features/worlds/<pack>.json (docs/new-world.md; scripts/worldmanifest.mjs reads it). The manifest is a build-time list:
// nothing the game runs reads it; test/worldmanifest.test.js compares it with the hand tables.

export interface WorldMapNode {
  /** The id on the world map (the Neighbourhood's is 'town'). */
  node: string;
  /** The list that holds it: TERRITORIES (src/territories.js) or one of src/worldmap.js's. */
  table: 'TERRITORIES' | 'STREET_PLACES' | 'GATE_PLACES' | 'TOWN_PLACES';
}

export interface WorldRow {
  /** Which size ceiling holds the download (scripts/buildjson.mjs): the ordinary one, the garden's, or a STAGED_AREAS row. */
  budget: 'area' | 'garden' | 'staged';
  /** The catalog row's own switch, or null. */
  flag: string | null;
  /** The catalog row's `gate` (a place reached by a teleport gate), or null. */
  gate: string | null;
  id: string;
  /** The place's job recipes file, or null for a place with no jobs. */
  jobs: string | null;
  map: WorldMapNode | null;
  /** AREA_ENTRY_MODULES' files; the first is the world builder. */
  modules: string[];
  /** Where the shown name comes from ('PLACE_WORDS.x', 'CATALOG.areas.x.name', 'DEN_HOP.name'), or null. */
  nameKey: string | null;
  region: string | null;
  /** True when src/placestory/list.js has a story row for the place. */
  storyPlace: boolean;
  /** The key in STORY_PLACE_IDS its story saves under, or null. */
  storyRecord: string | null;
  /** The key in the save's `walks`, or null for a place that counts no walks. */
  walksKey: string | null;
}

export interface WorldManifest {
  worlds: WorldRow[];
}
