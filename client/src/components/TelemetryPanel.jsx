import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function TelemetryPanel({
  liveReadings = [],
  latestReading = null,
  alerts = [],
  connectionStatus = 'disconnected',
  onClearAlerts,
}) {
  const chartData = useMemo(() => {
    return [...liveReadings].reverse().map((item, idx) => ({
      index: idx + 1,
      time: item.timestamp || `#${idx + 1}`,
      value: Number.isFinite(Number(item.value)) ? Number(item.value) : 0,
      sensorId: item.sensorId || item.nodeId || 'sensor',
    }));
  }, [liveReadings]);

  const statusColor =
    connectionStatus === 'connected'
      ? '#22c55e'
      : connectionStatus === 'reconnecting'
      ? '#f59e0b'
      : '#ef4444';

  const statusLabel =
    connectionStatus === 'connected'
      ? 'Live Connected'
      : connectionStatus === 'reconnecting'
      ? 'Reconnecting...'
      : 'Disconnected';

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(220px, 1fr) minmax(320px, 2fr) minmax(240px, 1.2fr)',
        gap: '12px',
        padding: '12px',
        background: '#11131a',
        borderTop: '1px solid #262b3d',
        color: '#f3f4f6',
      }}
    >
      {/* 1. Latest Value Card */}
      <div
        style={{
          background: '#181c27',
          border: '1px solid #2a3044',
          borderRadius: '8px',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: '#9ca3af', fontWeight: 600 }}>
            LATEST TELEMETRY
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 8px',
              borderRadius: '999px',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid #2a3044',
              fontSize: '11px',
              color: statusColor,
              fontWeight: 600,
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: statusColor,
              }}
            />
            {statusLabel}
          </span>
        </div>

        <div
          style={{
            margin: '10px 0',
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: '#181c24',
            border: '1px solid #2a3044',
            minHeight: '78px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '4px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#ffffff', lineHeight: 1.1 }}>
              {latestReading && Number.isFinite(Number(latestReading.value))
                ? Number(latestReading.value).toFixed(2)
                : '--'}
            </div>
            <div style={{ fontSize: '11px', color: '#9ca3af', textAlign: 'right' }}>
              Samples: {liveReadings.length}
            </div>
          </div>
          <div style={{ fontSize: '12px', color: '#9ca3af' }}>
            Source:{' '}
            {latestReading?.sensorId ||
              latestReading?.nodeId ||
              'Waiting for live telemetry stream...'}
          </div>
          <div style={{ fontSize: '11px', color: '#6b7280' }}>
            Updated: {latestReading?.timestamp || 'No reading yet'}
          </div>
        </div>

        <div style={{ fontSize: '11px', color: '#6b7280' }}>
          Updated: {latestReading?.timestamp || 'No reading yet'} · Samples: {liveReadings.length}
        </div>
      </div>

      {/* 2. Live Line Chart */}
      <div
        style={{
          background: '#181c27',
          border: '1px solid #2a3044',
          borderRadius: '8px',
          padding: '12px',
          minHeight: '175px',
        }}
      >
        <div style={{ fontSize: '12px', color: '#9ca3af', fontWeight: 600, marginBottom: '6px' }}>
          LIVE STREAM CHART (THROTTLED)
        </div>
        {chartData.length === 0 && (
          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '6px' }}>
            Awaiting telemetry samples to plot live trend.
          </div>
        )}
        <div style={{ width: '100%', height: '135px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#252b3d" />
              <XAxis dataKey="time" tick={{ fill: '#9ca3af', fontSize: 10 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 10 }} width={42} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f1219',
                  border: '1px solid #333a52',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#6366f1"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Alerts Feed */}
      <div
        style={{
          background: '#181c27',
          border: '1px solid #2a3044',
          borderRadius: '8px',
          padding: '12px',
          maxHeight: '175px',
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px',
          }}
        >
          <span style={{ fontSize: '12px', color: '#9ca3af', fontWeight: 600 }}>
            ALERTS FEED ({alerts.length})
          </span>
          {typeof onClearAlerts === 'function' && alerts.length > 0 && (
            <button
              type="button"
              onClick={onClearAlerts}
              style={{
                padding: '2px 8px',
                fontSize: '11px',
                borderRadius: '4px',
                border: '1px solid #2a3044',
                backgroundColor: '#181c24',
                color: '#e5e7eb',
                cursor: 'pointer',
              }}
            >
              Clear
            </button>
          )}
        </div>

        {alerts.length === 0 ? (
          <div
            style={{
              fontSize: '12px',
              color: '#9ca3af',
              padding: '12px',
              borderRadius: '6px',
              backgroundColor: '#181c24',
              border: '1px dashed #2a3044',
            }}
          >
            No threshold alerts triggered yet. Listening for <code>alert:fired</code> events...
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {alerts.map((alert) => (
              <div
                key={alert.id}
                style={{
                  padding: '6px 8px',
                  borderRadius: '6px',
                  background: '#241820',
                  borderLeft: '3px solid #ef4444',
                  fontSize: '12px',
                }}
              >
                <div style={{ fontWeight: 600, color: '#fca5a5' }}>{alert.message}</div>
                <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>
                  {alert.ruleId} · {alert.timestamp}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}