// =============================================================================
// SUNSET SAVANNA decoration, ROUND 2 (data only): bigger, duller, grouped. Round 1 was "slightly richer but
// sparse": its props were too small to read on a phone and its mounds too red. Round 2 keeps the same rules
// (inside the outer 2 m, off the trail, out of the water, clear of colliders, spawn and POIs, 2.5 m same-kind
// spacing) and fixes the look: every prop is phone-visible (sizes 1.3 to 4.0), every big-prop colour is duller
// than the rock, and the items sit in believable groups with open ground between them:
//   - the hole bank: reeds ringing the water with gaps, flowers in the damp edge, tufts, a log, flat stones and
//     two mounds on the shore;
//   - the kopje foot: a loose line of stones where a stream would have run, tufts at the rock's foot, two logs,
//     two mounds and three bones;
//   - small outliers along the trail verge and the world-edge ridge.
// Pure data: no THREE, no clock, no Math.random. North is -z, east is +x, metres. Every number is written out.
// =============================================================================

/** Dusk tones for the extras; each name says its use. The big-prop colours are duller than the savanna rock. */
export const SAVANNA_DECOR_PALETTE = Object.freeze({
  strawTuft: 0xb8a058, // grass tufts: dry straw, duller than the bright ground tufts
  dryBark: 0x6e5844, // fallen logs: weathered bark
  dustStone: 0xa89270, // flat stones: dust-grey, between rock and rockDark
  dustMound: 0x97805f, // termite mounds: dust-brown, no red
  boneIvory: 0xddd2ba, // bones: bleached, small accents only
  reedSage: 0x7d8a52, // reed blades: sage green, the one muted green
  bloomDust: 0xc08a86, // flower heads: dusty rose, the only brighter colour
});

