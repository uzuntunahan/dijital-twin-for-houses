const test = require("node:test");
const assert = require("node:assert/strict");
const WebSocket = require("ws");
const { createSmartHomeServer } = require("../src/app");

test("Smart Home Backend E2E: REST, WebSocket, RBAC, Rule Engine & Hybrid Blockchain Tamper Detection", async (t) => {
  const instance = await createSmartHomeServer({
    dbFilePath: ":memory:",
    rpcUrl: "http://127.0.0.1:59999", // forces clean embedded Hardhat EVM for deterministic testing
    sensorIntervalMs: 60000, // manual tick control during test
    autoBatchThreshold: 0,
    autoStartSimulation: false,
  });

  await new Promise((resolve) => instance.server.listen(0, "127.0.0.1", resolve));
  const { port } = instance.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const wsUrl = `ws://127.0.0.1:${port}`;

  t.after(async () => {
    await instance.close();
  });

  async function api(method, endpoint, body) {
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  }

  // 1. Connect WebSocket & verify initial STATE_SNAPSHOT
  const wsMessages = [];
  const ws = new WebSocket(wsUrl);
  const firstSnapshot = await new Promise((resolve, reject) => {
    ws.on("error", reject);
    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString());
      wsMessages.push(msg);
      if (msg.type === "STATE_SNAPSHOT") {
        resolve(msg);
      }
    });
  });

  assert.equal(firstSnapshot.type, "STATE_SNAPSHOT");
  assert.equal(firstSnapshot.payload.rooms.length, 9);
  assert.equal(firstSnapshot.payload.devices.length, 18);
  assert.equal(firstSnapshot.payload.blockchain.integrityStatus, "VERIFIED");

  // 2. GUEST can control living_light
  const lightRes = await api("POST", "/api/devices/living_light/control", {
    state: false,
    value: 0,
    role: "GUEST",
    actor: "test-tablet",
    source: "TABLET_3D",
  });
  assert.equal(lightRes.status, 200);
  assert.equal(lightRes.json.ok, true);
  assert.equal(lightRes.json.device.state, false);

  // 3. RBAC enforcement: GUEST & RESIDENT rejected on entrance_lock (403), ADMIN allowed & logged on-chain
  const deniedGuest = await api("POST", "/api/devices/entrance_lock/control", {
    state: false,
    role: "GUEST",
    source: "TABLET_3D",
  });
  assert.equal(deniedGuest.status, 403);
  assert.equal(deniedGuest.json.error, "RBAC_DENIED");

  const deniedResident = await api("POST", "/api/devices/entrance_lock/control", {
    state: false,
    role: "RESIDENT",
    source: "TABLET_3D",
  });
  assert.equal(deniedResident.status, 403);
  assert.equal(deniedResident.json.error, "RBAC_DENIED");

  const allowedAdmin = await api("POST", "/api/devices/entrance_lock/control", {
    state: false,
    role: "ADMIN",
    source: "TABLET_3D",
  });
  assert.equal(allowedAdmin.status, 200);
  assert.equal(allowedAdmin.json.ok, true);
  assert.ok(
    allowedAdmin.json.blockchainTxHash &&
      allowedAdmin.json.blockchainTxHash.startsWith("0x"),
    "Critical ADMIN command must record on-chain txHash"
  );

  // 4. MR Gesture / Voice Scene execution & smart curtain control
  const sceneRes = await api("POST", "/api/scenes/execute", {
    action: "WELCOME_HOME",
    role: "RESIDENT",
    source: "CAMERA_MR_GESTURE",
  });
  assert.equal(sceneRes.status, 200);
  assert.equal(sceneRes.json.ok, true);

  const curtainToggle = await api("POST", "/api/devices/living_curtain/control", {
    state: false,
    value: 0,
    role: "GUEST",
    source: "TABLET_3D",
  });
  assert.equal(curtainToggle.status, 200);
  assert.equal(curtainToggle.json.device.state, false);

  const curtainsCloseScene = await api("POST", "/api/scenes/execute", {
    action: "ALL_CURTAINS_OFF",
    role: "RESIDENT",
    source: "VOICE_CMD",
  });
  assert.equal(curtainsCloseScene.status, 200);
  const afterCurtains = await api("GET", "/api/state");
  assert.ok(
    afterCurtains.json.devices
      .filter((d) => d.type === "curtain")
      .every((d) => d.state === false),
    "ALL_CURTAINS_OFF must close every curtain"
  );

  // 4b. AWAY_MODE as GUEST must truthfully report devices left ON due to RBAC
  await api("POST", "/api/devices/living_ac/control", { state: true, role: "RESIDENT", source: "TABLET_3D" });
  await api("POST", "/api/devices/master_ac/control", { state: true, role: "RESIDENT", source: "TABLET_3D" });
  await api("POST", "/api/devices/master_curtain/control", { state: true, value: 100, role: "RESIDENT", source: "TABLET_3D" });
  await api("POST", "/api/devices/living_light/control", { state: true, value: 80, role: "RESIDENT", source: "TABLET_3D" });

  const awayGuestRes = await api("POST", "/api/scenes/execute", {
    action: "AWAY_MODE",
    role: "GUEST",
    source: "TABLET_3D",
  });
  assert.equal(awayGuestRes.status, 200);
  assert.equal(awayGuestRes.json.ok, true);
  assert.equal(awayGuestRes.json.partial, true);
  assert.equal(awayGuestRes.json.doorUnlocked, true);
  const remainingIds = awayGuestRes.json.remainingActiveDevices.map((d) => d.id);
  const skippedIds = awayGuestRes.json.skippedDevices.map((d) => d.id);
  assert.ok(remainingIds.includes("living_ac"), "living_ac must stay ON for GUEST");
  assert.ok(remainingIds.includes("master_curtain"), "master_curtain must stay ON for GUEST");
  assert.ok(!remainingIds.includes("living_light"), "living_light must be turned OFF for GUEST");
  assert.ok(skippedIds.includes("living_ac"));
  assert.ok(skippedIds.includes("master_curtain"));
  assert.ok(
    awayGuestRes.json.message.includes("Salon Klima") &&
      awayGuestRes.json.message.includes("Giriş kapısı kilitlenemedi"),
    `AWAY_MODE message must name remaining devices, got: ${awayGuestRes.json.message}`
  );

  // 5. Smoke Anomaly Rule: smoke > 300 ppm triggers CRITICAL alert & shuts off kitchen_plug automatically
  const smokeRes = await api("POST", "/api/demo/smoke", { roomId: "kitchen" });
  assert.equal(smokeRes.status, 200);
  assert.ok(smokeRes.json.alerts.some((a) => a.roomId === "kitchen" && a.severity === "CRITICAL"));

  const afterSmokeState = await api("GET", "/api/state");
  const kitchenPlug = afterSmokeState.json.devices.find((d) => d.id === "kitchen_plug");
  assert.equal(kitchenPlug.state, false, "Automation rule must turn off kitchen_plug on smoke alarm");

  // 5b. Humidity Automation Rule: bathroom humidity >= 75% raises WARNING & turns ON bathroom_fan
  const humRes = await api("POST", "/api/demo/humidity", { roomId: "bathroom" });
  assert.equal(humRes.status, 200);
  assert.ok(humRes.json.alerts.some((a) => a.roomId === "bathroom" && a.severity === "WARNING"));

  const afterHumState = await api("GET", "/api/state");
  const bathFan = afterHumState.json.devices.find((d) => d.id === "bathroom_fan");
  assert.equal(bathFan.state, true, "Automation rule must turn ON bathroom_fan on high humidity");

  // 6. Generate 5 sensor ticks (20 readings across 4 rooms) & seal batch on-chain
  for (let i = 0; i < 5; i++) {
    await instance.engine.runSensorTick();
  }

  const commitRes = await api("POST", "/api/blockchain/commit-batch");
  assert.equal(commitRes.status, 200);
  assert.equal(commitRes.json.ok, true);
  assert.ok(commitRes.json.recordCount >= 20);
  assert.ok(commitRes.json.sha256Hash.startsWith("0x"));
  assert.ok(commitRes.json.txHash.startsWith("0x"));

  // Verify intact batch -> VERIFIED
  const verifyOk = await api("POST", "/api/blockchain/verify");
  assert.equal(verifyOk.status, 200);
  assert.equal(verifyOk.json.integrityStatus, "VERIFIED");
  assert.equal(verifyOk.json.tampered, false);

  // Tamper off-chain SQLite record -> verify must catch TAMPERED
  const tamperRes = await api("POST", "/api/demo/tamper", {
    batchId: commitRes.json.batchId,
  });
  assert.equal(tamperRes.status, 200);
  assert.equal(tamperRes.json.ok, true);

  const verifyTampered = await api("POST", "/api/blockchain/verify");
  assert.equal(verifyTampered.status, 200);
  assert.equal(verifyTampered.json.integrityStatus, "TAMPERED");
  assert.equal(verifyTampered.json.tampered, true);
  assert.notEqual(verifyTampered.json.expectedHash, verifyTampered.json.actualHash);

  // Restore original state -> VERIFIED again
  const restoreRes = await api("POST", "/api/demo/restore");
  assert.equal(restoreRes.status, 200);
  assert.equal(restoreRes.json.integrityStatus, "VERIFIED");

  // 7. Check metrics & blockchain logs endpoints
  const logsRes = await api("GET", "/api/blockchain/logs");
  assert.equal(logsRes.status, 200);
  assert.ok(logsRes.json.batches.length >= 1);
  assert.ok(logsRes.json.criticalCommands.length >= 2);

  const metricsRes = await api("GET", "/api/metrics");
  assert.equal(metricsRes.status, 200);
  assert.ok(metricsRes.json.process.rssMb > 0 && metricsRes.json.process.rssMb < 400);
  assert.ok(metricsRes.json.gasComparison.savingsPercent > 90);

  ws.close();
  assert.ok(wsMessages.some((m) => m.type === "DEVICE_CHANGED"));
  assert.ok(wsMessages.some((m) => m.type === "ALERT_TRIGGERED"));
  assert.ok(wsMessages.some((m) => m.type === "BLOCKCHAIN_COMMITTED"));
});
