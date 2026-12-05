// The Gorge rock's shader patch (polish-gorgerock2, Task 5).
//
// The rock shell's vertices are 1.2 m by 1.0 m apart, so up close the walls
// read smooth; the fine detail of real canyon sandstone comes from here, per
// fragment, in world space (so it wraps the form and stays put as the camera
// moves):
//   bedding   soft, broken dark lines up the walls at irregular spacing,
//             wavering a little with a slow noise, a touch lighter under each;
//   strata    each band between two bedding lines takes its own hue (rust,
//             cream or ochre) and shade, with a crisp edge at the line: the
//             layered sandstone the vertex colours could only blur
//             (polish-gorgewall);
//   flutes    the wall normal swung to and fro along the wall's horizontal
//             tangent, so vertical flutes catch the light (normal only), their
//             period and depth wandering so some reaches are smooth;
//   grain     a fine noise on the colour, sampled finer up the wall than along
//             it, and stronger near the camera;
// Up close (nearLo..nearHi from cameraPosition) the flutes calm to 35% and
// the grain gains amplitude, so near walls read layered rather than smeared.
// Each fades out with distance (fwidth) so nothing shimmers or moires.
//   overhang  faces looking down are darker.
//   wet       (GRG-1; only on materials wetRock marks) dark seep streaks
//             down the walls, each soft-edged, threaded, and drying out
//             downwards, with a faint pale shine. Still.
// Walls only for the bedding and the flutes (`wall` fades them out on tops).
// At most three value-noise calls a fragment, an arithmetic hash (no sin, so
// highp behaves the same on desktop and iPhone), no loops, no textures.
//
// patchRockMaterial(material, { flutes }) sets onBeforeCompile (chaining any
// earlier one) and customProgramCacheKey, so every rock material shares one
// program. render/mergeprops.js merges by material parameters, not by
// onBeforeCompile: a merge keeps the patch only because all three rock
// meshes (rockFaces, lips, ledgeTops) wear it, so whichever material the
// merged mesh keeps is patched. Patching makes no THREE objects.

// The damp foot the walls lean towards over the walk (builder.rockArrays):
// a darker, cool damp brown. Was a pale grey sand (0x9d9384), which read as a
// haze band along every foot (survey 8 #1).
export const TALUS_TINT = 0x6e6355;

export const ROCK_SHADE = Object.freeze({
  wallLo: 0.35, // |n.y| below this: a wall
  wallHi: 0.75, // above this: a top (no bedding, no flutes)
  // Bedding: the wall is cut into cells bedStep high; each cell holds at
  // most one line, at a hashed height bedPosLo..bedPosHi of the cell (so
  // neighbouring lines lie 0.6..1.4 cells apart), and bedSkip of the cells
  // hold none (gaps up to ~1.9 cells). Each line is broken along its length.
  bedStep: 0.7, // metres a cell
  bedPosLo: 0.3, // of a cell: where its line may lie
  bedPosHi: 0.7,
  bedSkip: 0.25, // the share of cells without a line
  bedWaver: 0.4, // metres the lines waver up and down
  bedFreq: 0.12, // of the waver's noise, across the ground
  bedBreaks: 3.0, // how many times a line breaks per unit of that noise
  bedBreakLo: 0.3, // a line shows where its break wave is over this
  bedBreakHi: 0.6, // and is full over this
  bedDark: 0.08, // how much darker a bedding line is (was 0.06)
  bedWidth: 0.09, // of a cell, the dark line's width (above the line)
  bedLip: 0.03, // how much lighter the band's top just under a line is
  bedFadeLo: 0.05, // cells a pixel: bedding lines start fading
  bedFadeHi: 0.16, // and are gone
  // Strata: each band between bedding lines is tinted one of three hues by
  // a hash of the band, and lighter or darker by up to strataLevel.
  strataRust: [1.1, 0.9, 0.78],
  strataCream: [1.05, 1.05, 1.02],
  strataOchre: [1.07, 0.99, 0.8],
  strataLevel: 0.12,
  strataFadeLo: 0.25, // cells a pixel: the bands start settling to plain
  strataFadeHi: 0.6, // and are plain
  // Flutes: the phase runs at a base period, warped by a slow noise strong
  // enough that the local period wanders ~0.7..1.6 m; the same noise sets
  // how deep they are, so some reaches are smooth and some deeply fluted.
  fluteStep: 1.05, // metres between flutes, before the warp
  fluteWarp: 7.0, // radians the phase wanders
  fluteFreq: [0.25, 0.05, 0.25], // of the wander's noise
  fluteTilt: 0.26, // how far the normal swings, at the deepest (was 0.35: calmer at walk distance)
  fluteDeepLo: 0.3, // the noise under this: smooth rock
  fluteDeepHi: 0.8, // over this: fully fluted
  fluteFadeLo: 0.6, // radians of phase a pixel: flutes start fading
  fluteFadeHi: 1.6, // and are gone
  grainBase: 0.93, // colour x (grainBase + grainAmp * noise)
  grainAmp: 0.14,
  grainFreq: 2.6,
  grainFadeLo: 0.5, // grain cells a pixel: grain starts settling to its mean
  grainFadeHi: 1.2, // and is flat
  // Up close (distance from the camera, metres) the flutes calm to 35% and the
  // grain turns anisotropic and stronger (layered sandstone, not a smear).
  nearLo: 2, // closer than this: fully calm
  nearHi: 9, // farther than this: full flutes, grain amplitude as before (was 4: the walk camera is 4-8 m off a wall)
  overhang: 0.22, // a face looking straight down is this much darker
  talusLo: 0.2, // metres over the walk: the full damp foot below this
  talusHi: 0.9, // none above this
});

