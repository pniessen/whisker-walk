// A random id in the standard UUID v4 form. crypto.randomUUID exists only on a secure page (https or localhost): a page
// served over plain http on a home network (the family edition from a Mac on the Wi-Fi) has no randomUUID, and the game
// would stop at its first id. getRandomValues needs no secure context (randomindex.js), so the id is made from it there;
// Math.random only where `crypto` is missing entirely.
export function newUuid(cryptoLike = globalThis.crypto) {
  if (cryptoLike && typeof cryptoLike.randomUUID === 'function') return cryptoLike.randomUUID();
  const b = new Uint8Array(16);
  if (cryptoLike && typeof cryptoLike.getRandomValues === 'function') cryptoLike.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // the RFC 4122 variant
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
