// PENUM for Windows: added to every page of the PENUM site the app shows, before the page's own scripts (main.rs,
// initialization_script). __VERSION__ and __PROGRAM__ are filled in by main.rs.
(() => {
  if (window.__penumShell || location.hostname !== 'fongdabo.github.io') return;
  const invoke = (cmd, args) => {
    try { return Promise.resolve(window.__TAURI_INTERNALS__.invoke(cmd, args || {})); } catch (e) { return Promise.reject(e); }
  };
  // what the site may read to know it runs inside the app (shared/update.js shows the app's version and its update check)
  const shell = { kind: 'windows', version: '__VERSION__', program: '__PROGRAM__', link: 'checking' };
  window.__penumShell = shell;

  // When the page cannot reach the app (it always should), it says so on the page instead of doing nothing.
  const notice = (text, err) => {
    console.error('PENUM for Windows:', text, err);
    const show = () => {
      let box = document.getElementById('penum-shell-notice');
      if (!box) {
        box = document.createElement('div');
        box.id = 'penum-shell-notice';
        box.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483647;max-width:520px;padding:10px 14px;border-radius:10px;'
          + 'background:#7A1F1F;color:#fff;font:14px/1.5 Sarabun,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25);cursor:pointer';
        box.title = 'ปิด';
        box.onclick = () => box.remove();
        document.body.appendChild(box);
      }
      box.textContent = 'PENUM: ' + text + (err ? ' (' + String(err && err.message || err) + ')' : '');
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show, { once: true });
  };

  // A program opens another in that program's own window: goApp() does window.open('', 'penum-bim') and then sets the
  // window's address if it is still blank; the window the app opens (or brings forward) stands in for it.
  const open0 = window.open;
  window.open = function (url, name) {
    const m = typeof name === 'string' && /^penum-(pm|mep|bim)$/.exec(name);
    if (!m) return open0.apply(this, arguments);
    const app = m[1], abs = u => (u ? new URL(u, location.href).href : null);
    let href = abs(url) || new URL('../' + app + '/', location.href).href;
    // without the app the program opens in this window, as goApp() does when no new window can be had
    const failed = e => { notice('เปิดอีกโปรแกรมในหน้าต่างของมันไม่ได้ จึงเปิดในหน้าต่างนี้', e); location.href = href; };
    invoke('open_app', { app, url: abs(url) }).catch(failed);
    const go = u => { href = abs(u); invoke('open_app', { app, url: href }).catch(failed); };
    return {
      name, closed: false, opener: window,
      focus() { invoke('open_app', { app, url: null }).catch(() => {}); },
      blur() {}, close() {}, postMessage() {},
      location: { get href() { return href; }, set href(u) { go(u); }, assign: go, replace: go, reload() {} },
    };
  };

  // Files the computer hands to this program (double-click a .penbim, Open with): window.launchQueue, the way an installed
  // web app gets them, so the page's own launchQueue.setConsumer(...) opens them.
  const waiting = [];
  let consumer = null;
  const deliver = () => {
    if (!consumer || !waiting.length) return;
    const files = waiting.splice(0).map(f => ({
      kind: 'file', name: f.name,
      getFile: () => invoke('read_file', { id: f.id }).then(b => new File([b], f.name),
        e => { notice('อ่านไฟล์ ' + f.name + ' ไม่ได้', e); throw e; }),
      isSameEntry: async () => false, queryPermission: async () => 'granted', requestPermission: async () => 'granted',
    }));
    try { consumer({ files, targetURL: location.href }); } catch (e) { console.error(e); }
  };
  const launchQueue = { setConsumer(fn) { consumer = typeof fn === 'function' ? fn : null; deliver(); } };
  try { Object.defineProperty(window, 'launchQueue', { value: launchQueue, configurable: true, writable: true }); }
  catch (e) { window.launchQueue = launchQueue; }
  shell.take = () => invoke('take_files').then(list => {
    shell.link = 'ok';
    if (list && list.length) { waiting.push(...list); deliver(); }
  }, e => { shell.link = String(e && e.message || e); notice('รับไฟล์ที่เปิดจากเครื่องไม่ได้', e); });

  shell.info = () => invoke('shell_info');
  shell.checkUpdate = () => invoke('check_update');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', shell.take, { once: true });
  else shell.take();
})();
