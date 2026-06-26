#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    io::{BufRead, BufReader},
    process::{Child, Command, Stdio},
    sync::Mutex,
    thread,
    time::Duration,
};
use tauri::{AppHandle, Manager, State, WindowEvent};

struct BackendProcess(Mutex<Option<Child>>);

fn kill_backend(state: State<BackendProcess>) {
    let mut guard = state.0.lock().unwrap();
    if let Some(mut child) = guard.take() {
        let _ = child.kill();
        let _ = child.wait();
        println!("Backend process terminated cleanly");
    }
}

fn get_backend_path() -> String {
    if cfg!(target_os = "windows") {
        "binaries/backend-x86_64-pc-windows-msvc.exe".to_string()
    } else {
        "binaries/backend".to_string()
    }
}

fn start_backend(app: AppHandle) {
    {
        let state = app.state::<BackendProcess>();
        kill_backend(state);
    }

    let binary_path = get_backend_path();
    println!("🚀 Starting backend: {}", binary_path);

    let mut child = match Command::new(&binary_path)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
    {
        Ok(c) => c,
        Err(e) => {
            eprintln!("❌ Failed to start backend {}: {}", binary_path, e);
            return;
        }
    };

    let stdout = child.stdout.take().expect("Failed to capture stdout");
    let stderr = child.stderr.take().expect("Failed to capture stderr");

    app.state::<BackendProcess>()
        .0
        .lock()
        .unwrap()
        .replace(child);

    let app_clone = app.clone();

    tauri::async_runtime::spawn(async move {
        let reader = BufReader::new(stdout);
        let mut port_sent = false;

        for line in reader.lines().flatten() {
            println!("Backend: {}", line);

            if !port_sent && line.contains("PORT:") {
                if let Some(port_str) = line.split("PORT:").nth(1) {
                    let port = port_str.trim().split_whitespace().next().unwrap_or("").to_string();

                    if !port.is_empty() {
                        port_sent = true;
                        println!("✅ Backend port detected: {}", port);

                        for i in 0..5 {
                            let _ = app_clone.emit_all("backend-port", port.clone());
                            println!("Emitted backend-port: {} (attempt {})", port, i + 1);
                            thread::sleep(Duration::from_millis(250));
                        }
                    }
                }
            }
        }
        println!("Backend stdout stream ended");
    });

    tauri::async_runtime::spawn(async move {
        let reader = BufReader::new(stderr);
        for line in reader.lines().flatten() {
            eprintln!("Backend Error: {}", line);
        }
    });
}

fn main() {
    tauri::Builder::default()
        .manage(BackendProcess(Mutex::new(None)))
        .setup(|app| {
            let handle = app.handle();
            start_backend(handle);
            Ok(())
        })
        .on_window_event(|event| {
            if let WindowEvent::Destroyed = event.event() {
                let app_handle = event.window().app_handle();
                let state = app_handle.state::<BackendProcess>();
                kill_backend(state);
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}