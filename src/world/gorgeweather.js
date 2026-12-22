// The Gorge's weathered rock (beauty pass "rock and bark"): colour only, chained onto rockshade.js's patch
// the way rockwet.js is, so it adds no triangle, no draw call and no collider, and stays out of the start-up chunk.
// On the wall faces, per fragment in world space (so it wraps the form and stays put as the camera moves):
//   mottle     broad, slow, warm and cool blotches (about 3 m across), so the bands are not clean paint;
//   pits       honeycomb hollows (tafoni): dark inside with a pale lower lip, in clusters, a few soft beds' worth;
//   lichen     round crusts of pale grey-green and sulphur yellow, each with a darker rim, on the lit side;
//   foot moss  damp green patches on the walls that face away from the sun, low down.
// Still: nothing here reads a clock. Each fades out with distance (fwidth) so nothing shimmers. The low tiers draw none.
import { ROCK_SHADE } from './rockshade.js';

const f = (/** @type {number} */ x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const v3 = (/** @type {number[]} */ [a, b, c]) => `vec3( ${f(a)}, ${f(b)}, ${f(c)} )`;

export const ROCK_WEATHER = Object.freeze({
  mottleFreq: 0.3, // of the blotch noise, per metre
  mottleAmount: 0.2, // how far the value strays
  warm: [1.05, 1.0, 0.92], // the warm end of a blotch
  cool: [0.94, 0.97, 1.02], // the cool end
  pitCell: [1.1, 0.8], // metres along and up a pit's cell
  pitShare: 0.5,// of the cells in a cluster that hold a pit
  pitRadius: [0.34, 0.2], // metres along and up, half sizes
  pitClusterFreq: 0.22, // of the noise that gathers the pits into beds
  pitDark: 0.28, // how much darker the middle goes
  lichenCell: 0.9, // metres a lichen cell
  lichenShare: 0.6, // of the cells with a crust
  lichenRadiusLo: 0.05, // metres
  lichenRadiusHi: 0.18,
  lichenColours: [[0.92, 1.0, 0.72], [1.1, 1.05, 0.55], [0.98, 0.98, 0.9]], // grey-green, sulphur, pale grey: times the rock's own brightness
  lichenMix: 0.75,
  mossColour: [0.72, 0.9, 0.5],
  mossHeight: 1.1, // metres: moss is gone above this
  mossMix: 0.6,
  sun: [-0.84, 0.35, -0.56], // from rig.js SUN_POSITION, normalised: walls facing it are lit
  fadeLo: 0.08, // metres a pixel: a feature starts fading
  fadeHi: 0.3, // and is gone
});

/** @param {typeof ROCK_WEATHER} W */
const weatherGlsl = (W) => /* glsl */`
	{
		highp vec3 ww = vRockW;
		vec3 wn = normalize( vRockN );
		float wwall = 1.0 - smoothstep( ${f(ROCK_SHADE.wallLo)}, ${f(ROCK_SHADE.wallHi)}, abs( wn.y ) );
		float wx = ww.x + ww.z; // along the wall: the Gorge's walls run along x or z
		vec2 wuv = vec2( wx, ww.y );
		float wlit = smoothstep( -0.2, 0.5, dot( wn, ${v3(W.sun)} ) );
		// mottle: warm and cool blotches
		float wm = vnoise( ww * ${f(W.mottleFreq)} );
		diffuseColor.rgb *= mix( vec3( 1.0 ), mix( ${v3(W.cool)}, ${v3(W.warm)}, wm ), wwall );
		diffuseColor.rgb *= 1.0 + wwall * 0.02 + ${f(W.mottleAmount)} * wwall * ( wm - 0.5 ) * 2.0;
		// pits: one per cell where the cluster noise lets, ellipses darker inside with a lit lower lip
		vec2 wpc = wuv / vec2( ${f(W.pitCell[0])}, ${f(W.pitCell[1])} );
		vec2 wpi = floor( wpc );
		vec2 wpf = fract( wpc ) - 0.5;
		float wp1 = rockHash( vec3( wpi, 3.0 ) );
		float wp2 = rockHash( vec3( wpi, 59.0 ) );
		float wp3 = rockHash( vec3( wpi, 91.0 ) );
		float wcl = vnoise( ww * vec3( ${f(W.pitClusterFreq)}, ${f(W.pitClusterFreq * 2.5)}, ${f(W.pitClusterFreq)} ) );
		float wpOn = wwall * step( wp1, ${f(W.pitShare)} * smoothstep( 0.55, 0.8, wcl ) )
			* ( 1.0 - smoothstep( ${f(W.fadeLo * 0.5)}, ${f(W.fadeHi * 0.5)}, length( fwidth( wpc ) ) ) );
		vec2 wpd = ( wpf - ( vec2( wp2, wp3 ) - 0.5 ) * 0.3 ) / vec2( ${f(W.pitRadius[0] / W.pitCell[0])}, ${f(W.pitRadius[1] / W.pitCell[1])} ) * ( 0.9 + 0.7 * wp2 );
		float wpr = length( wpd );
		float wpit = wpOn * ( 1.0 - smoothstep( 0.55, 1.0, wpr ) );
		float wlip = wpOn * smoothstep( 0.8, 1.0, wpr ) * ( 1.0 - smoothstep( 1.0, 1.35, wpr ) ) * step( wpd.y, 0.0 );
		diffuseColor.rgb *= 1.0 - ${f(W.pitDark)} * wpit * ( 0.65 + 0.35 * clamp( wpd.y + 0.5, 0.0, 1.0 ) );
		diffuseColor.rgb *= 1.0 + 0.2 * wlip;
		// lichen: one jittered round crust a cell, edge wobbled by noise, rim darker, middle paler
		vec2 wlc = wuv / ${f(W.lichenCell)};
		vec2 wli = floor( wlc );
		float wl1 = rockHash( vec3( wli, 7.0 ) );
		float wl2 = rockHash( vec3( wli, 23.0 ) );
		float wl3 = rockHash( vec3( wli, 41.0 ) );
		float wl4 = rockHash( vec3( wli, 77.0 ) );
		float wlr = mix( ${f(W.lichenRadiusLo)}, ${f(W.lichenRadiusHi)}, wl4 ) / ${f(W.lichenCell)};
		vec2 wld = fract( wlc ) - vec2( 0.5 ) - ( vec2( wl2, wl3 ) - 0.5 ) * ( 1.0 - 2.0 * wlr );
		float wldist = length( wld ) / wlr + 0.7 * ( vnoise( ww * 7.0 ) - 0.5 );
		float wlOn = wwall * step( wl1, ${f(W.lichenShare)} * smoothstep( 0.4, 0.6, vnoise( ww * 0.35 + 9.0 ) ) ) * ( 0.35 + 0.65 * wlit )
			* ( 1.0 - smoothstep( ${f(W.fadeLo)}, ${f(W.fadeHi)}, length( fwidth( wlc ) ) * ${f(W.lichenCell)} ) );
		float wcrust = wlOn * ( 1.0 - smoothstep( 0.82, 1.0, wldist ) );
		float wrim = wlOn * smoothstep( 0.6, 0.85, wldist ) * ( 1.0 - smoothstep( 0.9, 1.1, wldist ) );
		vec3 wlcol = mix( mix( ${v3(W.lichenColours[0])}, ${v3(W.lichenColours[1])}, step( 0.33, wl3 ) ), ${v3(W.lichenColours[2])}, step( 0.66, wl3 ) );
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.34 ) ) ) * wlcol * ( 1.12 - 0.25 * wldist ), ${f(W.lichenMix)} * wcrust );
		diffuseColor.rgb *= 1.0 - 0.28 * wrim;
		// foot moss: low, patchy, on the shaded walls
		float wmo = vnoise( ww * vec3( 1.4, 2.2, 1.4 ) );
		float wmh = ( 1.0 - smoothstep( 0.2, ${f(W.mossHeight)}, ww.y + 0.5 * ( wmo - 0.5 ) ) );
		float wmoss = wwall * ( 1.0 - wlit ) * wmh * smoothstep( 0.45, 0.65, wmo )
			* ( 1.0 - smoothstep( ${f(W.fadeLo)}, ${f(W.fadeHi)}, length( fwidth( ww ) ) ) );
		diffuseColor.rgb *= mix( vec3( 1.0 ), ${v3(W.mossColour)} * ( 0.9 + 0.3 * wmo ), ${f(W.mossMix)} * wmoss );
	}
`;

export const ROCK_WEATHER_FRAGMENT = weatherGlsl(ROCK_WEATHER);

const ANCHOR = '#include <color_fragment>';

function weather(/** @type {import('three').Material} */ material) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = function onBeforeCompile(shader, renderer) {
    prev.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(ANCHOR, `${ANCHOR}\n${ROCK_WEATHER_FRAGMENT}`);
  };
  // No new cache key: wetRock's "-wet" already means the high tier's program, and both always go on together.
}

// Weathers a built rock's patched materials (before they compile). The low tiers draw none.
export function weatherRock(
  /** @type {import('three').Object3D} */ rock,
  /** @type {string | { name?: string } | undefined} */ quality,
) {
  if ((typeof quality === 'string' ? quality : quality?.name) === 'low') return;
  rock.traverse((o) => {
    for (const m of [/** @type {import('three').Mesh} */ (o).material ?? []].flat()) weather(m);
  });
}
