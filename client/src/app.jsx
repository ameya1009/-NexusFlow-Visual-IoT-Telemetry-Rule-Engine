import React, { useMemo, useState } from 'react';
import FlowCanvas from './components/FlowCanvas';
import Sidebar from './components/Sidebar';
import { useTelemetrySocket } from './hooks/useTelemetrySocket';
import TelemetryPanel from './components/TelemetryPanel';

export default function App() {
  const {
    liveReadings,
    latestReading,
    alerts,
    connectionStatus,
    activeNodeIds,
  } = useTelemetrySocket();
  const [clearedAlertCount, setClearedAlertCount] = useState(0);

  const visibleAlerts = useMemo(
    () => alerts.slice(clearedAlertCount),
    [alerts, clearedAlertCount]
  );

  const handleClearAlerts = () => {
    setClearedAlertCount(alerts.length);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: '#11131a',
      }}
    >
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <Sidebar />
        <div style={{ flexGrow: 1, height: '100%', minWidth: 0 }}>
          <FlowCanvas activeNodeIds={activeNodeIds} />
        </div>
      </div>

      <div style={{ flexShrink: 0 }}>
        <TelemetryPanel
          liveReadings={liveReadings}
          latestReading={latestReading}
          alerts={visibleAlerts}
          connectionStatus={connectionStatus}
          onClearAlerts={handleClearAlerts}
        />
      </div>
    </div>
  );
}