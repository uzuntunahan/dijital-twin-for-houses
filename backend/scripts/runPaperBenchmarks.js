const fs = require("fs");
const os = require("os");
const path = require("path");
const { performance } = require("perf_hooks");
const WebSocket = require("ws");
const { createSmartHomeServer } = require("../src/app");

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function round(value, digits = 2) {
  return Number(Number(value).toFixed(digits));
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1
  );
  return round(sorted[idx], 2);
}

async function main() {
  console.log("=== Smart Home Digital Twin: Paper Benchmark Suite ===");

  const hostInfo = {
    cpuModel: (os.cpus()[0] && os.cpus()[0].model.trim()) || "Unknown CPU",
    cpuCores: os.cpus().length,
    totalRamGb: round(os.totalmem() / 1024 ** 3, 2),
    nodeVersion: process.version,
    platform: `${os.platform()} ${os.release()}`,
    architecture: os.arch(),
  };

  const instance = await createSmartHomeServer({
    dbFilePath: ":memory:",
    rpcUrl: "http://127.0.0.1:59999", // clean embedded Hardhat EVM
    sensorIntervalMs: 60000, // deterministic manual ticks
    autoBatchThreshold: 0,
    autoStartSimulation: false,
  });

  await new Promise((resolve) =>
    instance.server.listen(0, "127.0.0.1", resolve)
  );
  const { port } = instance.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const wsUrl = `ws://127.0.0.1:${port}`;

  // Connect real WebSocket client
  const ws = new WebSocket(wsUrl);
  const pendingWsWaiters = new Map();

  await new Promise((resolve, reject) => {
    ws.on("error", reject);
    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "STATE_SNAPSHOT") {
        resolve();
        return;
      }
      if (msg.type === "DEVICE_CHANGED" && msg.payload && msg.payload.device) {
        const key = msg.payload.device.id;
        const waiter = pendingWsWaiters.get(key);
        if (waiter) {
          pendingWsWaiters.delete(key);
          waiter(performance.now());
        }
      }
    });
  });

  async function api(method, endpoint, body) {
    const t0 = performance.now();
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    const elapsedMs = performance.now() - t0;
    return { status: res.status, json, elapsedMs };
  }

  // ---------------------------------------------------------------------------
  // Experiment 1: 12-Sample Resource & Latency Profile (parallel to Hidayat Table II)
  // ---------------------------------------------------------------------------
  console.log("[1/4] Running 12-sample CPU/RAM/Latency benchmark...");
  const controlDevices = [
    "living_light",
    "kitchen_light",
    "living_ac",
    "master_light",
    "kitchen_plug",
  ];
  const deviceStates = {
    living_light: true,
    kitchen_light: false,
    living_ac: false,
    master_light: false,
    kitchen_plug: true,
  };

  const samples = [];
  const allControlLatencies = [];
  const allWsLatencies = [];
  const totalHostRamMb = os.totalmem() / 1024 ** 2;

  for (let i = 1; i <= 12; i++) {
    const startCpu = process.cpuUsage();
    const startWall = performance.now();

    await instance.engine.runSensorTick();

    const sampleHttpLats = [];
    const sampleWsLats = [];

    for (const devId of controlDevices) {
      const nextState = !deviceStates[devId];
      deviceStates[devId] = nextState;

      const tStart = performance.now();
      const wsPromise = new Promise((resolve) => {
        const timer = setTimeout(() => {
          pendingWsWaiters.delete(devId);
          resolve(null);
        }, 1500);
        pendingWsWaiters.set(devId, (arrivedAt) => {
          clearTimeout(timer);
          resolve(arrivedAt - tStart);
        });
      });

      const res = await api("POST", `/api/devices/${devId}/control`, {
        state: nextState,
        role: "RESIDENT",
        actor: "benchmark-tablet",
        source: "TABLET_3D",
      });

      const wsLat = await wsPromise;
      sampleHttpLats.push(res.elapsedMs);
      allControlLatencies.push(res.elapsedMs);
      if (wsLat !== null) {
        sampleWsLats.push(wsLat);
        allWsLatencies.push(wsLat);
      }
    }

    await sleep(150);

    const cpuDelta = process.cpuUsage(startCpu);
    const wallMs = performance.now() - startWall;
    const cpuPercent = round(
      ((cpuDelta.user + cpuDelta.system) / 1000 / wallMs) * 100,
      2
    );

    const mem = process.memoryUsage();
    const rssMb = round(mem.rss / 1024 ** 2, 2);
    const heapUsedMb = round(mem.heapUsed / 1024 ** 2, 2);
    const ramPercentOfHost = round((rssMb / totalHostRamMb) * 100, 3);

    const avgControlMs = round(
      sampleHttpLats.reduce((a, b) => a + b, 0) / sampleHttpLats.length,
      2
    );
    const avgWsMs = sampleWsLats.length
      ? round(sampleWsLats.reduce((a, b) => a + b, 0) / sampleWsLats.length, 2)
      : 0;

    samples.push({
      sample: i,
      cpuPercent,
      rssMb,
      heapUsedMb,
      ramPercentOfHost,
      avgControlLatencyMs: avgControlMs,
      avgWsLatencyMs: avgWsMs,
    });
  }

  const avg = (arr) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);

  const resourceSummary = {
    sampleCount: samples.length,
    totalControlRequests: allControlLatencies.length,
    avgCpuPercent: avg(samples.map((s) => s.cpuPercent)),
    avgRssMb: avg(samples.map((s) => s.rssMb)),
    avgHeapUsedMb: avg(samples.map((s) => s.heapUsedMb)),
    avgRamPercentOfHost: round(
      samples.reduce((a, b) => a + b.ramPercentOfHost, 0) / samples.length,
      3
    ),
    avgControlLatencyMs: avg(allControlLatencies),
    minControlLatencyMs: round(Math.min(...allControlLatencies), 2),
    maxControlLatencyMs: round(Math.max(...allControlLatencies), 2),
    p95ControlLatencyMs: percentile(allControlLatencies, 95),
    avgWsLatencyMs: allWsLatencies.length ? avg(allWsLatencies) : 0,
  };

  // ---------------------------------------------------------------------------
  // Experiment 2: On-Chain Batch Commit (5 rounds) & Tamper Verification
  // ---------------------------------------------------------------------------
  console.log("[2/4] Running on-chain batch commit & tamper detection benchmark...");
  const batchCommits = [];
  for (let roundIdx = 1; roundIdx <= 5; roundIdx++) {
    for (let t = 0; t < 5; t++) {
      await instance.engine.runSensorTick();
    }
    const commitRes = await api("POST", "/api/blockchain/commit-batch");
    batchCommits.push({
      round: roundIdx,
      batchId: commitRes.json.batchId,
      recordCount: commitRes.json.recordCount,
      gasUsed: Number(commitRes.json.gasUsed),
      latencyMs: round(commitRes.elapsedMs, 2),
      txHash: commitRes.json.txHash,
      sha256Hash: commitRes.json.sha256Hash,
    });
  }

  const latestBatchId = batchCommits[batchCommits.length - 1].batchId;

  const verifyClean = await api("POST", "/api/blockchain/verify", {
    batchId: latestBatchId,
  });
  const tamperRes = await api("POST", "/api/demo/tamper", {
    batchId: latestBatchId,
  });
  const verifyTampered = await api("POST", "/api/blockchain/verify", {
    batchId: latestBatchId,
  });
  const restoreRes = await api("POST", "/api/demo/restore");
  const verifyRestored = await api("POST", "/api/blockchain/verify", {
    batchId: latestBatchId,
  });

  const integrityVerification = {
    testedBatchId: latestBatchId,
    cleanCheck: {
      status: verifyClean.json.integrityStatus,
      tampered: Boolean(verifyClean.json.tampered),
      latencyMs: round(verifyClean.elapsedMs, 2),
    },
    tamperAction: {
      ok: Boolean(tamperRes.json.ok),
      latencyMs: round(tamperRes.elapsedMs, 2),
    },
    tamperedCheck: {
      status: verifyTampered.json.integrityStatus,
      tampered: Boolean(verifyTampered.json.tampered),
      expectedHash: verifyTampered.json.expectedHash,
      actualHash: verifyTampered.json.actualHash,
      latencyMs: round(verifyTampered.elapsedMs, 2),
    },
    restoredCheck: {
      restoreOk: Boolean(restoreRes.json.ok),
      status: verifyRestored.json.integrityStatus,
      tampered: Boolean(verifyRestored.json.tampered),
      latencyMs: round(verifyRestored.elapsedMs, 2),
    },
  };

  // ---------------------------------------------------------------------------
  // Experiment 3: RBAC 6-Case Security Matrix
  // ---------------------------------------------------------------------------
  console.log("[3/4] Running 6-case RBAC security matrix...");
  const rbacCases = [
    { id: 1, role: "GUEST", deviceId: "living_light", state: true, expectedStatus: 200 },
    { id: 2, role: "GUEST", deviceId: "living_ac", state: true, expectedStatus: 403 },
    { id: 3, role: "GUEST", deviceId: "entrance_lock", state: false, expectedStatus: 403 },
    { id: 4, role: "RESIDENT", deviceId: "living_ac", state: true, expectedStatus: 200 },
    { id: 5, role: "RESIDENT", deviceId: "entrance_lock", state: false, expectedStatus: 403 },
    { id: 6, role: "ADMIN", deviceId: "entrance_lock", state: false, expectedStatus: 200 },
  ];

  const rbacResults = [];
  for (const c of rbacCases) {
    const res = await api("POST", `/api/devices/${c.deviceId}/control`, {
      state: c.state,
      role: c.role,
      actor: `benchmark-${c.role.toLowerCase()}`,
      source: "TABLET_3D",
    });
    rbacResults.push({
      caseId: c.id,
      role: c.role,
      deviceId: c.deviceId,
      expectedStatus: c.expectedStatus,
      actualStatus: res.status,
      error: res.json.error || null,
      passed: res.status === c.expectedStatus,
      latencyMs: round(res.elapsedMs, 2),
      blockchainTxHash: res.json.blockchainTxHash || null,
    });
  }

  // ---------------------------------------------------------------------------
  // Experiment 4: Smoke Anomaly & Automated Safety Cutoff
  // ---------------------------------------------------------------------------
  console.log("[4/4] Running smoke anomaly safety cutoff benchmark...");
  await api("POST", "/api/devices/kitchen_plug/control", {
    state: true,
    role: "RESIDENT",
    actor: "benchmark-setup",
    source: "TABLET_3D",
  });

  const smokeRes = await api("POST", "/api/demo/smoke", { roomId: "kitchen" });
  const afterSmoke = await api("GET", "/api/state");
  const kitchenPlugAfter = (afterSmoke.json.devices || []).find(
    (d) => d.id === "kitchen_plug"
  );
  const kitchenAlert = (smokeRes.json.alerts || []).find(
    (a) => a.roomId === "kitchen" && a.severity === "CRITICAL"
  );

  const smokeSafetyTest = {
    roomId: "kitchen",
    alertTriggered: Boolean(kitchenAlert),
    alertMessage: kitchenAlert ? kitchenAlert.message : null,
    kitchenPlugAutoShutoff: kitchenPlugAfter ? kitchenPlugAfter.state === false : false,
    latencyMs: round(smokeRes.elapsedMs, 2),
  };

  // Experiment 4b: Bathroom Humidity Anomaly & Automated Exhaust Fan Activation
  await api("POST", "/api/devices/bathroom_fan/control", {
    state: false,
    role: "RESIDENT",
    actor: "benchmark-setup",
    source: "TABLET_3D",
  });
  const humRes = await api("POST", "/api/demo/humidity", { roomId: "bathroom" });
  const afterHum = await api("GET", "/api/state");
  const bathFanAfter = (afterHum.json.devices || []).find((d) => d.id === "bathroom_fan");
  const bathAlert = (humRes.json.alerts || []).find(
    (a) => a.roomId === "bathroom" && a.severity === "WARNING"
  );
  const humidityFanTest = {
    roomId: "bathroom",
    alertTriggered: Boolean(bathAlert),
    alertMessage: bathAlert ? bathAlert.message : null,
    bathroomFanAutoStart: bathFanAfter ? bathFanAfter.state === true : false,
    latencyMs: round(humRes.elapsedMs, 2),
  };

  // Read gas comparison results from blockchain module
  const gasPath = path.resolve(
    __dirname,
    "../../blockchain/benchmark-results.json"
  );
  const gasBenchmark = fs.existsSync(gasPath)
    ? JSON.parse(fs.readFileSync(gasPath, "utf8"))
    : null;

  const finalMetrics = {
    generatedAt: new Date().toISOString(),
    environment: hostInfo,
    baselinePaperReference: {
      citation: "Hidayat et al. (2024), IEEE ISCT, doi: 10.1109/ISCT62336.2024.10791262",
      vmwareCpuAvgMhz: 69.25,
      vmwareMemoryAvgPercent: 61.83,
      sepoliaSingleRawTxGas: 57590,
      piecesAvgSatisfaction: 4.48,
      piecesRespondents: 20,
    },
    resourceProfile12Samples: {
      samples,
      summary: resourceSummary,
    },
    blockchainPerformance: {
      batchCommits,
      avgBatchCommitGas: round(
        batchCommits.reduce((a, b) => a + b.gasUsed, 0) / batchCommits.length,
        0
      ),
      avgBatchCommitLatencyMs: avg(batchCommits.map((b) => b.latencyMs)),
      avgBridgeReportedLatencyMs: instance.blockchainBridge.getAvgCommitLatencyMs(),
      contractAddress: instance.blockchainBridge.getNetworkInfo().contractAddress,
      network: instance.blockchainBridge.getNetworkInfo().network,
    },
    integrityVerification,
    rbacSecurityMatrix: {
      passedCount: rbacResults.filter((r) => r.passed).length,
      totalCount: rbacResults.length,
      cases: rbacResults,
    },
    smokeSafetyTest,
    humidityFanTest,
    gasBenchmark,
  };

  const outPath = path.resolve(__dirname, "../../report/experimental-metrics.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(finalMetrics, null, 2));

  console.log(`\nSaved real experimental metrics -> ${outPath}`);
  console.log("Summary:", JSON.stringify({
    avgRssMb: resourceSummary.avgRssMb,
    avgControlLatencyMs: resourceSummary.avgControlLatencyMs,
    p95ControlLatencyMs: resourceSummary.p95ControlLatencyMs,
    avgBatchCommitGas: finalMetrics.blockchainPerformance.avgBatchCommitGas,
    avgBatchCommitLatencyMs: finalMetrics.blockchainPerformance.avgBatchCommitLatencyMs,
    rbacPassed: `${finalMetrics.rbacSecurityMatrix.passedCount}/${finalMetrics.rbacSecurityMatrix.totalCount}`,
    tamperDetected: integrityVerification.tamperedCheck.tampered,
    smokeAutoShutoff: smokeSafetyTest.kitchenPlugAutoShutoff,
    humidityFanAutoStart: humidityFanTest.bathroomFanAutoStart,
  }, null, 2));

  ws.close();
  await instance.close();
}

main().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exitCode = 1;
});
