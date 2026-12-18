const fs = require("fs");
const path = require("path");
const { performance } = require("perf_hooks");
const { ROLE_MAP } = require("./blockchainBridge");

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function loadBenchmarkSummary() {
  const benchPath = path.resolve(
    __dirname,
    "../../blockchain/benchmark-results.json"
  );
  if (fs.existsSync(benchPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(benchPath, "utf8"));
      const s20 = (raw.scenarios || []).find((s) => s.recordCount === 20);
      if (s20) {
        return {
          baselineRawStringPerRecord: s20.baselineAvgPerRecord,
          paperReferenceSingleTxGas: raw.paperReferenceSingleTxGas || 57590,
          hybridBatchPer20Records: s20.hybridGas,
          savingsPercent: s20.savingsPercent,
        };
      }
    } catch {
      // fallback below
    }
  }
  return {
    baselineRawStringPerRecord: 99997,
    paperReferenceSingleTxGas: 57590,
    hybridBatchPer20Records: 49209,
    savingsPercent: 97.54,
  };
}

function createTwinEngine({
  houseConfig,
  database,
  blockchainBridge,
  onBroadcast,
  sensorIntervalMs = 2000,
  autoBatchThreshold = 20,
}) {
  const broadcast = onBroadcast || (() => {});
  const devicesList = database.seedDevicesFromConfig(houseConfig.devices || []);
  const devicesById = new Map(devicesList.map((d) => [d.id, d]));

  // Track last manual interaction per room so energy-saving rule respects recent user clicks
  const lastManualRoomTouch = new Map();
  const noMotionStreak = new Map();

  // Initialize live sensor state per room
  const roomStates = new Map();
  for (const room of houseConfig.rooms || []) {
    roomStates.set(room.id, {
      id: room.id,
      name: room.name,
      position: room.position,
      size: room.size,
      color: room.color,
      hasWallTablet: Boolean(room.hasWallTablet),
      sensors: {
        temperature: room.id === "kitchen" ? 24.1 : 22.8,
        humidity: room.id === "kitchen" ? 50 : 45,
        power_w: 15,
        motion: room.id === "living_room" || room.id === "entrance",
        smoke: room.id === "kitchen" ? 28 : 16,
      },
    });
    noMotionStreak.set(room.id, 0);
  }

  const activeAlerts = new Map();
  const controlLatenciesMs = [];
  const gasSummary = loadBenchmarkSummary();

  let integrityStatus = "VERIFIED";
  const latestExistingBatch = database.listBatches(1)[0] || null;
  let lastBatchId = latestExistingBatch ? latestExistingBatch.batchId : 0;
  let lastBatchTxHash = latestExistingBatch ? latestExistingBatch.txHash : null;
  let batchCommitInFlight = false;
  let simTimer = null;

  function computeRoomPowerWatts(roomId) {
    const baseStandby = 10;
    let activeWatts = 0;
    for (const dev of devicesById.values()) {
      if (dev.roomId === roomId && dev.state) {
        if (dev.type === "light") {
          const factor = clamp((dev.value || 100) / 100, 0.1, 1);
          activeWatts += dev.powerWatts * factor;
        } else {
          activeWatts += dev.powerWatts;
        }
      }
    }
    return Number((baseStandby + activeWatts).toFixed(1));
  }

  // Refresh initial power_w values
  for (const room of roomStates.values()) {
    room.sensors.power_w = computeRoomPowerWatts(room.id);
  }

  function getState() {
    const netInfo = blockchainBridge.getNetworkInfo();
    return {
      timestamp: new Date().toISOString(),
      house: houseConfig.house,
      gestures: houseConfig.gestures || [],
      voiceCommands: houseConfig.voiceCommands || [],
      rooms: Array.from(roomStates.values()).map((r) => ({
        id: r.id,
        name: r.name,
        position: r.position,
        size: r.size,
        color: r.color,
        hasWallTablet: r.hasWallTablet,
        sensors: { ...r.sensors },
      })),
      devices: Array.from(devicesById.values()).map((d) => ({ ...d })),
      alerts: Array.from(activeAlerts.values()),
      blockchain: {
        network: netInfo.network,
        contractAddress: netInfo.contractAddress,
        lastBatchId,
        lastBatchTxHash,
        integrityStatus,
        unsealedRecordCount: database.getUnsealedCount(),
      },
    };
  }

  function raiseAlert({ alertId, roomId, severity, message }) {
    if (activeAlerts.has(alertId)) {
      return activeAlerts.get(alertId);
    }
    const alert = {
      alertId,
      roomId,
      severity,
      message,
      timestamp: new Date().toISOString(),
    };
    activeAlerts.set(alertId, alert);
    broadcast("ALERT_TRIGGERED", alert);
    return alert;
  }

  function clearAlertsByPrefix(prefix) {
    for (const key of Array.from(activeAlerts.keys())) {
      if (!prefix || key.startsWith(prefix)) {
        activeAlerts.delete(key);
      }
    }
  }

  async function controlDevice(
    deviceId,
    { state, value, role = "RESIDENT", actor = "tablet-kiosk-01", source = "TABLET_3D" } = {}
  ) {
    const t0 = performance.now();
    const device = devicesById.get(deviceId);
    if (!device) {
      const err = new Error(`Cihaz bulunamadı: ${deviceId}`);
      err.statusCode = 404;
      err.code = "DEVICE_NOT_FOUND";
      throw err;
    }

    const userRank = ROLE_MAP[role] || 0;
    const minRank = ROLE_MAP[device.minRole] || ROLE_MAP.GUEST;
    const onChainAllowed = await blockchainBridge.checkOnChainDeviceAccess(
      role,
      device.minRole
    );

    if (userRank < minRank || !onChainAllowed) {
      const err = new Error(
        `Bu cihaz (${device.id}) için en az ${device.minRole} yetkisi gereklidir.`
      );
      err.statusCode = 403;
      err.code = "RBAC_DENIED";
      throw err;
    }

    const nextState =
      typeof state === "boolean" ? state : !device.state;

    let nextValue =
      typeof value === "number" && !Number.isNaN(value)
        ? value
        : device.value;

    if (device.type === "light") {
      if (!nextState) {
        nextValue = 0;
      } else if (nextValue <= 0) {
        const cfgDev = (houseConfig.devices || []).find((d) => d.id === device.id);
        nextValue = cfgDev ? cfgDev.defaultValue : 80;
      }
    } else if (device.type === "ac") {
      nextValue = clamp(nextValue || 23, 16, 30);
    } else {
      nextValue = nextState ? 1 : 0;
    }

    device.state = nextState;
    device.value = nextValue;
    database.updateDevice(device);

    if (source !== "AUTOMATION_RULE") {
      lastManualRoomTouch.set(device.roomId, Date.now());
    }

    const room = roomStates.get(device.roomId);
    if (room) {
      room.sensors.power_w = computeRoomPowerWatts(room.id);
    }

    let blockchainTxHash = null;
    const isCritical =
      device.type === "door_lock" ||
      device.minRole === "ADMIN" ||
      source === "AUTOMATION_RULE";

    if (isCritical) {
      const actionLabel =
        device.type === "door_lock"
          ? nextState
            ? "LOCKED"
            : "UNLOCKED"
          : nextState
            ? "ON"
            : "OFF";

      // Automation rule executes with system ADMIN authority
      const txRole = source === "AUTOMATION_RULE" ? "ADMIN" : role;
      const chainRes = await blockchainBridge.logCriticalCommand({
        deviceId: device.id,
        action: actionLabel,
        role: txRole,
      });
      blockchainTxHash = chainRes.txHash;

      const cmdRecord = database.insertCriticalCommand({
        deviceId: device.id,
        action: actionLabel,
        role: txRole,
        actor,
        source,
        txHash: blockchainTxHash,
      });

      broadcast("BLOCKCHAIN_COMMITTED", {
        kind: "CRITICAL_COMMAND",
        command: cmdRecord,
        gasUsed: chainRes.gasUsed,
      });
    }

    const latencyMs = Number((performance.now() - t0).toFixed(1));
    controlLatenciesMs.push(latencyMs);
    if (controlLatenciesMs.length > 100) {
      controlLatenciesMs.shift();
    }

    broadcast("DEVICE_CHANGED", {
      device: { ...device },
      role,
      actor,
      source,
      blockchainTxHash,
      roomPowerW: room ? room.sensors.power_w : 0,
    });

    return {
      ok: true,
      device: {
        id: device.id,
        roomId: device.roomId,
        name: device.name,
        type: device.type,
        state: device.state,
        value: device.value,
      },
      latencyMs,
      blockchainTxHash,
    };
  }

  async function executeScene({
    action,
    targetDeviceId,
    state,
    role = "RESIDENT",
    actor = "tablet-kiosk-01",
    source = "CAMERA_MR_GESTURE",
  }) {
    const t0 = performance.now();
    const updatedDevices = [];

    if (action === "TOGGLE_DEVICE" && targetDeviceId) {
      const res = await controlDevice(targetDeviceId, {
        state,
        role,
        actor,
        source,
      });
      updatedDevices.push(res.device);
    } else if (action === "WELCOME_HOME") {
      for (const id of ["entrance_light", "living_light"]) {
        if (devicesById.has(id)) {
          const res = await controlDevice(id, {
            state: true,
            role,
            actor,
            source,
          });
          updatedDevices.push(res.device);
        }
      }
    } else if (action === "ALL_LIGHTS_OFF" || action === "ALL_LIGHTS_ON") {
      const targetState = action === "ALL_LIGHTS_ON";
      for (const dev of devicesById.values()) {
        if (dev.type === "light" && dev.state !== targetState) {
          const res = await controlDevice(dev.id, {
            state: targetState,
            role,
            actor,
            source,
          });
          updatedDevices.push(res.device);
        }
      }
    } else if (action === "AWAY_MODE") {
      for (const dev of devicesById.values()) {
        if (dev.type === "door_lock") {
          if (!dev.state && (ROLE_MAP[role] || 0) >= ROLE_MAP.ADMIN) {
            const res = await controlDevice(dev.id, {
              state: true,
              role,
              actor,
              source,
            });
            updatedDevices.push(res.device);
          }
        } else if (dev.state && (ROLE_MAP[role] || 0) >= (ROLE_MAP[dev.minRole] || 1)) {
          const res = await controlDevice(dev.id, {
            state: false,
            role,
            actor,
            source,
          });
          updatedDevices.push(res.device);
        }
      }
    } else {
      const err = new Error(`Geçersiz sahne aksiyonu: ${action}`);
      err.statusCode = 400;
      err.code = "INVALID_SCENE";
      throw err;
    }

    return {
      ok: true,
      action,
      source,
      updatedDevices,
      latencyMs: Number((performance.now() - t0).toFixed(1)),
    };
  }

  async function evaluateRules(room) {
    const smokeThreshold = houseConfig.sensors?.smoke?.alarmThreshold || 300;
    const tempThreshold = houseConfig.sensors?.temperature?.highAlertThreshold || 32;

    // 1. Smoke / Fire Safety Rule
    if (room.sensors.smoke > smokeThreshold) {
      raiseAlert({
        alertId: `smoke_${room.id}`,
        roomId: room.id,
        severity: "CRITICAL",
        message: `${room.name} duman seviyesi kritik eşiği aştı (${room.sensors.smoke} ppm > ${smokeThreshold} ppm)! Yüksek güçlü prizler güvenlik için kapatıldı.`,
      });

      // Automatically cut off smart plugs in affected room
      for (const dev of devicesById.values()) {
        if (dev.roomId === room.id && dev.type === "plug" && dev.state) {
          await controlDevice(dev.id, {
            state: false,
            role: "ADMIN",
            actor: "safety-rule-engine",
            source: "AUTOMATION_RULE",
          });
        }
      }
    }

    // 2. High Temperature Anomaly Rule
    if (room.sensors.temperature >= tempThreshold) {
      raiseAlert({
        alertId: `temp_${room.id}`,
        roomId: room.id,
        severity: "WARNING",
        message: `${room.name} sıcaklığı yüksek eşiğe ulaştı (${room.sensors.temperature} °C)!`,
      });
    }

    // 3. Energy Saving Idle Motion Rule (turns off room light after prolonged absence, respecting 30s manual grace period)
    const streak = noMotionStreak.get(room.id) || 0;
    const lastTouch = lastManualRoomTouch.get(room.id) || 0;
    const recentlyTouched = Date.now() - lastTouch < 30000;

    if (streak >= 12 && !recentlyTouched && room.id !== "entrance") {
      for (const dev of devicesById.values()) {
        if (dev.roomId === room.id && dev.type === "light" && dev.state) {
          await controlDevice(dev.id, {
            state: false,
            role: "ADMIN",
            actor: "energy-saver-rule",
            source: "AUTOMATION_RULE",
          });
          noMotionStreak.set(room.id, 0);
        }
      }
    }
  }

  async function runSensorTick() {
    const nowIso = new Date().toISOString();

    for (const room of roomStates.values()) {
      const s = room.sensors;

      // Check if an AC is running in this room
      let activeAcTarget = null;
      for (const dev of devicesById.values()) {
        if (dev.roomId === room.id && dev.type === "ac" && dev.state) {
          activeAcTarget = dev.value || 22;
        }
      }

      if (activeAcTarget !== null) {
        const diff = activeAcTarget - s.temperature;
        s.temperature = Number((s.temperature + clamp(diff * 0.2, -0.3, 0.3)).toFixed(1));
      } else {
        const deltaT = (Math.random() - 0.48) * 0.25;
        s.temperature = Number(clamp(s.temperature + deltaT, 19.5, 26.8).toFixed(1));
      }

      const deltaH = (Math.random() - 0.5) * 1.2;
      s.humidity = Math.round(clamp(s.humidity + deltaH, 36, 62));

      // Natural motion toggling
      if (Math.random() < 0.2) {
        s.motion = !s.motion;
      }
      if (!s.motion) {
        noMotionStreak.set(room.id, (noMotionStreak.get(room.id) || 0) + 1);
      } else {
        noMotionStreak.set(room.id, 0);
      }

      // If not currently in a simulated smoke spike (>300), fluctuate within normal range (12..55 ppm)
      if (s.smoke <= 300) {
        const deltaSmoke = (Math.random() - 0.5) * 4;
        s.smoke = Math.round(clamp(s.smoke + deltaSmoke, 12, 55));
      }

      s.power_w = computeRoomPowerWatts(room.id);

      database.insertSensorReading(room.id, s, nowIso);
      await evaluateRules(room);
    }

    broadcast("SENSOR_UPDATE", {
      rooms: Array.from(roomStates.values()).map((r) => ({
        id: r.id,
        name: r.name,
        sensors: { ...r.sensors },
      })),
      unsealedRecordCount: database.getUnsealedCount(),
    });

    if (
      autoBatchThreshold > 0 &&
      !batchCommitInFlight &&
      database.getUnsealedCount() >= autoBatchThreshold
    ) {
      commitSensorBatch().catch((err) => {
        console.error("Auto batch commit error:", err.message);
      });
    }
  }

  async function commitSensorBatch() {
    if (batchCommitInFlight) {
      // Wait briefly if an auto-commit is already running
      await new Promise((r) => setTimeout(r, 150));
    }
    batchCommitInFlight = true;
    try {
      if (database.getUnsealedCount() === 0) {
        await runSensorTick();
      }
      const prepared = database.prepareNextBatch(100);
      if (!prepared) {
        return null;
      }

      const chainRes = await blockchainBridge.storeBatchHash(
        prepared.batchId,
        prepared.sha256Hash,
        prepared.recordCount
      );

      const finalized = database.finalizeBatch({
        batchId: prepared.batchId,
        rows: prepared.rows,
        sha256Hash: prepared.sha256Hash,
        txHash: chainRes.txHash,
        gasUsed: chainRes.gasUsed,
      });

      lastBatchId = finalized.batchId;
      lastBatchTxHash = finalized.txHash;

      const payload = {
        ok: true,
        batchId: finalized.batchId,
        recordCount: finalized.recordCount,
        sha256Hash: finalized.sha256Hash,
        txHash: finalized.txHash,
        gasUsed: finalized.gasUsed,
      };

      broadcast("BLOCKCHAIN_COMMITTED", {
        kind: "SENSOR_BATCH",
        batch: payload,
        integrityStatus,
      });

      return payload;
    } finally {
      batchCommitInFlight = false;
    }
  }

  async function verifyIntegrity(targetBatchId) {
    if (database.listBatches(1).length === 0) {
      await commitSensorBatch();
    }

    // Check specific batchId if given; otherwise verify all sealed batches so tampering anywhere is detected
    if (targetBatchId) {
      const b = database.getBatchForVerification(Number(targetBatchId));
      if (!b) {
        const err = new Error(`Batch bulunamadı: ${targetBatchId}`);
        err.statusCode = 404;
        throw err;
      }
      const onChain = await blockchainBridge.verifyBatchHash(
        b.batchId,
        b.actualHash
      );
      const tampered = !onChain.verified;
      integrityStatus = tampered ? "TAMPERED" : "VERIFIED";

      broadcast("BLOCKCHAIN_COMMITTED", {
        kind: "INTEGRITY_CHECK",
        integrityStatus,
        checkedBatchId: b.batchId,
        tampered,
      });

      return {
        ok: true,
        integrityStatus,
        checkedBatchId: b.batchId,
        expectedHash: onChain.expectedHash,
        actualHash: b.actualHash,
        tampered,
      };
    }

    const allSealed = database.getAllSealedBatches();
    let latestReport = null;

    for (const row of allSealed) {
      const b = database.getBatchForVerification(row.batch_id);
      const onChain = await blockchainBridge.verifyBatchHash(
        b.batchId,
        b.actualHash
      );
      const report = {
        ok: true,
        integrityStatus: onChain.verified ? "VERIFIED" : "TAMPERED",
        checkedBatchId: b.batchId,
        expectedHash: onChain.expectedHash,
        actualHash: b.actualHash,
        tampered: !onChain.verified,
      };
      if (!latestReport) {
        latestReport = report;
      }
      if (!onChain.verified) {
        integrityStatus = "TAMPERED";
        broadcast("BLOCKCHAIN_COMMITTED", {
          kind: "INTEGRITY_CHECK",
          integrityStatus,
          checkedBatchId: b.batchId,
          tampered: true,
        });
        return report;
      }
    }

    integrityStatus = "VERIFIED";
    broadcast("BLOCKCHAIN_COMMITTED", {
      kind: "INTEGRITY_CHECK",
      integrityStatus,
      checkedBatchId: latestReport ? latestReport.checkedBatchId : 0,
      tampered: false,
    });
    return latestReport;
  }

  async function simulateTamper(targetBatchId) {
    if (database.listBatches(1).length === 0) {
      await commitSensorBatch();
    }
    const tamperedInfo = database.tamperBatchRecord(
      targetBatchId ? Number(targetBatchId) : undefined
    );
    if (!tamperedInfo) {
      const err = new Error("Manipüle edilecek mühürlü batch bulunamadı.");
      err.statusCode = 404;
      throw err;
    }
    return {
      ok: true,
      message: "Demo amaçlı off-chain sensör kaydı manipüle edildi.",
      affectedBatchId: tamperedInfo.affectedBatchId,
      details: tamperedInfo,
    };
  }

  async function restoreDemoState() {
    const restoredCount = database.restoreTamperedRecords();
    for (const room of roomStates.values()) {
      if (room.sensors.smoke > 100) {
        room.sensors.smoke = 24;
      }
    }
    clearAlertsByPrefix("");
    let verifyRes = null;
    if (database.listBatches(1).length > 0) {
      verifyRes = await verifyIntegrity();
    } else {
      integrityStatus = "VERIFIED";
    }
    broadcast("STATE_SNAPSHOT", getState());
    return {
      ok: true,
      restoredRecords: restoredCount,
      integrityStatus,
      verification: verifyRes,
    };
  }

  async function triggerSmokeAnomaly(roomId = "kitchen") {
    const room = roomStates.get(roomId) || roomStates.get("kitchen");
    room.sensors.smoke = 420;
    database.insertSensorReading(room.id, room.sensors, new Date().toISOString());
    await evaluateRules(room);
    broadcast("SENSOR_UPDATE", {
      rooms: Array.from(roomStates.values()).map((r) => ({
        id: r.id,
        name: r.name,
        sensors: { ...r.sensors },
      })),
      unsealedRecordCount: database.getUnsealedCount(),
    });
    return {
      ok: true,
      roomId: room.id,
      smokePpm: room.sensors.smoke,
      alerts: Array.from(activeAlerts.values()),
    };
  }

  function getBlockchainLogs() {
    return {
      integrityStatus,
      batches: database.listBatches(25),
      criticalCommands: database.listCriticalCommands(25),
    };
  }

  function getMetrics() {
    const mem = process.memoryUsage();
    const avgControlMs = controlLatenciesMs.length
      ? Number(
          (
            controlLatenciesMs.reduce((a, b) => a + b, 0) /
            controlLatenciesMs.length
          ).toFixed(1)
        )
      : 4.2;

    const avgChainCommitMs = blockchainBridge.getAvgCommitLatencyMs() || 18.5;

    return {
      process: {
        rssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
        heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
        uptimeSec: Math.round(process.uptime()),
      },
      latency: {
        avgControlMs,
        avgChainCommitMs,
      },
      gasComparison: gasSummary,
    };
  }

  function startSimulation() {
    if (simTimer) {
      return;
    }
    // Initial tick so unsealed readings exist right away
    runSensorTick().catch((err) => console.error("Initial sensor tick error:", err));
    simTimer = setInterval(() => {
      runSensorTick().catch((err) => console.error("Sensor tick error:", err));
    }, sensorIntervalMs);
  }

  function stopSimulation() {
    if (simTimer) {
      clearInterval(simTimer);
      simTimer = null;
    }
  }

  return {
    getState,
    controlDevice,
    executeScene,
    runSensorTick,
    commitSensorBatch,
    verifyIntegrity,
    simulateTamper,
    restoreDemoState,
    triggerSmokeAnomaly,
    getBlockchainLogs,
    getMetrics,
    startSimulation,
    stopSimulation,
  };
}

module.exports = {
  createTwinEngine,
};