// The Gorge's clear day (polish-gorgeday2): the same patch with bolder strata,
// so the walls read as terracotta, cream and ochre bands rather than one
// beige. Only the strata numbers differ; a material is given it by setting
// material.userData.rockDay before it compiles (gorge.js paintGorgeDay does,
// on a clear walk only). Dusk, rain and sunset compile the ROCK_SHADE program,
// unchanged to the character.
export const ROCK_DAY_SHADE = Object.freeze({
  ...ROCK_SHADE,
  strataRust: [1.22, 0.84, 0.7],
  strataCream: [1.12, 1.1, 1.04],
  strataOchre: [1.16, 0.98, 0.68],
  strataLevel: 0.16,
  strataFadeLo: 0.4, // the bands hold a little farther off
  strataFadeHi: 0.9,
  // Near walls (polish-gorgefloor): within strataNearHi metres of the camera
  // each band's hue strays from the strata mean by up to (1 + strataNear)
  // times as far, full inside strataNearLo, so a wall 3-4 m off (the phone's
  // first frame) shows its bands rather than one soft orange.
  strataNear: 1.1,
  strataNearLo: 4,
  strataNearHi: 10,
});

// The wet streaks (beauty GRG-1). The wall is cut into columns `column` wide
// along x + z (continuous round every corner, no normals needed) and each
// column into drops `drop` high, shifted per column so the heads never line
// up; `share` of those cells hold one streak. The hash constants are the
// pass's own, so no other pattern moves with it.
export const ROCK_WET = Object.freeze({
  column: 2.2, // metres of wall a column
  drop: 5.5, // metres a cell up the wall
  share: 0.5, // of the cells with a streak
  halfLo: 0.2, // metres: a streak's half width at its head
  halfHi: 0.52,
  lengthLo: 0.45, // of a drop
  lengthHi: 0.95,
  rill: 0.22, // metres between the darker threads inside a streak
  mul: [0.54, 0.57, 0.63], // the rock's colour where it is wettest: darker, cooler
  glint: [0.025, 0.034, 0.048], // added beside the middle, for the shine
  fadeLo: 0.08, // metres a pixel: streaks start fading
  fadeHi: 0.25, // and are gone
});

