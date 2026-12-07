// The start window: a press opens that program's window (main.rs open_app, which then closes this window).
const invoke = (cmd, args) => window.__TAURI_INTERNALS__.invoke(cmd, args || {});
document.querySelectorAll('[data-app]').forEach(b => b.addEventListener('click', () => {
  b.disabled = true;
  invoke('open_app', { app: b.dataset.app }).catch(e => { b.disabled = false; alert(String(e)); });
}));
// A link from PENUM (PM's admin or invite link, a licence link of MEP/BIM) opens in its program inside the app: links clicked
// in LINE or e-mail go to the browser, whose data is not the app's.
const msg = document.getElementById('linkMsg');
document.getElementById('link').addEventListener('submit', e => {
  e.preventDefault();
  let u = null;
  try { u = new URL(document.getElementById('url').value.trim()); } catch (x) { /* not an address */ }
  const m = u && u.protocol === 'https:' && u.hostname === 'fongdabo.github.io' && /^\/penum\/(pm|mep|bim)\//.exec(u.pathname);
  if (!m) { msg.textContent = 'วางลิงก์ที่ขึ้นต้นด้วย https://fongdabo.github.io/penum/pm/ หรือ /mep/ หรือ /bim/'; return; }
  msg.textContent = 'กำลังเปิด…';
  invoke('open_app', { app: m[1], url: u.href }).catch(x => { msg.textContent = String(x); });
});
invoke('shell_info').then(i => { document.getElementById('ver').textContent = 'PENUM สำหรับ Windows รุ่น ' + i.version; }).catch(() => {});
const upd = document.getElementById('upd');
upd.addEventListener('click', async () => {
  upd.disabled = true; upd.textContent = 'กำลังตรวจ…';
  try { await invoke('check_update'); } catch (e) { /* main.rs already told the person */ }
  upd.disabled = false; upd.textContent = 'ตรวจหาเวอร์ชันใหม่';
});
document.addEventListener('keydown', e => { const k = { '1': 'pm', '2': 'mep', '3': 'bim' }[e.key]; if (k) document.querySelector(`[data-app="${k}"]`).click(); });
