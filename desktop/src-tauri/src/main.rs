// PENUM for Windows: PENUM PM, PENUM MEP and PENUM BIM as programs on the computer.
//
// Each program is a window showing its page of the PENUM site (https://fongdabo.github.io/penum/<program>/), so a new
// version of a program reaches the computer by itself, as it does in a browser. The window runs on Edge's engine
// (WebView2): printing, saving files and folders, passkeys and the cloud behave as in Edge. What the app adds:
//  - one window per program, each its own taskbar button and icon (Start menu: PENUM PM, PENUM MEP, PENUM BIM);
//  - a file opened on the computer (double-click .penpm / .penmep / .penbim, or named on the command line) goes to its
//    program through window.launchQueue, as in a program installed from Edge (src/site.js);
//  - a program opening another (the PM / MEP / BIM buttons) opens or brings forward that program's window;
//  - links to other sites open in the computer's browser;
//  - a new version of the app itself (rare: only when desktop/ changes) is offered and installed by the updater.
// PENUM.exe with nothing after it opens the start window (desktop/home), which lists the three programs.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::HashMap;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Mutex;
use std::time::Duration;

use serde::Serialize;
use tauri::image::Image;
use tauri::webview::{NewWindowFeatures, NewWindowResponse};
use tauri::window::Color;
use tauri::{AppHandle, Manager, State, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Wry};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_updater::UpdaterExt;

const SITE: &str = "https://fongdabo.github.io/penum/";
const SITE_HOST: &str = "fongdabo.github.io";
const SITE_PATH: &str = "/penum/";
const HOME: &str = "home";
const SITE_JS: &str = include_str!("site.js");

struct Program {
    key: &'static str,
    name: &'static str,
    ext: &'static str,
    icon: &'static [u8],
    bg: (u8, u8, u8),
}

const PROGRAMS: [Program; 3] = [
    Program { key: "pm", name: "PENUM PM", ext: "penpm", icon: include_bytes!("../icons/pm.png"), bg: (0xF2, 0xF5, 0xF4) },
    Program { key: "mep", name: "PENUM MEP", ext: "penmep", icon: include_bytes!("../icons/mep.png"), bg: (0xF2, 0xF5, 0xF4) },
    Program { key: "bim", name: "PENUM BIM", ext: "penbim", icon: include_bytes!("../icons/bim.png"), bg: (0xEE, 0xF1, 0xF5) },
];
const MAIN_ICON: &[u8] = include_bytes!("../icons/icon.png");

fn program(key: &str) -> Option<&'static Program> {
    PROGRAMS.iter().find(|g| g.key == key)
}

/// Files handed to the programs: waiting until the program's page takes them, then readable by id.
#[derive(Default)]
struct Shell {
    waiting: Mutex<HashMap<String, Vec<HandedFile>>>,
    files: Mutex<HashMap<String, PathBuf>>,
    seq: AtomicU32,
}

#[derive(Clone, Serialize)]
struct HandedFile {
    id: String,
    name: String,
}

fn next(app: &AppHandle) -> u32 {
    app.state::<Shell>().seq.fetch_add(1, Ordering::Relaxed) + 1
}

/// A line in %LOCALAPPDATA%\io.github.fongdabo.penum\logs\penum.log, for finding out what happened on a computer.
fn log(app: &AppHandle, msg: impl AsRef<str>) {
    let Ok(dir) = app.path().app_log_dir() else { return };
    let _ = std::fs::create_dir_all(&dir);
    let file = dir.join("penum.log");
    if std::fs::metadata(&file).map(|m| m.len() > 1_000_000).unwrap_or(false) {
        let _ = std::fs::remove_file(&file);
    }
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(&file) {
        let t = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
        let _ = writeln!(f, "{t} {}", msg.as_ref());
    }
}

fn on_site(u: &Url) -> bool {
    u.scheme() == "https" && u.host_str() == Some(SITE_HOST) && u.path().starts_with(SITE_PATH)
}

/// The program a site address belongs to: /penum/bim/... is PENUM BIM.
fn program_of(u: &Url) -> Option<&'static Program> {
    if !on_site(u) {
        return None;
    }
    let rest = &u.path()[SITE_PATH.len()..];
    program(rest.split('/').next().unwrap_or(""))
}

fn show(w: &WebviewWindow) {
    let _ = w.unminimize();
    let _ = w.show();
    let _ = w.set_focus();
}

