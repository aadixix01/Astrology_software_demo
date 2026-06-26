import React, { useEffect, useState, useRef } from "react";
import { listen } from "@tauri-apps/api/event";
import AstrologyForm from "./components/AstrologyForm";

const App: React.FC = () => {
  const [port, setPort] = useState<string | null>(null);
  const unlistenRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let mounted = true;

    const setupListener = async () => {
      // Clean up previous listener if exists
      if (unlistenRef.current) {
        unlistenRef.current();
      }

      unlistenRef.current = await listen<string>("backend-port", (event) => {
        console.log("✅ Frontend received backend-port:", event.payload);
        if (mounted) {
          setPort(event.payload);
        }
      });
    };

    setupListener();

    return () => {
      mounted = false;
      if (unlistenRef.current) {
        unlistenRef.current();
        unlistenRef.current = null;
      }
    };
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>Music Application</h1>
      <h2>Backend Port</h2>
      <p>
        <strong>{port ?? "Waiting for backend..."}</strong>
      </p>

      {port ? <AstrologyForm port={port} /> : <p>Connecting to backend...</p>}
    </div>
  );
};

export default App;