/** Decoration items: { kind, x, z, size, note }. Sizes are the phone-visible ranges (tuft 1.6-3.2, reed 1.6-3.0, log 1.4-3.0, stone 1.6-3.5, mound 1.3-2.8, bone 3.0-4.0, flower 2.0-3.6). */
export const SAVANNA_DECOR = Object.freeze([
  // ---- the hole bank: reeds ring the water with gaps; the south shore stays open near the bank POI ----
  { kind: 'reed-clump', x: 9.85, z: 2.64, size: 2.2, note: 'reed at the water, east bank' },
  { kind: 'reed-clump', x: 8.43, z: 7.07, size: 2.6, note: 'reed ring, south-east bank' },
  { kind: 'reed-clump', x: 4.06, z: 8.7, size: 1.9, note: 'small reed where the bank dips' },
  { kind: 'reed-clump', x: -4.48, z: 9.6, size: 2.4, note: 'reed west of the shore gap' },
  { kind: 'reed-clump', x: -7.51, z: 6.3, size: 2.8, note: 'tall reed, west bank' },
  { kind: 'reed-clump', x: -10.82, z: 2.9, size: 2.0, note: 'reed at the water, west' },
  { kind: 'reed-clump', x: -9.77, z: -3.56, size: 2.5, note: 'reed north-west bank' },
  { kind: 'reed-clump', x: -8.2, z: -8.2, size: 1.8, note: 'small reed at the mud edge' },
  { kind: 'reed-clump', x: -3.39, z: -9.31, size: 2.7, note: 'reed north bank' },
  { kind: 'reed-clump', x: 2.8, z: -10.43, size: 2.1, note: 'reed north-east bank' },
  { kind: 'reed-clump', x: 6.86, z: -6.86, size: 2.3, note: 'reed ring, east-north' },
  { kind: 'reed-clump', x: 10.71, z: -3.9, size: 1.9, note: 'small reed at the east shore' },
  { kind: 'flower-patch', x: 1.96, z: 11.13, size: 2.4, note: 'flowers in the damp shore edge' },
  { kind: 'flower-patch', x: 5.74, z: 8.19, size: 3.1, note: 'flower patch by the reed gap' },
  { kind: 'flower-patch', x: -6.62, z: 7.89, size: 2.2, note: 'small flowers west shore' },
  { kind: 'flower-patch', x: -9.31, z: 3.39, size: 2.8, note: 'flowers at the west bank' },
  { kind: 'flower-patch', x: -1.86, z: -10.54, size: 3.4, note: 'biggest flowers, north shore' },
  { kind: 'grass-tuft', x: 11.65, z: 4.24, size: 2.6, note: 'tuft shading the east bank' },
  { kind: 'grass-tuft', x: 3.32, z: 12.36, size: 1.9, note: 'tuft past the shore gap' },
  { kind: 'grass-tuft', x: -3.16, z: 11.78, size: 2.9, note: 'tuft at the west shore' },
  { kind: 'grass-tuft', x: -10.91, z: 6.3, size: 2.2, note: 'tuft where the wind breaks' },
  { kind: 'grass-tuft', x: -11.62, z: -2.05, size: 3.0, note: 'tall tuft, west bank' },
  { kind: 'grass-tuft', x: -6.5, z: -11.26, size: 1.8, note: 'small tuft, north bank' },
  { kind: 'grass-tuft', x: 6.0, z: -10.39, size: 2.4, note: 'tuft north-east shore' },
  { kind: 'grass-tuft', x: 11.96, z: -5.58, size: 2.0, note: 'tuft at the east shore' },
  { kind: 'dry-log', x: 12.0, z: -2.0, size: 2.6, note: 'log rolled to the east bank' },
  { kind: 'dry-log', x: -12.8, z: -4.5, size: 1.7, note: 'small log, west bank' },
  { kind: 'small-stone', x: -13.2, z: 2.5, size: 3.0, note: 'flat stone, west shore' },
  { kind: 'small-stone', x: 4.5, z: 13.0, size: 2.1, note: 'stone past the south gap' },
  { kind: 'small-stone', x: 13.0, z: 3.5, size: 1.8, note: 'small stone, east shore' },
  { kind: 'small-stone', x: -5.5, z: -12.6, size: 2.7, note: 'stone at the north bank' },
  { kind: 'termite-mound', x: 7.5, z: 12.8, size: 1.6, note: 'dull mound past the south gap' },
  { kind: 'termite-mound', x: -9.0, z: -11.5, size: 2.3, note: 'mound at the north-west shore' },
  // ---- the kopje foot: a stone line where a stream would have run, tufts at the rocks, logs, mounds, bones ----
  { kind: 'small-stone', x: -22.5, z: -28.5, size: 2.4, note: 'stream-line stone, kopje foot' },
  { kind: 'small-stone', x: -20.8, z: -26.2, size: 1.9, note: 'stream-line stone' },
  { kind: 'small-stone', x: -19.4, z: -23.8, size: 2.9, note: 'big stream-line stone' },
  { kind: 'small-stone', x: -16.7, z: -23.6, size: 1.7, note: 'stream-line stone ending the line' },
  { kind: 'grass-tuft', x: -32.8, z: -23.6, size: 2.3, note: 'tuft at the kopje south-west foot' },
  { kind: 'grass-tuft', x: -22.0, z: -25.5, size: 1.8, note: 'small tuft by the tier' },
  { kind: 'grass-tuft', x: -25.5, z: -19.5, size: 2.7, note: 'tuft where the wind breaks on the stone' },
  { kind: 'grass-tuft', x: -24.5, z: -33.0, size: 2.0, note: 'tuft at the kopje south foot' },
  { kind: 'grass-tuft', x: -28.5, z: -17.5, size: 2.5, note: 'tuft by the den bend' },
  { kind: 'grass-tuft', x: -14.0, z: -28.0, size: 1.9, note: 'small tuft east of the rocks' },
  { kind: 'grass-tuft', x: -21.5, z: -31.0, size: 2.8, note: 'tall tuft south of the kopje' },
  { kind: 'grass-tuft', x: -27.0, z: -34.5, size: 2.1, note: 'tuft behind the big boulder' },
  { kind: 'dry-log', x: -24.0, z: -29.5, size: 2.8, note: 'log at the kopje foot' },
  { kind: 'dry-log', x: -17.5, z: -24.5, size: 1.6, note: 'small log east of the rocks' },
  { kind: 'termite-mound', x: -12.5, z: -31.5, size: 2.5, note: 'mound in the open, east of the kopje' },
  { kind: 'termite-mound', x: -33.0, z: -16.0, size: 1.5, note: 'small mound by the den bend' },
  { kind: 'flower-patch', x: -27.0, z: -30.0, size: 2.3, note: 'flowers in the grass south of the kopje' },
  { kind: 'flower-patch', x: -38.5, z: -12.0, size: 3.0, note: 'flower patch west of the kopje' },
  { kind: 'bone', x: -23.0, z: -27.8, size: 3.4, note: 'bleached bone at the rock foot' },
  { kind: 'bone', x: -20.2, z: -22.6, size: 3.1, note: 'bone in the grass by the rocks' },
  // ---- trail-verge outliers: a few small things where the trail bends ----
  { kind: 'grass-tuft', x: -29.8, z: 30.8, size: 1.7, note: 'verge tuft at the west trail bend' },
  { kind: 'grass-tuft', x: 36.0, z: 24.4, size: 1.8, note: 'verge tuft east of the loop' },
  { kind: 'flower-patch', x: 34.0, z: -4.0, size: 2.1, note: 'verge flowers by the loop' },
  // ---- ridge-edge outliers: the world edge reads as dry and stony ----
  { kind: 'small-stone', x: 49.0, z: 44.0, size: 2.2, note: 'ridge stone, north-east edge' },
  { kind: 'small-stone', x: 52.0, z: -8.0, size: 1.7, note: 'small ridge stone, east edge' },
  { kind: 'grass-tuft', x: 8.0, z: -51.0, size: 2.5, note: 'ridge tuft, north edge' },
  { kind: 'termite-mound', x: -52.0, z: 8.0, size: 1.9, note: 'ridge mound, west edge' },
  { kind: 'small-stone', x: -48.0, z: -30.0, size: 3.2, note: 'big ridge stone, north-west edge' },
  // ---- open ground between the groups: sparse outliers so the cat can run ----
  { kind: 'grass-tuft', x: 18.0, z: 38.0, size: 2.4, note: 'tuft in the open south' },
  { kind: 'grass-tuft', x: -44.0, z: -8.0, size: 2.0, note: 'tuft in the open west' },
  { kind: 'grass-tuft', x: 44.0, z: 12.0, size: 1.8, note: 'small tuft in the open east' },
  { kind: 'grass-tuft', x: 30.0, z: 30.0, size: 2.7, note: 'tuft in the open south-east' },
  { kind: 'grass-tuft', x: -38.5, z: -8.0, size: 2.2, note: 'tuft in the open west plain' },
  { kind: 'grass-tuft', x: 46.0, z: -4.0, size: 1.9, note: 'small tuft, east plain' },
  { kind: 'small-stone', x: 6.0, z: 44.0, size: 2.5, note: 'stone in the open south' },
  { kind: 'small-stone', x: -8.0, z: 40.0, size: 1.8, note: 'small stone in the open south' },
  { kind: 'small-stone', x: 24.0, z: -38.0, size: 2.0, note: 'stone in the open north' },
  { kind: 'small-stone', x: 40.0, z: -46.0, size: 3.0, note: 'stone in the open north-east' },
  { kind: 'termite-mound', x: 16.0, z: -44.0, size: 2.1, note: 'mound in the open north' },
  { kind: 'termite-mound', x: -18.0, z: 48.0, size: 1.7, note: 'small mound in the open south' },
  { kind: 'dry-log', x: -38.0, z: 38.0, size: 2.2, note: 'log in the open south-west' },
  { kind: 'flower-patch', x: -46.0, z: 26.0, size: 2.6, note: 'flowers in the open west' },
  { kind: 'bone', x: -4.0, z: -20.0, size: 3.6, note: 'bone in the open middle' },
]);