/// What PENUM.exe was started with (or, from a second start, what the running app is handed).
/// `--app pm|mep|bim` opens that program; a file opens in its program; nothing opens the start window.
fn handle_args(app: &AppHandle, args: &[String], cwd: &Path) {
    log(app, format!("args {:?}", &args[1.min(args.len())..]));
    let mut want = None;
    let mut handed = false;
    let mut i = 1;
    while i < args.len() {
        let a = args[i].as_str();
        i += 1;
        if a == "--app" {
            want = args.get(i).and_then(|k| program(k));
            i += 1;
            continue;
        }
        if let Some(k) = a.strip_prefix("--app=") {
            want = program(k);
            continue;
        }
        if a.starts_with('-') {
            continue;
        }
        let p = PathBuf::from(a);
        let p = if p.is_absolute() { p } else { cwd.join(p) };
        if !p.is_file() {
            log(app, format!("not a file: {a}"));
            continue;
        }
        let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase();
        match PROGRAMS.iter().find(|g| g.ext == ext) {
            Some(g) => {
                hand_file(app, g, &p);
                handed = true;
            }
            None => log(app, format!("no program opens {}", p.display())),
        }
    }
    if let Some(g) = want {
        open_program(app, g, None);
    } else if !handed {
        open_home(app);
    }
}

fn hand_file(app: &AppHandle, g: &'static Program, path: &Path) {
    let shell = app.state::<Shell>();
    let id = format!("f{}", next(app));
    let name = path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    shell.files.lock().unwrap().insert(id.clone(), path.to_path_buf());
    shell.waiting.lock().unwrap().entry(g.key.to_string()).or_default().push(HandedFile { id, name });
    log(app, format!("{} is handed {}", g.key, path.display()));
    match app.get_webview_window(g.key) {
        Some(w) => {
            show(&w);
            let _ = w.eval("window.__penumShell&&window.__penumShell.take()");
        }
        None => open_program(app, g, None),
    }
}

fn site_script(app: &AppHandle, key: &str) -> String {
    SITE_JS.replace("__VERSION__", &app.package_info().version.to_string()).replace("__PROGRAM__", key)
}

/// Opens a program's window, or brings it forward; `url` (a page of that program) is loaded unless it is already there.
fn open_program(app: &AppHandle, g: &'static Program, url: Option<Url>) {
    if let Some(w) = app.get_webview_window(g.key) {
        if let Some(u) = url {
            let there = w.url().map(|c| c.path() == u.path() && u.query().is_none() && u.fragment().is_none()).unwrap_or(false);
            if !there {
                let _ = w.navigate(u);
            }
        }
        show(&w);
        return;
    }
    let start = url.unwrap_or_else(|| Url::parse(&format!("{SITE}{}/", g.key)).expect("site address"));
    let mut b = program_window(app, g.key, WebviewUrl::External(start))
        .title(g.name)
        .inner_size(1360.0, 860.0)
        .min_inner_size(760.0, 520.0)
        .center()
        .background_color(Color(g.bg.0, g.bg.1, g.bg.2, 255))
        .visible(false);
    if let Ok(icon) = Image::from_bytes(g.icon) {
        b = match b.icon(icon) {
            Ok(b) => b,
            Err(e) => {
                log(app, format!("icon: {e}"));
                return;
            }
        };
    }
    match b.build() {
        Ok(w) => ready(app, w, Some(g)),
        Err(e) => log(app, format!("{} window: {e}", g.key)),
    }
}

/// Only for trying the app out (tools/native/windows-smoke.ps1): with PENUM_DEVTOOLS_PORT set, every page can be looked
/// into through that DevTools port. Nobody using the app has it set, and then the pages have no DevTools at all.
fn devtools(b: WebviewWindowBuilder<'_, Wry, AppHandle>) -> WebviewWindowBuilder<'_, Wry, AppHandle> {
    match std::env::var("PENUM_DEVTOOLS_PORT").ok().and_then(|p| p.parse::<u16>().ok()) {
        // every window shares one browser, so all of them get the same arguments (wry's own ones and the port)
        Some(port) => b.devtools(true).additional_browser_args(&format!(
            "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --remote-debugging-port={port}"
        )),
        None => b.devtools(false),
    }
}

/// The parts every window showing a page of the site shares: its own script, where its links and new windows go.
fn program_window<'a>(app: &'a AppHandle, label: &'a str, url: WebviewUrl) -> WebviewWindowBuilder<'a, Wry, AppHandle> {
    let key: &'static str = program(label).map(|g| g.key).unwrap_or_else(|| {
        // a pop-up window: it belongs to the program that opened it ("popup-<n>-<program>")
        PROGRAMS.iter().find(|g| label.ends_with(&format!("-{}", g.key))).map(|g| g.key).unwrap_or("pm")
    });
    let (nav, pop) = (app.clone(), app.clone());
    devtools(WebviewWindowBuilder::new(app, label, url))
        .initialization_script(site_script(app, key))
        .on_navigation(move |u| navigation(&nav, key, u))
        .on_new_window(move |u, features| new_window(&pop, key, u, features))
        .on_document_title_changed(|w, title| {
            let _ = w.set_title(if title.trim().is_empty() { "PENUM" } else { title.as_str() });
        })
}

