import { useRef } from 'react';
import FlowCanvas from './components/FlowCanvas';
import Sidebar from './components/Sidebar';

export default function App() {
  const addNodeHandlerRef = useRef(null);

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden', background: '#111' }}>
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <Sidebar onAddNode={(nodeConfig) => addNodeHandlerRef.current?.(nodeConfig)} />
      <main id="main-content" tabIndex={-1} aria-label="Telemetry rule pipeline canvas" style={{ flexGrow: 1, height: '100%', minWidth: 0 }}>
        <FlowCanvas onRegisterAddNode={(handler) => { addNodeHandlerRef.current = handler; }} />
      </main>
    </div>
  );
}
