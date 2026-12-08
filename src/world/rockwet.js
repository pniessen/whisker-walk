// The Gorge's wet seep streaks (beauty GRG-1): dark, soft-edged, threaded
// runs down the rock walls, each drying out downwards, with a faint pale
// shine. Still. Colour only, chained onto rockshade.js's patch, and kept out of
// that file so only the Gorge's own chunk carries it.
import { ROCK_SHADE } from './rockshade.js';

const f = (/** @type {number} */ x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const v3 = (/** @type {number[]} */ [a, b, c]) => `vec3( ${f(a)}, ${f(b)}, ${f(c)} )`;

// The wall is cut into columns `column` wide along x + z (continuous round
// every corner, no normals needed) and each column into drops `drop` high, shifted per column so the heads never line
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

// A block of its own: it reads the rock patch's varyings and calls its rockHash.
/** @param {typeof ROCK_WET} W */
const wetGlsl = (W) => /* glsl */`
	{
		highp vec3 rw = vRockW;
		float rwall = 1.0 - smoothstep( ${f(ROCK_SHADE.wallLo)}, ${f(ROCK_SHADE.wallHi)}, abs( normalize( vRockN ).y ) );
		// wet streaks: this column, the cell up it, and the streak in that cell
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
	}
`;

export const ROCK_WET_FRAGMENT = wetGlsl(ROCK_WET);

const ANCHOR = '#include <color_fragment>';

function wet(/** @type {import('three').Material} */ material) {
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = function onBeforeCompile(shader, renderer) {
    prev.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(ANCHOR, `${ANCHOR}\n${ROCK_WET_FRAGMENT}`);
  };
  material.customProgramCacheKey = () => `${prevKey()}-wet`;
}

// Wets a built rock's patched materials (before they compile). The low tiers
// draw no streaks.
export function wetRock(
  /** @type {import('three').Object3D} */ rock,
  /** @type {string | { name?: string } | undefined} */ quality,
) {
  if ((typeof quality === 'string' ? quality : quality?.name) === 'low') return;
  rock.traverse((o) => {
    for (const m of [/** @type {import('three').Mesh} */ (o).material ?? []].flat()) wet(m);
  });
}