/// Pages of the site stay in the window, except another program's pages, which go to that program's window.
/// Other sites open in the computer's browser.
fn navigation(app: &AppHandle, key: &'static str, u: &Url) -> bool {
    match u.scheme() {
        "about" | "blob" | "data" => true,
        "https" if u.host_str() == Some(SITE_HOST) => match program_of(u) {
            Some(g) if g.key != key => {
                let (app, u) = (app.clone(), u.clone());
                tauri::async_runtime::spawn(async move { open_program(&app, g, Some(u)) });
                false
            }
            _ => true,
        },
        "http" | "https" | "mailto" | "tel" => {
            let _ = app.opener().open_url(u.as_str(), None::<&str>);
            false
        }
        _ => false,
    }
}

/// window.open: a page of the site, a blank page to print or a file being shown opens in a window of the app;
/// another site opens in the computer's browser. (A program opening another is handled in site.js.)
fn new_window(app: &AppHandle, key: &'static str, u: Url, features: NewWindowFeatures) -> NewWindowResponse<Wry> {
    match u.scheme() {
        "about" | "blob" | "data" => {}
        "https" if u.host_str() == Some(SITE_HOST) => {}
        "http" | "https" | "mailto" | "tel" => {
            let _ = app.opener().open_url(u.as_str(), None::<&str>);
            return NewWindowResponse::Deny;
        }
        _ => return NewWindowResponse::Deny,
    }
    let label = format!("popup-{}-{key}", next(app));
    let g = program(key);
    let mut b = program_window(app, &label, WebviewUrl::External("about:blank".parse().expect("about:blank")))
        .window_features(features)
        .title(g.map(|g| g.name).unwrap_or("PENUM"));
    if let Some(icon) = g.and_then(|g| Image::from_bytes(g.icon).ok()) {
        if let Ok(with) = b.icon(icon) {
            b = with;
        } else {
            return NewWindowResponse::Deny;
        }
    }
    match b.build() {
        Ok(w) => {
            taskbar_identity(app, &w, g);
            NewWindowResponse::Create { window: w }
        }
        Err(e) => {
            log(app, format!("pop-up window: {e}"));
            NewWindowResponse::Deny
        }
    }
}

fn open_home(app: &AppHandle) {
    if let Some(w) = app.get_webview_window(HOME) {
        show(&w);
        return;
    }
    let nav = app.clone();
    let mut b = devtools(WebviewWindowBuilder::new(app, HOME, WebviewUrl::App("index.html".into())))
        .title("PENUM")
        .inner_size(900.0, 620.0)
        .min_inner_size(640.0, 480.0)
        .center()
        .background_color(Color(0xF2, 0xF5, 0xF4, 255))
        .visible(false)
        .on_navigation(move |u| {
            let local = matches!(u.scheme(), "tauri" | "about") || u.host_str() == Some("tauri.localhost");
            if !local && matches!(u.scheme(), "http" | "https") {
                let _ = nav.opener().open_url(u.as_str(), None::<&str>);
            }
            local
        });
    if let Ok(icon) = Image::from_bytes(MAIN_ICON) {
        if let Ok(with) = b.icon(icon) {
            b = with;
        } else {
            return;
        }
    }
    match b.build() {
        Ok(w) => ready(app, w, None),
        Err(e) => log(app, format!("start window: {e}")),
    }
}

/// A new window gets its taskbar identity before it is first shown (on the UI thread, where Windows wants it).
fn ready(app: &AppHandle, w: WebviewWindow, g: Option<&'static Program>) {
    let app2 = app.clone();
    let _ = app.run_on_main_thread(move || {
        taskbar_identity(&app2, &w, g);
        show(&w);
    });
}

