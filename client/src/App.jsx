import { useRef } from 'react';
import FlowCanvas from './components/FlowCanvas';
import Sidebar from './components/Sidebar';

export default function App() {
  const addNodeHandlerRef = useRef(null);

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden', background: '#111' }}>
      <Sidebar onAddNode={(nodeConfig) => addNodeHandlerRef.current?.(nodeConfig)} />
      <main style={{ flexGrow: 1, height: '100%', minWidth: 0 }}>
        <FlowCanvas onRegisterAddNode={(handler) => { addNodeHandlerRef.current = handler; }} />
      </main>
    </div>
  );
}
