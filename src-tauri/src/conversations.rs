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
    let outcome = tauri::async_runtime::spawn_blocking(move || load_conversations_from_path(&path))
        .await
        .map_err(|error| error.to_string())??;
    match outcome {
        ConversationsLoad::Missing => Ok(None),
        ConversationsLoad::Loaded(text) => Ok(Some(text)),
        ConversationsLoad::Corrupt { backup } => {
            crate::settings::emit_storage_recovered(&app, CONVERSATIONS_FILE, backup.as_deref());
            Err(format!(
                "{CONVERSATIONS_FILE} is unreadable and was moved aside"
            ))
        }
    }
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

#[derive(Debug)]
enum ConversationsLoad {
    Missing,
    Loaded(String),
    Corrupt { backup: Option<PathBuf> },
}

/// Load the stored history. A file that is not valid UTF-8 JSON is moved aside rather than handed
/// to the frontend, which would drop it on the next save.
fn load_conversations_from_path(path: &Path) -> Result<ConversationsLoad, String> {
    let bytes = match std::fs::read(path) {
        Ok(bytes) => bytes,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            return Ok(ConversationsLoad::Missing)
        }
        Err(error) => return Err(error.to_string()),
    };

    let corrupt = || ConversationsLoad::Corrupt {
        backup: crate::settings::preserve_corrupt_file(path),
    };
    let Ok(text) = String::from_utf8(bytes) else {
        return Ok(corrupt());
    };
    if serde_json::from_str::<serde_json::Value>(&text).is_err() {
        return Ok(corrupt());
    }
    Ok(ConversationsLoad::Loaded(text))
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
        match load_conversations_from_path(&path).expect("load conversations") {
            ConversationsLoad::Loaded(text) => assert_eq!(text, body),
            other => panic!("unexpected load outcome: {other:?}"),
        }

        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn load_when_absent_returns_none() {
        let dir = unique_dir("missing");
        let path = conversations_path_in_dir(&dir);

        assert!(matches!(
            load_conversations_from_path(&path).expect("load missing conversations"),
            ConversationsLoad::Missing
        ));
    }

    #[test]
    fn damaged_history_is_moved_aside_and_reported() {
        let dir = unique_dir("corrupt");
        std::fs::create_dir_all(&dir).expect("create temp dir");
        let path = conversations_path_in_dir(&dir);
        std::fs::write(&path, b"[{\"id\":").expect("write damaged conversations");

        let backup = match load_conversations_from_path(&path).expect("load damaged conversations") {
            ConversationsLoad::Corrupt { backup } => backup.expect("damaged file must be preserved"),
            other => panic!("unexpected load outcome: {other:?}"),
        };

        assert!(!path.exists(), "damaged file must leave the live path");
        assert_eq!(
            std::fs::read(&backup).expect("read preserved backup"),
            b"[{\"id\":".to_vec()
        );

        // A later save starts from a clean file and never touches the preserved bytes.
        save_conversations_to_path(&path, "[]").expect("save recovered conversations");
        assert_eq!(
            std::fs::read(&backup).expect("read preserved backup again"),
            b"[{\"id\":".to_vec()
        );

        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn non_utf8_history_is_moved_aside_and_reported() {
        let dir = unique_dir("non-utf8");
        std::fs::create_dir_all(&dir).expect("create temp dir");
        let path = conversations_path_in_dir(&dir);
        std::fs::write(&path, [0xff, 0xfe, 0x00]).expect("write damaged conversations");

        assert!(matches!(
            load_conversations_from_path(&path).expect("load damaged conversations"),
            ConversationsLoad::Corrupt { backup: Some(_) }
        ));
        assert!(!path.exists(), "damaged file must leave the live path");

        let _ = std::fs::remove_dir_all(dir);
    }
}