/// Each program is its own taskbar button with its own icon (Windows groups windows by this id), and pinning a program's
/// window pins that program: PENUM.exe --app <program>. The Start menu shortcuts carry the same ids (nsis/hooks.nsh).
#[cfg(windows)]
fn taskbar_identity(app: &AppHandle, w: &WebviewWindow, g: Option<&'static Program>) {
    use windows::Win32::Storage::EnhancedStorage::{
        PKEY_AppUserModel_ID, PKEY_AppUserModel_RelaunchCommand, PKEY_AppUserModel_RelaunchDisplayNameResource,
        PKEY_AppUserModel_RelaunchIconResource,
    };
    use windows::Win32::System::Com::StructuredStorage::PROPVARIANT;
    use windows::Win32::UI::Shell::PropertiesSystem::{IPropertyStore, SHGetPropertyStoreForWindow};

    let Ok(hwnd) = w.hwnd() else { return };
    let Ok(exe) = std::env::current_exe() else { return };
    let base = app.config().identifier.clone();
    let (id, cmd, name, icon) = match g {
        Some(g) => {
            let ico = app.path().resource_dir().map(|d| d.join("icons").join(format!("{}.ico", g.key))).ok().filter(|p| p.is_file());
            (
                format!("{base}.{}", g.key),
                format!("\"{}\" --app {}", exe.display(), g.key),
                g.name.to_string(),
                ico.map(|p| format!("{},0", p.display())).unwrap_or_else(|| format!("{},0", exe.display())),
            )
        }
        None => (base, format!("\"{}\"", exe.display()), "PENUM".to_string(), format!("{},0", exe.display())),
    };
    unsafe {
        let Ok(store) = SHGetPropertyStoreForWindow::<IPropertyStore>(hwnd) else { return };
        let _ = store.SetValue(&PKEY_AppUserModel_RelaunchCommand, &PROPVARIANT::from(cmd.as_str()));
        let _ = store.SetValue(&PKEY_AppUserModel_RelaunchDisplayNameResource, &PROPVARIANT::from(name.as_str()));
        let _ = store.SetValue(&PKEY_AppUserModel_RelaunchIconResource, &PROPVARIANT::from(icon.as_str()));
        let _ = store.SetValue(&PKEY_AppUserModel_ID, &PROPVARIANT::from(id.as_str()));
        let _ = store.Commit();
    }
}

