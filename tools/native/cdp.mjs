// Runs a script in a page of Chrome on the Android emulator, through Chrome's DevTools (android-smoke.sh forwards
// localabstract:chrome_devtools_remote to the port). Prints what the script returns, as JSON.
// Usage: node cdp.mjs <port> <address the page starts with> <script>     (Node 18+, nothing to install)
import http from 'node:http';
import crypto from 'node:crypto';

const [port, prefix, script] = process.argv.slice(2);
const quit = (o, code) => { console.log(JSON.stringify(o)); process.exit(code); };
setTimeout(() => quit({ error: 'timeout' }, 3), 30000);

const pages = await new Promise((ok, no) => http.get({ host: '127.0.0.1', port, path: '/json' }, r => {
  let b = ''; r.on('data', d => { b += d; }); r.on('end', () => { try { ok(JSON.parse(b)); } catch (e) { no(e); } });
}).on('error', no)).catch(e => quit({ error: String(e) }, 2));
const page = pages.find(p => (p.type === 'page' || p.type === 'webview') && String(p.url).startsWith(prefix));
if (!page) quit({ error: 'no page', pages: pages.map(p => p.url) }, 2);

// a WebSocket of its own: Node 18/20 on the runner has none built in
const req = http.request({ host: '127.0.0.1', port, path: new URL(page.webSocketDebuggerUrl).pathname, headers: {
  Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': crypto.randomBytes(16).toString('base64'),
} });
req.on('error', e => quit({ error: String(e) }, 2));
req.on('upgrade', (res, sock) => {
  const send = obj => {
    const body = Buffer.from(JSON.stringify(obj)), mask = crypto.randomBytes(4);
    let head;
    if (body.length < 126) head = Buffer.from([0x81, 0x80 | body.length]);
    else { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 0x80 | 126; head.writeUInt16BE(body.length, 2); }
    for (let i = 0; i < body.length; i++) body[i] ^= mask[i % 4];
    sock.write(Buffer.concat([head, mask, body]));
  };
  let buf = Buffer.alloc(0), text = '';
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      let len = buf[1] & 127, at = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); at = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); at = 10; }
      if (buf.length < at + len) return;
      const fin = buf[0] & 0x80, op = buf[0] & 15, part = buf.subarray(at, at + len).toString();
      buf = buf.subarray(at + len);
      if (op === 1 || op === 0) text += part;
      if (!fin || (op !== 1 && op !== 0)) continue;
      const msg = JSON.parse(text); text = '';
      if (msg.id !== 1) continue;
      const r = msg.result && msg.result.result;
      if (msg.error || (msg.result && msg.result.exceptionDetails)) quit({ error: msg.error || msg.result.exceptionDetails.text, detail: r && r.description }, 1);
      quit({ url: page.url, value: r ? (r.value !== undefined ? r.value : r.description || null) : null }, 0);
    }
  });
  send({ id: 1, method: 'Runtime.evaluate', params: { expression: script, returnByValue: true, awaitPromise: true, userGesture: true } });
});
req.end();
