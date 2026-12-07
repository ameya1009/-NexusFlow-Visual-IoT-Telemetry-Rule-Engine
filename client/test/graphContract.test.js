import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateGraph, serializeToContractJson } from '../src/utils/graphContract.js';

function createValidPipeline() {
  const nodes = [
    {
      id: '1',
      type: 'input',
      data: {
        label: 'Source',
        type: 'source.sensor',
        sensorId: 'SN-001',
        metric: 'temperature',
      },
      position: { x: 100, y: 100 },
    },
    {
      id: 'node_2',
      type: 'default',
      data: {
        label: 'Filter',
        type: 'filter.movingAverage',
        windowSize: '5',
      },
      position: { x: 300, y: 100 },
    },
    {
      id: 'node_3',
      type: 'default',
      data: {
        label: 'SMS',
        type: 'action.sms',
        phone: '+1234567890',
        threshold: '80',
      },
      position: { x: 500, y: 100 },
    },
  ];

  const edges = [
    { id: 'e1-2', source: '1', target: 'node_2' },
    { id: 'e2-3', source: 'node_2', target: 'node_3' },
  ];

  return { nodes, edges };
}

describe('Client Graph Contract Helpers', () => {
  describe('validateGraph', () => {
    test('accepts a valid source -> filter -> action pipeline', () => {
      const { nodes, edges } = createValidPipeline();
      assert.deepEqual(validateGraph(nodes, edges), { valid: true });
    });

    test('accepts numeric threshold 0 on action.sms', () => {
      const { nodes, edges } = createValidPipeline();
      nodes[2].data.threshold = 0;
      assert.deepEqual(validateGraph(nodes, edges), { valid: true });
    });

    test('rejects an empty canvas', () => {
      const result = validateGraph([], []);
      assert.equal(result.valid, false);
      assert.match(result.error, /empty/i);
    });

    test('rejects source.sensor missing sensorId or metric', () => {
      const missingSensor = createValidPipeline();
      missingSensor.nodes[0].data.sensorId = '   ';
      assert.equal(validateGraph(missingSensor.nodes, missingSensor.edges).valid, false);

      const missingMetric = createValidPipeline();
      missingMetric.nodes[0].data.metric = '';
      assert.equal(validateGraph(missingMetric.nodes, missingMetric.edges).valid, false);
    });

    test('rejects filter.movingAverage with non-positive windowSize', () => {
      const { nodes, edges } = createValidPipeline();
      nodes[1].data.windowSize = 0;
      const result = validateGraph(nodes, edges);
      assert.equal(result.valid, false);
      assert.match(result.error, /Window Size/i);
    });

    test('rejects action.sms missing phone or invalid threshold', () => {
      const missingPhone = createValidPipeline();
      missingPhone.nodes[2].data.phone = '';
      assert.equal(validateGraph(missingPhone.nodes, missingPhone.edges).valid, false);

      const badThreshold = createValidPipeline();
      badThreshold.nodes[2].data.threshold = 'not-a-number';
      assert.equal(validateGraph(badThreshold.nodes, badThreshold.edges).valid, false);

      const whitespaceThreshold = createValidPipeline();
      whitespaceThreshold.nodes[2].data.threshold = '   ';
      assert.equal(validateGraph(whitespaceThreshold.nodes, whitespaceThreshold.edges).valid, false);

      const nullThreshold = createValidPipeline();
      nullThreshold.nodes[2].data.threshold = null;
      assert.equal(validateGraph(nullThreshold.nodes, nullThreshold.edges).valid, false);
    });

    test('rejects action.webhook missing webhookUrl', () => {
      const nodes = [
        {
          id: '1',
          type: 'input',
          data: { type: 'source.sensor', sensorId: 'SN-1', metric: 'temp' },
          position: { x: 0, y: 0 },
        },
        {
          id: '2',
          type: 'default',
          data: { type: 'action.webhook', webhookUrl: '  ' },
          position: { x: 200, y: 0 },
        },
      ];
      const edges = [{ id: 'e1', source: '1', target: '2' }];
      const result = validateGraph(nodes, edges);
      assert.equal(result.valid, false);
      assert.match(result.error, /Webhook URL/i);
    });

    test('rejects disconnected action or intermediate processing nodes', () => {
      const disconnectedAction = createValidPipeline();
      disconnectedAction.edges = [{ id: 'e1-2', source: '1', target: 'node_2' }];
      const res1 = validateGraph(disconnectedAction.nodes, disconnectedAction.edges);
      assert.equal(res1.valid, false);
      assert.match(res1.error, /outgoing|incoming/i);

      const orphanActionOnly = {
        nodes: [
          {
            id: '1',
            type: 'input',
            data: { type: 'source.sensor', sensorId: 'SN-1', metric: 'temp' },
            position: { x: 0, y: 0 },
          },
          {
            id: '2',
            type: 'default',
            data: { type: 'action.sms', phone: '+123', threshold: 50 },
            position: { x: 200, y: 0 },
          },
        ],
        edges: [],
      };
      const res2 = validateGraph(orphanActionOnly.nodes, orphanActionOnly.edges);
      assert.equal(res2.valid, false);
      assert.match(res2.error, /incoming connection/i);
    });

    test('detects cycles in the graph', () => {
      const { nodes, edges } = createValidPipeline();
      edges.push({ id: 'e-cycle', source: 'node_3', target: '1' });
      const result = validateGraph(nodes, edges);
      assert.equal(result.valid, false);
      assert.match(result.error, /cycle/i);
    });
  });

  describe('serializeToContractJson', () => {
    test('strips UI label/type from data and coerces numeric fields', () => {
      const { nodes, edges } = createValidPipeline();
      nodes.push({
        id: 'node_4',
        type: 'default',
        data: {
          label: 'Math',
          type: 'math.operation',
          factor: '2.5',
          value: '10',
        },
        position: { x: 400, y: 200 },
      });

      const contract = serializeToContractJson(nodes, edges);

      assert.equal(contract.nodes.length, 4);
      assert.equal(contract.edges.length, 2);

      const filterNode = contract.nodes[1];
      assert.equal(filterNode.type, 'filter.movingAverage');
      assert.equal(filterNode.data.label, undefined);
      assert.equal(filterNode.data.type, undefined);
      assert.strictEqual(filterNode.data.windowSize, 5);

      const smsNode = contract.nodes[2];
      assert.strictEqual(smsNode.data.threshold, 80);
      assert.strictEqual(smsNode.data.phone, '+1234567890');

      const mathNode = contract.nodes[3];
      assert.strictEqual(mathNode.data.factor, 2.5);
      assert.strictEqual(mathNode.data.value, 10);

      assert.deepEqual(contract.edges[0], {
        id: 'e1-2',
        source: '1',
        target: 'node_2',
      });
    });
  });
});
