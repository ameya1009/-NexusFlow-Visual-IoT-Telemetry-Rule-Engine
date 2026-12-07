const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

const {
  validateGraph: validateSchemaGraph,
} = require("../src/compiler/validators/graph.validator");
const {
  validateGraph: validateCompilerGraph,
  evaluateRule,
  compileGraph,
} = require("../src/compiler/services/streamCompiler");

function createValidSchemaGraph() {
  return {
    graphId: "g_test_101",
    name: "Turbine Overheat",
    nodes: [
      {
        id: "n1",
        type: "source.sensor",
        data: { sensorId: "turbine-7", metric: "temperature" },
      },
      {
        id: "n2",
        type: "filter.movingAverage",
        data: { windowSize: 5 },
      },
      {
        id: "n3",
        type: "action.sms",
        data: { to: "+15550100", threshold: 80 },
      },
    ],
    edges: [
      { source: "n1", target: "n2" },
      { source: "n2", target: "n3" },
    ],
  };
}

function createValidCompilerGraph() {
  return {
    nodes: [
      {
        id: "sensor-1",
        type: "sensor",
        data: { deviceId: "TURBINE-001" },
      },
      {
        id: "average-1",
        type: "movingAverage",
        data: { windowSize: 3, field: "temperature" },
      },
      {
        id: "rule-1",
        type: "rule",
        data: { field: "temperature", operator: ">", value: 80 },
      },
      {
        id: "alert-1",
        type: "alert",
        data: { message: "High temperature detected!" },
      },
    ],
    edges: [
      { source: "sensor-1", target: "average-1" },
      { source: "average-1", target: "rule-1" },
      { source: "rule-1", target: "alert-1" },
    ],
  };
}

describe("Compiler Graph Schema & Topology Validator (graph.validator.js)", () => {
  test("accepts a valid contract graph", () => {
    const result = validateSchemaGraph(createValidSchemaGraph());
    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, []);
  });

  test("rejects schema violations such as unsupported node type or invalid windowSize", () => {
    const badType = createValidSchemaGraph();
    badType.nodes[0].type = "unknown.node";
    const typeRes = validateSchemaGraph(badType);
    assert.equal(typeRes.valid, false);
    assert.ok(typeRes.errors.length > 0);

    const badWindow = createValidSchemaGraph();
    badWindow.nodes[1].data.windowSize = 0;
    const winRes = validateSchemaGraph(badWindow);
    assert.equal(winRes.valid, false);
    assert.ok(winRes.errors.length > 0);
  });

  test("rejects duplicate node IDs and unknown/self/duplicate edges", () => {
    const dupNode = createValidSchemaGraph();
    dupNode.nodes[1].id = "n1";
    assert.equal(validateSchemaGraph(dupNode).valid, false);

    const unknownEdge = createValidSchemaGraph();
    unknownEdge.edges[0].target = "missing";
    assert.equal(validateSchemaGraph(unknownEdge).valid, false);

    const selfEdge = createValidSchemaGraph();
    selfEdge.edges.push({ source: "n2", target: "n2" });
    assert.equal(validateSchemaGraph(selfEdge).valid, false);

    const dupEdge = createValidSchemaGraph();
    dupEdge.edges.push({ source: "n1", target: "n2" });
    assert.equal(validateSchemaGraph(dupEdge).valid, false);
  });

  test("rejects cycles in graph topology", () => {
    const cycleGraph = createValidSchemaGraph();
    cycleGraph.edges.push({ source: "n3", target: "n1" });
    const res = validateSchemaGraph(cycleGraph);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => /cycle/i.test(e.message)));
  });

  test("rejects disconnected orphan nodes", () => {
    const orphanGraph = createValidSchemaGraph();
    orphanGraph.nodes.push({
      id: "n4",
      type: "source.sensor",
      data: { sensorId: "orphan-1", metric: "voltage" },
    });
    const res = validateSchemaGraph(orphanGraph);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => /disconnected/i.test(e.message)));
  });
});

