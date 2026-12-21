// =============================================================================
// SUNSET SAVANNA decoration (data only): ground litter that makes the plain read richer without adding busyness.
// Pure data: no THREE, no clock, no Math.random. savanna.js draws from this; the builder wires it in.
// North is -z, east is +x, metres. Every item is inside the bounds' outer 2 m edge, off the trail and out of
// the water, clear of every collider, the spawn and the POIs, and spaced at least 3 m from its own kind.
// Four natural groups: the kopje's foot, the hole's bank, the trail verge and the world-edge ridge.
// =============================================================================

/** Warm dusk tones for the extras; each is a one-word use. */
export const SAVANNA_DECOR_PALETTE = Object.freeze({
  goldDry: 0xd8b25e, // grass
  sunBleach: 0xe6c88f, // stone
  rustLog: 0x8a5a3a, // wood
  clayMound: 0xa0603f, // mound
  boneIvory: 0xefe6d2, // bone
  mudWet: 0x7a6044, // mud
  bloomRose: 0xc76a7e, // flower
  reedGreen: 0x7d8a4a, // reed
});

/** Decoration items. kind is one of the seven allowed kinds; size is a scale 0.6 to 1.6. */
export const SAVANNA_DECOR = Object.freeze([
  { kind: 'grass-tuft', x: -22.43, z: -28.74, size: 0.97, note: 'dry grass that shades the rock foot' },
  { kind: 'grass-tuft', x: -23.64, z: -32.29, size: 1.04, note: 'tuft where the wind breaks on the stone' },
  { kind: 'grass-tuft', x: -34.81, z: -32.7, size: 0.88, note: 'grass bent by the sundown wind' },
  { kind: 'dry-log', x: -36.58, z: -14.99, size: 1.08, note: 'fallen branch at the rock foot' },
  { kind: 'dry-log', x: -20.59, z: -22.29, size: 0.99, note: 'a log the wind rolled to the stone' },
  { kind: 'small-stone', x: -32.26, z: -12.95, size: 0.64, note: 'stones rolled down from the kopje' },
  { kind: 'small-stone', x: -26.45, z: -32.8, size: 0.78, note: 'flat stone the cat perches on' },
  { kind: 'small-stone', x: -27.25, z: -19.78, size: 0.61, note: 'stones rolled down from the kopje' },
  { kind: 'termite-mound', x: -30.82, z: -20.9, size: 1.48, note: 'termite dirt at the kopje foot' },
  { kind: 'bone', x: -29.75, z: -18.87, size: 0.81, note: 'a bone the herd left by the rock' },
  { kind: 'bone', x: -23.71, z: -32.36, size: 0.67, note: 'a bone the herd left by the rock' },
  { kind: 'flower-patch', x: -30.74, z: -14.17, size: 0.82, note: 'blooms in the rock\'s shade' },
  { kind: 'reed-clump', x: -8.28, z: -8.27, size: 1.47, note: 'reeds at the water edge' },
  { kind: 'reed-clump', x: -9.65, z: -3.98, size: 1.26, note: 'reed clump where the mud is wet' },
  { kind: 'reed-clump', x: 4.24, z: 10.29, size: 1.38, note: 'reeds at the water edge' },
  { kind: 'reed-clump', x: -7.84, z: 6.2, size: 1.02, note: 'reed clump where the mud is wet' },
  { kind: 'reed-clump', x: 11.07, z: 3.09, size: 1.07, note: 'reeds at the water edge' },
  { kind: 'reed-clump', x: -6.02, z: 10.05, size: 1.3, note: 'reed clump where the mud is wet' },
  { kind: 'reed-clump', x: 2.04, z: -10.92, size: 1.5, note: 'reeds at the water edge' },
  { kind: 'grass-tuft', x: 9.87, z: 7.44, size: 0.93, note: 'tuft on the mud ring' },
  { kind: 'grass-tuft', x: 5.48, z: 11.1, size: 1.05, note: 'grass softening the water\'s edge' },
  { kind: 'termite-mound', x: -10.85, z: 9.59, size: 1.23, note: 'mound on the dry bank' },
  { kind: 'flower-patch', x: -8.83, z: -10.71, size: 1.11, note: 'blooms where the water edge stays damp' },
  { kind: 'grass-tuft', x: 37.89, z: -10.68, size: 0.97, note: 'grass softening the trail edge' },
  { kind: 'grass-tuft', x: 32.66, z: -5.59, size: 0.83, note: 'tuft beside the verge' },
  { kind: 'grass-tuft', x: 9.77, z: 32.22, size: 0.99, note: 'grass softening the trail edge' },
  { kind: 'dry-log', x: 1.08, z: -28.28, size: 1.38, note: 'a log the cart passes' },
  { kind: 'small-stone', x: -2.41, z: -26.4, size: 0.65, note: 'stone at the trail bend' },
  { kind: 'small-stone', x: 35.74, z: -14.42, size: 1.05, note: 'stone at the trail bend' },
  { kind: 'flower-patch', x: 43.32, z: 7.08, size: 0.88, note: 'flower patch by the trail' },
  { kind: 'flower-patch', x: -18.25, z: 26.48, size: 0.91, note: 'blooms in the cart shade' },
  { kind: 'flower-patch', x: -31.24, z: 40.98, size: 0.8, note: 'flower patch by the trail' },
  { kind: 'termite-mound', x: -32.21, z: 51.61, size: 0.91, note: 'mound ridge at the world edge' },
  { kind: 'termite-mound', x: 49.71, z: -7.42, size: 1.37, note: 'termite mound on the horizon ridge' },
  { kind: 'termite-mound', x: -9.49, z: 50.52, size: 1.4, note: 'mound ridge at the world edge' },
  { kind: 'termite-mound', x: 49.67, z: -3.46, size: 1.02, note: 'termite mound on the horizon ridge' },
  { kind: 'termite-mound', x: -19.32, z: 51.98, size: 1.26, note: 'mound ridge at the world edge' },
  { kind: 'termite-mound', x: 50.89, z: 3.49, size: 1.18, note: 'termite mound on the horizon ridge' },
  { kind: 'grass-tuft', x: -15.51, z: 51.52, size: 1.14, note: 'dry grass at the world edge' },
  { kind: 'grass-tuft', x: -31.9, z: 51.89, size: 1.15, note: 'tall dry grass closing the view' },
  { kind: 'grass-tuft', x: 48.53, z: -1.57, size: 1.03, note: 'dry grass at the world edge' },
  { kind: 'grass-tuft', x: 50.87, z: -3.71, size: 0.93, note: 'tall dry grass closing the view' },
  { kind: 'dry-log', x: 48.17, z: 8.63, size: 1.02, note: 'a log the wind rolled here' },
  { kind: 'dry-log', x: 51.69, z: -10.74, size: 0.91, note: 'a log the wind rolled here' },
  { kind: 'small-stone', x: 51.7, z: -16.09, size: 0.82, note: 'stone at the ridge' },
  { kind: 'bone', x: 51.66, z: -2.41, size: 0.81, note: 'a bone the herds left at the edge' },
]);
