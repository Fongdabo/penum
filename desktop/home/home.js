// The start window: a press opens that program's window (main.rs open_app, which then closes this window).
const invoke = (cmd, args) => window.__TAURI_INTERNALS__.invoke(cmd, args || {});
document.querySelectorAll('[data-app]').forEach(b => b.addEventListener('click', () => {
  b.disabled = true;
  invoke('open_app', { app: b.dataset.app }).catch(e => { b.disabled = false; alert(String(e)); });
}));
invoke('shell_info').then(i => { document.getElementById('ver').textContent = 'PENUM สำหรับ Windows รุ่น ' + i.version; }).catch(() => {});
const upd = document.getElementById('upd');
upd.addEventListener('click', async () => {
  upd.disabled = true; upd.textContent = 'กำลังตรวจ…';
  try { await invoke('check_update'); } catch (e) { /* main.rs already told the person */ }
  upd.disabled = false; upd.textContent = 'ตรวจหาเวอร์ชันใหม่';
});
document.addEventListener('keydown', e => { const k = { '1': 'pm', '2': 'mep', '3': 'bim' }[e.key]; if (k) document.querySelector(`[data-app="${k}"]`).click(); });
