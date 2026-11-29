// กล่องรับเอกสาร (PM 4.99.93): send a ready-made document set (.penfiles) into a company's PENUM PM, where it waits until
// someone there presses รับเข้าแฟ้มเอกสาร (pm/src/989-project-inbox.js, server: tools/inbox-setup.sql).
//   node tools/inbox-send.mjs <box address | -> <file.penfiles> [--from "Claude"] [--note "…"] [--name "…"]
// <box address> is the PNBOX1-… the company's PM shows in เมนู › กล่องรับเอกสาร…; "-" reads it from $PENUM_INBOX.
// The address is only the box's public key: the set is sealed for it here (ECDH P-256 + AES-GCM), so the server and anyone
// else who has the address cannot read it. In this cloud container Node's fetch needs the proxy:
//   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node tools/inbox-send.mjs …
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { webcrypto as C } from 'node:crypto';

const SB = { url: process.env.PENUM_SB_URL || 'https://uejnlxwjqsadbnzdncvb.supabase.co', key: process.env.PENUM_SB_KEY || 'sb_publishable_0GTUfFnwBuWxjMw7yYULtQ_mhVVhcez' };
const PART = 2000000;
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i < 0 ? '' : args.splice(i, 2)[1] || ''; };
const from = opt('--from') || 'Claude', note = opt('--note'), name0 = opt('--name');
let [addr, file] = args;
if (addr === '-') addr = process.env.PENUM_INBOX || '';
if (!addr || !file) { console.error('usage: node tools/inbox-send.mjs <PNBOX1-… | -> <file.penfiles> [--from "…"] [--note "…"] [--name "…"]'); process.exit(1); }
const m = /^PNBOX1-([A-Za-z0-9_-]{87})$/.exec(String(addr).trim());
if (!m) { console.error('not a box address (PNBOX1-…):', addr); process.exit(1); }

const b64 = u => Buffer.from(u).toString('base64url'), unb64 = s => new Uint8Array(Buffer.from(s, 'base64url'));
async function rpc(fn, body) {
  const r = await fetch(SB.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const t = await r.text(); if (!r.ok) throw new Error(fn + ': ' + r.status + ' ' + t); return t ? JSON.parse(t) : null;
}

const body = JSON.parse(readFileSync(file, 'utf8'));
if (!body || body.fmt !== 'penum-pfiles' || !Array.isArray(body.docs)) { console.error('not a PENUM document set (.penfiles)'); process.exit(1); }

// the box: b = first 16 bytes of sha256(public key) in hex, as PM makes it
const raw = unb64(m[1]);
const b = Buffer.from(await C.subtle.digest('SHA-256', raw)).toString('hex').slice(0, 32);
const pub = await C.subtle.importKey('raw', raw, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
// a one-time key pair for this set; the AES key = sha256(ECDH ‖ our public key ‖ 'penum-inbox-v1')
const e = await C.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const epk = new Uint8Array(await C.subtle.exportKey('raw', e.publicKey));
const bits = new Uint8Array(await C.subtle.deriveBits({ name: 'ECDH', public: pub }, e.privateKey, 256));
const key = await C.subtle.importKey('raw', await C.subtle.digest('SHA-256', Buffer.concat([bits, epk, Buffer.from('penum-inbox-v1')])), 'AES-GCM', false, ['encrypt']);
const seal = async u => { const iv = C.getRandomValues(new Uint8Array(12)); return [b64(iv), b64(new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv }, key, u)))]; };

const nf = body.docs.reduce((s, d) => s + (d.files || []).length, 0);
const meta = { name: name0 || body.name || ('ชุดเอกสาร ' + (body.pjName || '')).trim(), kind: 'pfiles', pj: body.pj || '', pjName: body.pjName || '',
  docs: body.docs.length, files: nf, list: body.docs.map(d => String(d.name || '')), from, note, z: 1 };
const [miv, mct] = await seal(Buffer.from(JSON.stringify(meta)));
const [iv, ct] = await seal(gzipSync(Buffer.from(JSON.stringify({ fmt: 'penum-inbox', v: 1, kind: 'pfiles', body }))));
const parts = []; for (let i = 0; i < ct.length; i += PART) parts.push(ct.slice(i, i + PART));
if (parts.length > 40) { console.error('too big: at most 40 parts of 2 MB'); process.exit(1); }
const id = Buffer.from(C.getRandomValues(new Uint8Array(16))).toString('hex');

await rpc('pm_inbox_put', { p_b: b, p_id: id, p_epk: b64(epk), p_iv: iv, p_meta: miv + '.' + mct, p_n: parts.length, p_size: readFileSync(file).length });
for (let i = 0; i < parts.length; i++) {
  for (let t = 0; ; t++) {
    try { await rpc('pm_inbox_part_put', { p_b: b, p_id: id, p_i: i, p_ct: parts[i] }); break; }
    catch (err) { if (t >= 3) throw err; await new Promise(r => setTimeout(r, 1500 * (t + 1))); }
  }
  process.stdout.write(`part ${i + 1}/${parts.length}\r`);
}
console.log(`sent "${meta.name}" (${meta.docs} documents, ${nf} files, ${parts.length} parts) to box ${b.slice(0, 8)}…`);