// Written inside the colour block, after the strata: rw and rwall are its.
const wetGlsl = (W) => /* glsl */`		// wet streaks: this column, the cell up it, and the streak in that cell
		float rwx = rw.x + rw.z;
		float rwc = floor( rwx / ${f(W.column)} );
		float rwy = rw.y / ${f(W.drop)} + rockHash( vec3( rwc, 71.0, 19.0 ) );
		float rwr = floor( rwy );
		float rw1 = rockHash( vec3( rwc, rwr, 83.0 ) );
		float rw2 = rockHash( vec3( rwc, rwr, 37.0 ) );
		float rwlen = mix( ${f(W.lengthLo)}, ${f(W.lengthHi)}, rockHash( vec3( rwc, rwr, 53.0 ) ) );
		// 0 at the head, 1 where it has dried out
		float rwt = ( 1.0 - fract( rwy ) ) / rwlen;
		float rwhalf = mix( ${f(W.halfLo)}, ${f(W.halfHi)}, rw2 ) * ( 1.0 - 0.6 * clamp( rwt, 0.0, 1.0 ) );
		// (the middle stays half a width inside its column, so no streak is cut)
		float rwd = ( rwx - ( rwc + mix( 0.25, 0.75, rw1 ) ) * ${f(W.column)} ) / rwhalf;
		// darker threads running down inside it, so it is water and not a painted bar
		float rwthread = 0.7 + 0.6 * abs( fract( rwx / ${f(W.rill)} + rw1 * 3.0 ) - 0.5 );
		float rwet = rwall * step( rockHash( vec3( rwc, rwr, 11.0 ) ), ${f(W.share)} )
			* ( 1.0 - smoothstep( 0.2, 1.0, abs( rwd ) ) ) * rwthread
			* smoothstep( 0.0, 0.12, rwt ) * ( 1.0 - smoothstep( 0.35, 1.0, rwt ) )
			* ( 1.0 - smoothstep( ${f(W.fadeLo)}, ${f(W.fadeHi)}, fwidth( rwx ) ) );
		diffuseColor.rgb *= mix( vec3( 1.0 ), ${v3(W.mul)}, rwet );
		diffuseColor.rgb += ${v3(W.glint)} * rwet * ( 1.0 - smoothstep( 0.0, 0.5, abs( rwd - 0.2 ) ) );
`;

const S = ROCK_SHADE;
const strataMean = (T) => [0, 1, 2].map((i) => Math.round(((T.strataRust[i] + T.strataCream[i] + T.strataOchre[i]) / 3) * 1000) / 1000);
const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const v3 = (/** @type {number[]} */ [a, b, c]) => `vec3( ${f(a)}, ${f(b)}, ${f(c)} )`;

const PARS = /* glsl */`
varying vec3 vRockW;
varying vec3 vRockN;
// An arithmetic hash of a lattice point (no sin): [0, 1).
highp float rockHash( highp vec3 p ) {
	p = fract( p * 0.1031 );
	p += dot( p, p.zyx + 31.32 );
	return fract( ( p.x + p.y ) * p.z );
}
// 3D value noise, smoothly interpolated: [0, 1).
highp float vnoise( highp vec3 p ) {
	highp vec3 i = floor( p );
	highp vec3 u = fract( p );
	u = u * u * ( 3.0 - 2.0 * u );
	float a = mix( rockHash( i ), rockHash( i + vec3( 1.0, 0.0, 0.0 ) ), u.x );
	float b = mix( rockHash( i + vec3( 0.0, 1.0, 0.0 ) ), rockHash( i + vec3( 1.0, 1.0, 0.0 ) ), u.x );
	float c = mix( rockHash( i + vec3( 0.0, 0.0, 1.0 ) ), rockHash( i + vec3( 1.0, 0.0, 1.0 ) ), u.x );
	float d = mix( rockHash( i + vec3( 0.0, 1.0, 1.0 ) ), rockHash( i + vec3( 1.0, 1.0, 1.0 ) ), u.x );
	return mix( mix( a, b, u.y ), mix( c, d, u.y ), u.z );
}
`;

