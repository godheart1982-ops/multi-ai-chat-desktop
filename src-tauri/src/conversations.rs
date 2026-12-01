use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

use tauri::{AppHandle, Manager};

const CONVERSATIONS_FILE: &str = "conversations.json";
static CONVERSATIONS_WRITE_LOCK: OnceLock<Mutex<()>> = OnceLock::new();

pub(crate) fn conversations_path(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(conversations_path_in_dir(
        &app.path()
            .app_data_dir()
            .map_err(|error| error.to_string())?,
    ))
}

#[tauri::command]
pub async fn conversations_save(
    app: AppHandle,
    webview: tauri::Webview,
    json: String,
) -> Result<(), String> {
    crate::webviews::ensure_control_webview(&webview)?;
    let path = conversations_path(&app)?;
    tauri::async_runtime::spawn_blocking(move || save_conversations_to_path(&path, &json))
        .await
        .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn conversations_load(
    app: AppHandle,
    webview: tauri::Webview,
) -> Result<Option<String>, String> {
    crate::webviews::ensure_control_webview(&webview)?;
    let path = conversations_path(&app)?;
    tauri::async_runtime::spawn_blocking(move || load_conversations_from_path(&path))
        .await
        .map_err(|error| error.to_string())?
}

fn conversations_path_in_dir(app_data_dir: &Path) -> PathBuf {
    app_data_dir.join(CONVERSATIONS_FILE)
}

fn save_conversations_to_path(path: &Path, json: &str) -> Result<(), String> {
    let _guard = CONVERSATIONS_WRITE_LOCK
        .get_or_init(|| Mutex::new(()))
        .lock()
        .map_err(|_| "conversations write lock is poisoned".to_string())?;
    crate::settings::write_atomic(path, json.as_bytes())
}

fn load_conversations_from_path(path: &Path) -> Result<Option<String>, String> {
    match std::fs::read_to_string(path) {
        Ok(text) => Ok(Some(text)),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    static NEXT_ID: AtomicUsize = AtomicUsize::new(0);

    fn unique_dir(name: &str) -> PathBuf {
        std::env::temp_dir().join(format!(
            "multi-ai-chat-conversations-{}-{}-{}",
            std::process::id(),
            NEXT_ID.fetch_add(1, Ordering::SeqCst),
            name
        ))
    }

    #[test]
    fn save_and_load_round_trip() {
        let dir = unique_dir("roundtrip");
        let path = conversations_path_in_dir(&dir);
        let body = r#"[{"id":"session-1","title":"Test","messages":[]}]"#;

        save_conversations_to_path(&path, body).expect("save conversations");
        assert_eq!(
            load_conversations_from_path(&path).expect("load conversations"),
            Some(body.to_string())
        );

        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn load_when_absent_returns_none() {
        let dir = unique_dir("missing");
        let path = conversations_path_in_dir(&dir);

        assert_eq!(
            load_conversations_from_path(&path).expect("load missing conversations"),
            None
        );
    }
}
