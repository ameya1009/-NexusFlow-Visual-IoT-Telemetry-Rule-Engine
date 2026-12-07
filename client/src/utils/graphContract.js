// Pure client-side graph validation and Backend JSON Contract serialization

export function validateGraph(nodes, edges) {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return { valid: false, error: 'Canvas is empty. Add at least one node.' };
  }

  const safeEdges = Array.isArray(edges) ? edges : [];

  // 1. Check required configuration fields per node type
  for (const node of nodes) {
    const { type } = node.data || {};

    if (type === 'source.sensor') {
      if (!node.data.sensorId || !String(node.data.sensorId).trim()) {
        return { valid: false, error: `Validation Failed: Source node (${node.id}) requires a Sensor ID.` };
      }
      if (!node.data.metric || !String(node.data.metric).trim()) {
        return { valid: false, error: `Validation Failed: Source node (${node.id}) requires a Metric.` };
      }
    }

    if (type === 'filter.movingAverage') {
      const rawWin = node.data.windowSize;
      const win = Number(rawWin);
      if (rawWin === undefined || rawWin === null || String(rawWin).trim() === '' || !Number.isFinite(win) || win <= 0) {
        return { valid: false, error: `Validation Failed: Filter node (${node.id}) requires a Window Size greater than 0.` };
      }
    }

    if (type === 'action.sms') {
      if (!node.data.phone || !String(node.data.phone).trim()) {
        return { valid: false, error: `Validation Failed: SMS Action node (${node.id}) requires a Phone Number.` };
      }
      if (
        node.data.threshold === undefined ||
        node.data.threshold === null ||
        String(node.data.threshold).trim() === '' ||
        !Number.isFinite(Number(node.data.threshold))
      ) {
        return { valid: false, error: `Validation Failed: SMS Action node (${node.id}) requires a valid Threshold.` };
      }
    }

    if (type === 'action.webhook') {
      if (!node.data.webhookUrl || !String(node.data.webhookUrl).trim()) {
        return { valid: false, error: `Validation Failed: Webhook Action node (${node.id}) requires a Webhook URL.` };
      }
    }
  }

  // 2. Check incoming/outgoing connectivity
  for (const node of nodes) {
    const nodeType = node.data?.type;
    const hasIncoming = safeEdges.some((e) => e.target === node.id);
    const hasOutgoing = safeEdges.some((e) => e.source === node.id);

    if (nodeType === 'action.sms' || nodeType === 'action.webhook') {
      if (!hasIncoming) {
        return {
          valid: false,
          error: `Validation Failed: Action node (${node.id}) must have an incoming connection.`
        };
      }
    } else if (nodeType !== 'source.sensor') {
      if (!hasIncoming || !hasOutgoing) {
        return {
          valid: false,
          error: `Validation Failed: Processing node (${node.id}) should have both incoming and outgoing connections.`
        };
      }
    }
  }

  // 3. Check for cycles / loops using DFS
  const adjList = {};
  nodes.forEach((n) => {
    adjList[n.id] = [];
  });
  safeEdges.forEach((e) => {
    if (adjList[e.source]) {
      adjList[e.source].push(e.target);
    }
  });

  const visited = new Set();
  const recStack = new Set();

  const hasCycle = (nodeId) => {
    if (!visited.has(nodeId)) {
      visited.add(nodeId);
      recStack.add(nodeId);

      for (const neighbor of adjList[nodeId] || []) {
        if (!visited.has(neighbor) && hasCycle(neighbor)) return true;
        if (recStack.has(neighbor)) return true;
      }
    }
    recStack.delete(nodeId);
    return false;
  };

  for (const node of nodes) {
    if (hasCycle(node.id)) {
      return { valid: false, error: 'Validation Failed: Graph contains an infinite loop (cycle detected).' };
    }
  }

  return { valid: true };
}

export function serializeToContractJson(nodes, edges) {
  return {
    nodes: (nodes || []).map((node) => {
      const rawData = { ...(node.data || {}) };
      const nodeType = rawData.type;
      delete rawData.label;
      delete rawData.type;

      const cleanedData = { ...rawData };

      if (cleanedData.windowSize !== undefined && cleanedData.windowSize !== '') {
        cleanedData.windowSize = Number(cleanedData.windowSize);
      }
      if (cleanedData.threshold !== undefined && cleanedData.threshold !== '') {
        cleanedData.threshold = Number(cleanedData.threshold);
      }
      if (cleanedData.factor !== undefined && cleanedData.factor !== '') {
        cleanedData.factor = Number(cleanedData.factor);
      }
      if (cleanedData.value !== undefined && cleanedData.value !== '') {
        cleanedData.value = Number(cleanedData.value);
      }

      return {
        id: node.id,
        type: nodeType || node.type,
        data: cleanedData,
        position: node.position
      };
    }),
    edges: (edges || []).map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target
    }))
  };
}