// Branch-free throughout, so every fwidth() is in uniform control flow.
// Written from a table (ROCK_SHADE, or ROCK_DAY_SHADE on a clear Gorge day).
const colourGlsl = (S, wet = '') => /* glsl */`
	{
		highp vec3 rw = vRockW;
		vec3 rn = normalize( vRockN );
		float rwall = 1.0 - smoothstep( ${f(S.wallLo)}, ${f(S.wallHi)}, abs( rn.y ) );
		// bedding: which cell, where its line lies, whether it has one
		float rwav = vnoise( rw * vec3( ${f(S.bedFreq)}, 0.0, ${f(S.bedFreq)} ) );
		float rbed = ( rw.y + ${f(S.bedWaver)} * rwav ) / ${f(S.bedStep)};
		float rcell = floor( rbed );
		float rh1 = rockHash( vec3( rcell, 17.0, 3.0 ) );
		float rh2 = rockHash( vec3( rcell, 5.0, 29.0 ) );
		float rd = fract( rbed ) - mix( ${f(S.bedPosLo)}, ${f(S.bedPosHi)}, rh1 );
		float rhas = step( ${f(S.bedSkip)}, rh2 );
		// broken along its length: a soft triangle wave of the slow noise, offset per cell
		float rtri = abs( fract( rwav * ${f(S.bedBreaks)} + rh2 * 7.0 ) - 0.5 ) * 2.0;
		float rbrk = smoothstep( ${f(S.bedBreakLo)}, ${f(S.bedBreakHi)}, rtri );
		// far off, where a line is thinner than a pixel, the lines fade out (no moire)
		float rbedOn = rwall * rhas * rbrk * ( 1.0 - smoothstep( ${f(S.bedFadeLo)}, ${f(S.bedFadeHi)}, fwidth( rbed ) ) );
		float rline = 1.0 - smoothstep( 0.0, ${f(S.bedWidth)}, abs( rd ) );
		float rshade = 1.0 - ${f(S.bedDark)} * rbedOn * rline * step( 0.0, rd )
			+ ${f(S.bedLip)} * rbedOn * rline * ( 1.0 - step( 0.0, rd ) );
		// grain, settling to its mean far off
		highp vec3 rgp = rw * vec3( ${f(S.grainFreq)}, ${f(S.grainFreq * 2.4)}, ${f(S.grainFreq)} );
		float rnear = smoothstep( ${f(S.nearLo)}, ${f(S.nearHi)}, distance( rw, cameraPosition ) );
		float rgOn = 1.0 - smoothstep( ${f(S.grainFadeLo)}, ${f(S.grainFadeHi)}, length( fwidth( rgp ) ) );
		rshade *= ${f(S.grainBase)} + ${f(S.grainAmp)} * ( 0.5 + mix( 1.35, 1.0, rnear ) * ( mix( 0.5, vnoise( rgp ), rgOn ) - 0.5 ) );
		rshade *= 1.0 - ${f(S.overhang)} * clamp( - rn.y, 0.0, 1.0 );
		// strata: under this cell's line, the band below; over it, this cell's
		float rband = rcell - step( rd, 0.0 );
		float rs1 = rockHash( vec3( rband, 41.0, 7.0 ) );
		float rs2 = rockHash( vec3( rband, 13.0, 61.0 ) );
		vec3 rhue = mix( mix( ${v3(S.strataRust)}, ${v3(S.strataCream)}, step( 0.34, rs1 ) ), ${v3(S.strataOchre)}, step( 0.67, rs1 ) );
		rhue *= 1.0 + ${f(S.strataLevel)} * ( 2.0 * rs2 - 1.0 );
${S.strataNear ? `		rhue = max( mix( ${v3(strataMean(S))}, rhue, 1.0 + ${f(S.strataNear)} * ( 1.0 - smoothstep( ${f(S.strataNearLo)}, ${f(S.strataNearHi)}, distance( rw, cameraPosition ) ) ) ), vec3( 0.0 ) );
` : ''}		// far off the bands settle to their mean hue (no moire, no hue shift)
		float rsOn = 1.0 - smoothstep( ${f(S.strataFadeLo)}, ${f(S.strataFadeHi)}, fwidth( rbed ) );
		diffuseColor.rgb *= rshade * mix( vec3( 1.0 ), mix( ${v3(strataMean(S))}, rhue, rsOn ), rwall );
${wet}	}
`;
const COLOUR = colourGlsl(ROCK_SHADE);
const DAY_COLOUR = colourGlsl(ROCK_DAY_SHADE);
const WET = wetGlsl(ROCK_WET);
const WET_COLOUR = colourGlsl(ROCK_SHADE, WET);
const WET_DAY_COLOUR = colourGlsl(ROCK_DAY_SHADE, WET);

