// A fake W3C WebDriver server for test/soaksafari.test.js. Used in-process (startFake) and as a child
// process standing in for safaridriver (node fakewebdriver.mjs -p PORT; FAKE_WD_DISABLED=1 refuses sessions
// the way safaridriver does when remote automation is off).
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export function startFake({ port = 0, disabled = false } = {}) {
  const log = [];
  let session = null;
  const send = (res, status, value) => { res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify({ value })); };
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const json = body ? JSON.parse(body) : null;
      log.push({ method: req.method, path: req.url, body: json });
      const m = /^\/session\/([^/]+)(\/.*)?$/.exec(req.url);
      if (req.url === '/status' && req.method === 'GET') return send(res, 200, { ready: true, message: 'fake' });
      if (req.url === '/session' && req.method === 'POST') {
        if (disabled) return send(res, 500, { error: 'session not created', message: "Could not create a session: You must enable the 'Allow Remote Automation' option in Safari's Develop menu to control Safari via WebDriver." });
        session = 'sess-1';
        return send(res, 200, { sessionId: session, capabilities: { browserName: 'safari' } });
      }
      if (!m || m[1] !== session) return send(res, 404, { error: 'invalid session id', message: 'no such session' });
      const rest = m[2] ?? '';
      if (req.method === 'DELETE' && rest === '') { session = null; return send(res, 200, null); }
      if (rest === '/timeouts' || rest === '/url' && req.method === 'POST' || rest === '/window/rect') return send(res, 200, null);
      if (rest === '/url') return send(res, 200, 'http://127.0.0.1/whisker-walk/');
      if (rest === '/execute/sync') {
        if (json.args?.[0] === 'throw') return send(res, 500, { error: 'javascript error', message: 'boom' });
        if (json.args?.[0] === 'window.__soak ? 1 : 0') return send(res, 200, 1);
        return send(res, 200, json.args?.[0] === 'undefined' ? null : `ran:${json.args?.[0]}`);
      }
      if (rest === '/screenshot') return send(res, 200, Buffer.from('png-bytes').toString('base64'));
      return send(res, 404, { error: 'unknown command', message: rest });
    });
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({
    port: server.address().port, log, url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }),
  })));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const i = process.argv.indexOf('-p');
  await startFake({ port: Number(process.argv[i + 1]), disabled: process.env.FAKE_WD_DISABLED === '1' });
}
