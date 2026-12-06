// PENUM for Windows: added to every page of the PENUM site the app shows, before the page's own scripts (main.rs,
// initialization_script). __VERSION__ and __PROGRAM__ are filled in by main.rs.
(() => {
  if (window.__penumShell || location.hostname !== 'fongdabo.github.io') return;
  const invoke = (cmd, args) => window.__TAURI_INTERNALS__.invoke(cmd, args || {});
  // what the site may read to know it runs inside the app (shared/update.js shows the app's version and its update check)
  const shell = { kind: 'windows', version: '__VERSION__', program: '__PROGRAM__' };
  window.__penumShell = shell;

  // A program opens another in that program's own window: goApp() does window.open('', 'penum-bim') and then sets the
  // window's address if it is still blank; the window the app opens (or brings forward) stands in for it.
  const open0 = window.open;
  window.open = function (url, name) {
    const m = typeof name === 'string' && /^penum-(pm|mep|bim)$/.exec(name);
    if (!m) return open0.apply(this, arguments);
    const app = m[1], abs = u => (u ? new URL(u, location.href).href : null);
    let href = abs(url) || new URL('../' + app + '/', location.href).href;
    invoke('open_app', { app, url: abs(url) }).catch(e => console.warn('PENUM open_app', e));
    const go = u => { href = abs(u); invoke('open_app', { app, url: href }).catch(() => {}); };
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
      getFile: async () => new File([await invoke('read_file', { id: f.id })], f.name),
      isSameEntry: async () => false, queryPermission: async () => 'granted', requestPermission: async () => 'granted',
    }));
    try { consumer({ files, targetURL: location.href }); } catch (e) { console.error(e); }
  };
  const launchQueue = { setConsumer(fn) { consumer = typeof fn === 'function' ? fn : null; deliver(); } };
  try { Object.defineProperty(window, 'launchQueue', { value: launchQueue, configurable: true, writable: true }); }
  catch (e) { window.launchQueue = launchQueue; }
  shell.take = () => invoke('take_files').then(list => { if (list && list.length) { waiting.push(...list); deliver(); } }).catch(() => {});

  shell.info = () => invoke('shell_info');
  shell.checkUpdate = () => invoke('check_update');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', shell.take, { once: true });
  else shell.take();
})();
