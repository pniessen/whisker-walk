// The kitten that arrives with the player's cat on the loading screen (flat and 3-D) wears a coat that goes with hers: her own coat,
// lightened; or, when hers is dark (it would vanish into the navy next to her), the logo's cream tabby. Pure colours, no drawing.

export const CREAM_KIT = Object.freeze({ base: '#f1e0c2', belly: '#f8f1de', stripe: '#d8bd8f', eye: '#2c3e2c' });

/** Is this coat dark enough to vanish into the navy? (perceived brightness, 0 to 1) @param {string} hex '#rrggbb' */
export function isDark(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.28;
}

/** @param {string} hex '#rrggbb' @param {number} k how far toward white, 0 to 1 */
function lighten(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (/** @type {number} */ shift) => Math.round(((n >> shift) & 255) + (255 - ((n >> shift) & 255)) * k);
  return '#' + ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0');
}

/** The kitten's coat for hers: lightened, with the stripes a little lighter too; the cream tabby when hers is dark. @param {{ base: string, belly: string, stripe: string, eye: string }} coat @returns {{ base: string, belly: string, stripe: string, eye: string }} */
export function kittenCoat(coat) {
  if (isDark(coat.base)) return { ...CREAM_KIT };
  return { base: lighten(coat.base, 0.4), belly: lighten(coat.belly, 0.5), stripe: lighten(coat.stripe, 0.2), eye: coat.eye };
}
