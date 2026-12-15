// Shared by pond.html, lanternpath.html and shelf.html: flat SVG sketches, not 3D renders.
window.__ready = true;
window.__shot = (name) => name;
window.C = { night: '#16213f', cream: '#fff1c9', moon: '#fff6dc', amber: '#f2a93b', rust: '#b5532a', grass: '#27402f', water: '#1d3358' };
window.stars = (n, w, h, seed = 7) => {
  let s = '';
  let r = seed;
  for (let i = 0; i < n; i++) {
    r = (r * 9301 + 49297) % 233280;
    const x = (r / 233280) * w;
    r = (r * 9301 + 49297) % 233280;
    const y = (r / 233280) * h * 0.55;
    s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (1 + (i % 3) * 0.6).toFixed(1) + '" fill="#fff6dc" opacity="' + (0.5 + (i % 4) * 0.12) + '"/>';
  }
  return s;
};
window.lantern = (x, y, s = 1, col = '#f2a93b') =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><line x1="0" y1="-30" x2="0" y2="-18" stroke="#6b4a2a" stroke-width="2"/>' +
  '<rect x="-7" y="-19" width="14" height="4" rx="2" fill="#7a5530"/><ellipse cx="0" cy="-4" rx="14" ry="16" fill="' + col + '"/>' +
  '<ellipse cx="0" cy="-4" rx="14" ry="16" fill="url(#glow)" opacity=".9"/><path d="M-9 -12 Q0 -4 -9 4 M9 -12 Q0 -4 9 4" stroke="#00000022" stroke-width="1.4" fill="none"/>' +
  '<rect x="-6" y="11" width="12" height="3" rx="1.5" fill="#7a5530"/></g>';
window.cat = (x, y, s = 1, up = true) =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#0b1026"><ellipse cx="0" cy="0" rx="26" ry="20"/>' +
  '<circle cx="' + (up ? 6 : 14) + '" cy="' + (up ? -26 : -14) + '" r="13"/>' +
  '<path d="M' + (up ? -4 : 4) + ' ' + (up ? -36 : -24) + ' l4 -12 l6 10 z M' + (up ? 10 : 18) + ' ' + (up ? -36 : -24) + ' l6 -12 l4 12 z"/>' +
  '<path d="M-24 6 q-26 4 -24 -22" stroke="#0b1026" stroke-width="7" fill="none" stroke-linecap="round"/></g>';
window.defs =
  '<defs><radialGradient id="glow"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#f2a93b" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="halo"><stop offset="0" stop-color="#fff6dc" stop-opacity=".55"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient></defs>';