describe("Stream Compiler & RxJS Rule Execution (streamCompiler.js)", () => {
  test("validates compiler graph structure and rejects malformed configs", () => {
    assert.equal(validateCompilerGraph(createValidCompilerGraph()), true);

    const badNodeType = createValidCompilerGraph();
    badNodeType.nodes[0].type = "invalid";
    assert.throws(() => validateCompilerGraph(badNodeType), /Unsupported node type/);

    const missingDevice = createValidCompilerGraph();
    delete missingDevice.nodes[0].data.deviceId;
    assert.throws(() => validateCompilerGraph(missingDevice), /requires a deviceId/);

    const badWindow = createValidCompilerGraph();
    badWindow.nodes[1].data.windowSize = 1001;
    assert.throws(() => validateCompilerGraph(badWindow), /windowSize between 1 and 1000/);

    const badRule = createValidCompilerGraph();
    badRule.nodes[2].data.operator = "~=";
    assert.throws(() => validateCompilerGraph(badRule), /invalid configuration/);
  });

  test("rejects cycles and disconnected nodes during compilation", () => {
    const cycleGraph = createValidCompilerGraph();
    cycleGraph.edges.push({ source: "alert-1", target: "sensor-1" });
    assert.throws(() => compileGraph(cycleGraph), /cycle/i);

    const orphanGraph = createValidCompilerGraph();
    orphanGraph.nodes.push({
      id: "orphan-avg",
      type: "movingAverage",
      data: { windowSize: 2, field: "temperature" },
    });
    assert.throws(() => compileGraph(orphanGraph), /not connected to the sensor/i);
  });

  test("evaluateRule handles all six operators and rejects non-finite values", () => {
    const cases = [
      { operator: ">", actual: 90, value: 80, expected: true },
      { operator: ">", actual: 80, value: 80, expected: false },
      { operator: ">=", actual: 80, value: 80, expected: true },
      { operator: ">=", actual: 79, value: 80, expected: false },
      { operator: "<", actual: 70, value: 80, expected: true },
      { operator: "<", actual: 80, value: 80, expected: false },
      { operator: "<=", actual: 80, value: 80, expected: true },
      { operator: "<=", actual: 81, value: 80, expected: false },
      { operator: "==", actual: 80, value: 80, expected: true },
      { operator: "==", actual: 81, value: 80, expected: false },
      { operator: "!=", actual: 81, value: 80, expected: true },
      { operator: "!=", actual: 80, value: 80, expected: false },
    ];

    for (const tc of cases) {
      assert.equal(
        evaluateRule(
          { temperature: tc.actual },
          { field: "temperature", operator: tc.operator, value: tc.value }
        ),
        tc.expected
      );
    }

    assert.equal(
      evaluateRule({ temperature: "hot" }, { field: "temperature", operator: ">", value: 80 }),
      false
    );
    assert.equal(
      evaluateRule({ temperature: Infinity }, { field: "temperature", operator: ">", value: 80 }),
      false
    );
  });

  test("compiles and executes movingAverage + rule + alert RxJS stream", () => {
    const pipeline = compileGraph(createValidCompilerGraph());
    const outputs = [];

    const subscription = pipeline.output$.subscribe({
      next: (res) => outputs.push(res),
      error: (err) => {
        throw err;
      },
    });

    for (const temp of [75, 85, 90, 100]) {
      pipeline.telemetryInput$.next({
        deviceId: "TURBINE-001",
        temperature: temp,
        voltage: 230,
        current: 12,
      });
    }

    subscription.unsubscribe();
    pipeline.close();

    assert.equal(outputs.length, 4);
    assert.equal(outputs[0].results["average-1"].temperature, 75);
    assert.equal(outputs[1].results["average-1"].temperature, 80);
    assert.ok(Math.abs(outputs[2].results["average-1"].temperature - 83.33333333333333) < 1e-6);
    assert.ok(Math.abs(outputs[3].results["average-1"].temperature - 91.66666666666667) < 1e-6);

    assert.equal(outputs[0].alerts.length, 0);
    assert.equal(outputs[1].alerts.length, 0);
    assert.equal(outputs[2].alerts.length, 1);
    assert.equal(outputs[2].alerts[0].nodeId, "alert-1");
    assert.equal(outputs[2].alerts[0].message, "High temperature detected!");
    assert.equal(outputs[3].alerts.length, 1);
  });
});
