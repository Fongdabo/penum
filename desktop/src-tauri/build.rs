// The commands the pages may call are listed here so that the capabilities (capabilities/*.json) can allow them.
fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(&[
        "open_app",
        "take_files",
        "read_file",
        "shell_info",
        "check_update",
    ])))
    .expect("failed to run tauri-build");
}