const FLUTES = /* glsl */`
	{
		highp vec3 rw = vRockW;
		vec3 rn = normalize( vRockN );
		float rwall = 1.0 - smoothstep( ${f(S.wallLo)}, ${f(S.wallHi)}, abs( rn.y ) );
		vec3 rt = vec3( - rn.z, 0.0, rn.x );
		float rl = length( rt );
		rt /= max( rl, 1e-4 );
		// Along the wall: the Gorge's walls run along x or z, so the
		// distance along is w.x or w.z (blended at a corner). dot(w, t)
		// would ring like wood grain where the smooth normal turns.
		float rax = abs( rn.x ) / max( abs( rn.x ) + abs( rn.z ), 1e-4 );
		float ralong = mix( rw.x, rw.z, smoothstep( 0.3, 0.7, rax ) );
		float rfn = vnoise( rw * ${v3(S.fluteFreq)} );
		float rphase = ralong * ${f(6.2832 / S.fluteStep)} + ${f(S.fluteWarp)} * rfn;
		// deep in some reaches, smooth in others; faded where a flute is only a few pixels wide
		float rnear = smoothstep( ${f(S.nearLo)}, ${f(S.nearHi)}, distance( rw, cameraPosition ) );
		float rtilt = ${f(S.fluteTilt)} * rwall * step( 1e-4, rl ) * mix( 0.35, 1.0, rnear )
			* smoothstep( ${f(S.fluteDeepLo)}, ${f(S.fluteDeepHi)}, rfn )
			* ( 1.0 - smoothstep( ${f(S.fluteFadeLo)}, ${f(S.fluteFadeHi)}, fwidth( rphase ) ) );
		normal = normalize( normal + ( viewMatrix * vec4( rt * ( rtilt * cos( rphase ) ), 0.0 ) ).xyz );
	}
`;

const VERTEX = /* glsl */`
	vRockW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
	vRockN = normalize( mat3( modelMatrix ) * objectNormal );
`;

// Everything the patch adds to the fragment shader (exported for the tests).
export const ROCK_FRAGMENT = PARS + COLOUR + FLUTES;
export const ROCK_DAY_FRAGMENT = PARS + DAY_COLOUR + FLUTES;
export const ROCK_WET_FRAGMENT = PARS + WET_COLOUR + FLUTES;

// Marks a built rock's patched materials as wet (before they compile). The low
// tiers draw no streaks.
export function wetRock(
  /** @type {import('three').Object3D} */ rock,
  /** @type {string | { name?: string } | undefined} */ quality,
) {
  if ((typeof quality === 'string' ? quality : quality?.name) === 'low') return;
  rock.traverse((o) => {
    for (const m of [/** @type {import('three').Mesh} */ (o).material ?? []].flat()) m.userData.rockWet = true;
  });
}

const inject = (src, anchor, code) => {
  if (!src.includes(anchor)) throw new Error(`rockshade: no ${anchor} in the shader`);
  return src.replace(anchor, `${anchor}\n${code}`);
};

// Note: mergeprops' material key ignores this patch, so two meshes whose
// materials differ only in `flutes` must not share material parameters (or
// the merge folds them together); give such a mesh userData.noMerge.
export function patchRockMaterial(material, /** @type {{ flutes?: boolean }} */ { flutes = true } = {}) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = function onBeforeCompile(shader, renderer) {
    if (typeof prev === 'function') prev.call(this, shader, renderer);
    let vs = inject(shader.vertexShader, '#include <common>', 'varying vec3 vRockW;\nvarying vec3 vRockN;');
    vs = vs.includes('#include <worldpos_vertex>')
      ? inject(vs, '#include <worldpos_vertex>', VERTEX)
      : inject(vs, '#include <project_vertex>', VERTEX);
    shader.vertexShader = vs;
    let fs = inject(shader.fragmentShader, '#include <common>', PARS);
    const { rockDay, rockWet } = (this ?? material).userData ?? {};
    const colour = rockWet ? (rockDay ? WET_DAY_COLOUR : WET_COLOUR) : (rockDay ? DAY_COLOUR : COLOUR);
    fs = inject(fs, '#include <color_fragment>', colour);
    if (flutes) fs = inject(fs, '#include <normal_fragment_maps>', FLUTES);
    shader.fragmentShader = fs;
  };
  // Combine an earlier key set on this material (not three's default, which
  // is the onBeforeCompile source).
  const prevKey = Object.prototype.hasOwnProperty.call(material, 'customProgramCacheKey')
    ? material.customProgramCacheKey.bind(material) : null;
  material.customProgramCacheKey = function programKey() {
    return (prevKey?.() ?? '') + 'gorge-rock-v3' + (flutes ? '' : '-nf') + ((this ?? material).userData?.rockDay ? '-day' : '')
      + ((this ?? material).userData?.rockWet ? '-wet' : '');
  };
  return material;
}
