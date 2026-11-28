// Bot module: the in-page network guard. fetch, XMLHttpRequest and WebSocket to any host other than the
// soak server are refused and recorded in window.__soakM.net.blocked (host -> first url). The driver reads
// that list and reports each host once as external-request; it keys by host, the same key as the CDP
// Fetch guard in scripts/soak.mjs, so a host caught by both is one record, not two. This guard does not
// raise a bot event itself (the CDP guard never sees a request this one refused).
(window.__soakM = window.__soakM || {});
(window.__soakMods = window.__soakMods || []).push(function (ctx) {
  const M = window.__soakM;
  const net = (M.net = { blocked: {}, count: 0 });
  const here = location.host;
  const stub = ctx && ctx.cfg && ctx.cfg.stubPort ? '127.0.0.1:' + ctx.cfg.stubPort : null; // the local stub cloud (F8), nothing else
  function check(input) {
    let u;
    try { u = new URL(String(input && input.url !== undefined ? input.url : input), location.href); } catch (e) { return true; }
    if (/^(data:|blob:|about:)$/.test(u.protocol)) return true;
    if (u.host === here || (stub && u.host === stub)) return true;
    net.count += 1;
    if (!net.blocked[u.host]) net.blocked[u.host] = u.href.split('?')[0].slice(0, 200);
    return false;
  }
  M.netCheck = check;
  if (typeof window.fetch === 'function') {
    const realFetch = window.fetch;
    window.fetch = function (input, init) {
      if (!check(input)) return Promise.reject(new TypeError('soak: external request blocked'));
      return realFetch.apply(this, arguments);
    };
  }
  if (window.XMLHttpRequest) {
    const proto = XMLHttpRequest.prototype;
    const realOpen = proto.open;
    proto.open = function (method, url) {
      const args = Array.prototype.slice.call(arguments);
      if (!check(url)) args[1] = 'data:,soak-blocked';
      return realOpen.apply(this, args);
    };
  }
  if (window.WebSocket) {
    const RealWS = window.WebSocket;
    const Guarded = new Proxy(RealWS, {
      construct(target, args) {
        if (!check(args[0])) throw new DOMException('soak: external WebSocket blocked', 'SecurityError');
        return Reflect.construct(target, args);
      },
    });
    window.WebSocket = Guarded;
  }
});