#[cfg(not(windows))]
fn taskbar_identity(_app: &AppHandle, _w: &WebviewWindow, _g: Option<&'static Program>) {}

// ---- what the pages may ask (capabilities/site.json, capabilities/home.json) ----

#[tauri::command]
async fn open_app(handle: AppHandle, webview: tauri::Webview, app: String, url: Option<String>) -> Result<(), String> {
    log(&handle, format!("{} opens {app} {}", webview.label(), url.as_deref().unwrap_or("")));
    let g = program(&app).ok_or("no such program")?;
    let u = match url {
        Some(s) => {
            let u = Url::parse(&s).map_err(|e| e.to_string())?;
            if program_of(&u).map(|p| p.key) != Some(g.key) {
                return Err("not a page of that program".into());
            }
            Some(u)
        }
        None => None,
    };
    open_program(&handle, g, u);
    if let Some(home) = handle.get_webview_window(HOME) {
        let _ = home.close();
    }
    Ok(())
}

#[tauri::command]
fn take_files(webview: tauri::Webview, shell: State<'_, Shell>) -> Vec<HandedFile> {
    let files = shell.waiting.lock().unwrap().remove(webview.label()).unwrap_or_default();
    if !files.is_empty() {
        log(webview.app_handle(), format!("{} takes {} file(s)", webview.label(), files.len()));
    }
    files
}

#[tauri::command]
async fn read_file(handle: AppHandle, id: String, shell: State<'_, Shell>) -> Result<tauri::ipc::Response, String> {
    let path = shell.files.lock().unwrap().get(&id).cloned().ok_or("no such file")?;
    let bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
    log(&handle, format!("read {} ({} bytes)", path.display(), bytes.len()));
    Ok(tauri::ipc::Response::new(bytes))
}

#[derive(Serialize)]
struct Info {
    version: String,
    updates: bool,
}

#[tauri::command]
fn shell_info(handle: AppHandle) -> Info {
    Info { version: handle.package_info().version.to_string(), updates: updates_on(&handle) }
}

#[tauri::command]
async fn check_update(handle: AppHandle) -> Result<String, String> {
    update(handle, true).await
}

// ---- new versions of the app itself ----

/// Updates are checked only in a released build: one made with the release keys, whose public key is in the config.
fn updates_on(app: &AppHandle) -> bool {
    app.config().plugins.0.get("updater").and_then(|u| u.get("pubkey")).and_then(|k| k.as_str()).map(|k| !k.trim().is_empty()).unwrap_or(false)
}

async fn ask(app: &AppHandle, title: &str, text: String, yes: &str, no: &str) -> bool {
    let (tx, rx) = tokio::sync::oneshot::channel();
    app.dialog()
        .message(text)
        .title(title)
        .kind(MessageDialogKind::Info)
        .buttons(MessageDialogButtons::OkCancelCustom(yes.into(), no.into()))
        .show(move |ok| {
            let _ = tx.send(ok);
        });
    rx.await.unwrap_or(false)
}

fn tell(app: &AppHandle, text: String) {
    app.dialog().message(text).title("PENUM").kind(MessageDialogKind::Info).show(|_| {});
}

/// `asked`: the person pressed "check for a new version", so every outcome is told; otherwise only a new version is.
async fn update(app: AppHandle, asked: bool) -> Result<String, String> {
    let now = app.package_info().version.to_string();
    if !updates_on(&app) {
        if asked {
            tell(&app, format!("PENUM {now} รุ่นนี้เป็นรุ่นทดลอง ไม่ตรวจหาเวอร์ชันใหม่เอง\nดาวน์โหลดรุ่นล่าสุดได้ที่ {SITE}"));
        }
        return Ok("off".into());
    }
    let found = match app.updater() {
        Ok(u) => u.check().await,
        Err(e) => Err(e),
    };
    match found {
        Err(e) => {
            log(&app, format!("update check: {e}"));
            if asked {
                tell(&app, format!("ตรวจหาเวอร์ชันใหม่ไม่ได้ (ต่ออินเทอร์เน็ตอยู่ไหม?)\n\n{e}"));
            }
            Err(e.to_string())
        }
        Ok(None) => {
            if asked {
                tell(&app, format!("PENUM {now} เป็นรุ่นล่าสุดแล้ว\n\nโปรแกรม PM, MEP และ BIM ในแอปเป็นรุ่นล่าสุดจากเว็บเสมอ"));
            }
            Ok("latest".into())
        }
        Ok(Some(up)) => {
            let text = format!(
                "PENUM รุ่นใหม่ {} พร้อมติดตั้งแล้ว (เครื่องนี้ใช้รุ่น {now})\n\nกด ติดตั้งเลย แล้วแอปจะปิด ติดตั้ง และเปิดใหม่เองในไม่กี่วินาที งานในโปรแกรมบันทึกไว้แล้ว",
                up.version
            );
            if !ask(&app, "PENUM: มีรุ่นใหม่", text, "ติดตั้งเลย", "ไว้ทีหลัง").await {
                return Ok("later".into());
            }
            log(&app, format!("installing {}", up.version));
            match up.download_and_install(|_, _| {}, || {}).await {
                Ok(()) => {
                    app.restart();
                }
                Err(e) => {
                    log(&app, format!("update install: {e}"));
                    tell(&app, format!("ติดตั้งรุ่นใหม่ไม่สำเร็จ ลองใหม่ภายหลัง หรือดาวน์โหลดจาก {SITE}\n\n{e}"));
                    Err(e.to_string())
                }
            }
        }
    }
}

fn main() {
    tauri::Builder::default()
        // a second PENUM.exe (a shortcut, a double-clicked file) hands its arguments to the running app and quits
        .plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
            let app = app.clone();
            tauri::async_runtime::spawn(async move { handle_args(&app, &argv, Path::new(&cwd)) });
        }))
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(tauri_plugin_window_state::StateFlags::all() & !tauri_plugin_window_state::StateFlags::VISIBLE)
                .with_denylist(&[HOME])
                .with_filter(|label| !label.starts_with("popup-"))
                .build(),
        )
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(Shell::default())
        .invoke_handler(tauri::generate_handler![open_app, take_files, read_file, shell_info, check_update])
        .setup(|app| {
            let handle = app.handle().clone();
            let args: Vec<String> = std::env::args().collect();
            let cwd = std::env::current_dir().unwrap_or_default();
            handle_args(&handle, &args, &cwd);
            // a new version of the app: looked for a little after starting, then twice a day
            tauri::async_runtime::spawn(async move {
                tokio::time::sleep(Duration::from_secs(10)).await;
                loop {
                    let _ = update(handle.clone(), false).await;
                    tokio::time::sleep(Duration::from_secs(12 * 3600)).await;
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("PENUM could not start");
}
