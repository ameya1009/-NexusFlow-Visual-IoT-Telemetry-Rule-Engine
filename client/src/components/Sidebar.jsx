const PALETTE_ITEMS = [
  {
    nodeType: 'source',
    nodeData: { type: 'source.sensor', sensorId: 'SN-001', metric: 'temperature' },
    title: '🌐 Source: sensor.scalar',
    subtitle: 'Sensor ID, Metric',
    borderColor: '#4f46e5',
  },
  {
    nodeType: 'filter',
    nodeData: { type: 'filter.movingAverage', windowSize: 5 },
    title: '🔍 Filter: movingAverage',
    subtitle: 'Window Size: 5',
    borderColor: '#06b6d4',
  },
  {
    nodeType: 'action',
    nodeData: { type: 'action.sms', phone: '+1234567890', threshold: 80 },
    title: '⚡ Action: smsAlert',
    subtitle: 'Phone number, Threshold',
    borderColor: '#10b981',
  },
];

export default function Sidebar({ onAddNode }) {
  const onDragStart = (event, nodeType, nodeData) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.setData('application/json', JSON.stringify(nodeData));
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <aside
      aria-label="Node palette"
      style={{
        width: '260px',
        flexShrink: 0,
        background: '#1a1a1a',
        color: '#fff',
        padding: '20px',
        borderRight: '1px solid #333',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        height: '100vh',
        boxSizing: 'border-box',
      }}
    >
      <h1 style={{ margin: '0 0 10px 0', fontSize: '18px', color: '#818cf8' }}>NexusFlow Palette</h1>
      <p style={{ fontSize: '12px', color: '#b3b3b3', margin: 0 }}>
        Drag nodes onto the canvas or press Enter to add them to your pipeline workflow.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '10px' }}>
        {PALETTE_ITEMS.map((item) => (
          <button
            key={item.nodeData.type}
            type="button"
            draggable
            onDragStart={(event) => onDragStart(event, item.nodeType, item.nodeData)}
            onClick={() => onAddNode?.(item.nodeData)}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '12px',
              background: '#2d2d2d',
              color: '#fff',
              border: `1px solid ${item.borderColor}`,
              borderRadius: '6px',
              cursor: 'grab',
              fontSize: '14px',
              fontWeight: '500',
              fontFamily: 'inherit',
            }}
          >
            <div>{item.title}</div>
            <div style={{ fontSize: '11px', color: '#b3b3b3', marginTop: '4px', fontWeight: '400' }}>
              {item.subtitle}
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}
