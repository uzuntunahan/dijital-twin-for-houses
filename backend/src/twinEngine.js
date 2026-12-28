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

  // Initialize live sensor state per room with realistic room-type baselines
  const roomStates = new Map();
  for (const room of houseConfig.rooms || []) {
    const initialTemp =
      room.isOutdoor
        ? 19.4
        : room.id === "kitchen"
          ? 24.1
          : room.id === "bathroom"
            ? 23.8
            : room.id === "study_room"
              ? 22.4
              : 22.8;
    const initialHum =
      room.id === "bathroom"
        ? 64
        : room.id === "wc"
          ? 52
          : room.id === "kitchen"
            ? 50
            : room.isOutdoor
              ? 48
              : 45;
    const initialSmoke =
      room.isOutdoor ? 10 : room.id === "kitchen" ? 28 : 16;

    roomStates.set(room.id, {
      id: room.id,
      name: room.name,
      shortName: room.shortName || room.name,
      areaM2: room.areaM2 || 0,
      floorType: room.floorType || "wood",
      isOutdoor: Boolean(room.isOutdoor),
      position: room.position,
      size: room.size,
      color: room.color,
      hasWallTablet: Boolean(room.hasWallTablet),
      sensors: {
        temperature: initialTemp,
        humidity: initialHum,
        power_w: 0,
        motion: room.id === "living_room" || room.id === "entrance" || room.id === "hallway",
        smoke: initialSmoke,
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
    const room = roomStates.get(roomId);
    const baseStandby =
      room && room.isOutdoor
        ? 0
        : roomId === "wc" || roomId === "hallway"
          ? 5
          : 10;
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
        shortName: r.shortName,
        areaM2: r.areaM2,
        floorType: r.floorType,
        isOutdoor: r.isOutdoor,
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

    if (device.type === "light" || device.type === "curtain") {
      if (!nextState) {
        nextValue = 0;
      } else if (nextValue <= 0) {
        const cfgDev = (houseConfig.devices || []).find((d) => d.id === device.id);
        nextValue = cfgDev && cfgDev.defaultValue > 0 ? cfgDev.defaultValue : (device.type === "curtain" ? 100 : 80);
      } else {
        nextValue = clamp(nextValue, 0, 100);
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
    const skippedDevices = [];
    let remainingActiveDevices = [];
    let doorUnlocked = false;
    let message = null;

    if (action === "TOGGLE_DEVICE" && targetDeviceId) {
      const res = await controlDevice(targetDeviceId, {
        state,
        role,
        actor,
        source,
      });
      updatedDevices.push(res.device);
    } else if (action === "WELCOME_HOME") {
      for (const id of ["entrance_light", "hallway_light", "living_light", "living_curtain"]) {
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
    } else if (action === "ALL_CURTAINS_OFF" || action === "ALL_CURTAINS_ON") {
      const targetState = action === "ALL_CURTAINS_ON";
      for (const dev of devicesById.values()) {
        if (dev.type === "curtain" && dev.state !== targetState) {
          if ((ROLE_MAP[role] || 0) >= (ROLE_MAP[dev.minRole] || 1)) {
            const res = await controlDevice(dev.id, {
              state: targetState,
              role,
              actor,
              source,
            });
            updatedDevices.push(res.device);
          } else {
            skippedDevices.push({
              id: dev.id,
              name: dev.name,
              type: dev.type,
              minRole: dev.minRole,
              reason: "RBAC_DENIED",
            });
          }
        }
      }
      if (skippedDevices.length > 0) {
        const names = skippedDevices.map((d) => d.name).join(", ");
        message = targetState
          ? `Perdeler kısmen açıldı. Yetki nedeniyle değişmeyenler: ${names}.`
          : `Perdeler kısmen kapatıldı. Yetki nedeniyle açık kalanlar: ${names}.`;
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
          if (!dev.state) {
            if ((ROLE_MAP[role] || 0) >= ROLE_MAP.ADMIN) {
              const res = await controlDevice(dev.id, {
                state: true,
                role,
                actor,
                source,
              });
              updatedDevices.push(res.device);
            } else {
              skippedDevices.push({
                id: dev.id,
                name: dev.name,
                type: dev.type,
                minRole: dev.minRole,
                reason: "RBAC_DENIED",
              });
            }
          }
        } else if (dev.state) {
          if ((ROLE_MAP[role] || 0) >= (ROLE_MAP[dev.minRole] || 1)) {
            const res = await controlDevice(dev.id, {
              state: false,
              role,
              actor,
              source,
            });
            updatedDevices.push(res.device);
          } else {
            skippedDevices.push({
              id: dev.id,
              name: dev.name,
              type: dev.type,
              minRole: dev.minRole,
              reason: "RBAC_DENIED",
            });
          }
        }
      }

      remainingActiveDevices = Array.from(devicesById.values())
        .filter((d) => d.type !== "door_lock" && d.state)
        .map((d) => ({ id: d.id, name: d.name, type: d.type, minRole: d.minRole }));
      doorUnlocked = Array.from(devicesById.values()).some(
        (d) => d.type === "door_lock" && !d.state
      );

      if (remainingActiveDevices.length === 0 && !doorUnlocked) {
        message = "Evden çıkış uygulandı: Tüm cihazlar kapatıldı ve giriş kapısı kilitli.";
      } else {
        const parts = [];
        if (remainingActiveDevices.length > 0) {
          const names = remainingActiveDevices.map((d) => d.name).join(", ");
          parts.push(`Yetki nedeniyle açık kalanlar: ${names}.`);
        }
        if (doorUnlocked) {
          parts.push("Giriş kapısı kilitlenemedi (Yönetici gerekli).");
        }
        message = `Evden çıkış kısmen uygulandı (${updatedDevices.length} cihaz güncellendi). ${parts.join(" ")}`;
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
      skippedDevices,
      remainingActiveDevices,
      doorUnlocked,
      partial: skippedDevices.length > 0,
      ...(message ? { message } : {}),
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

    // 3. Bathroom / Wet-Area Humidity Control Rule (automatically turns ON exhaust fan)
    const humidityThreshold =
      houseConfig.sensors?.humidity?.highAlertThreshold || 75;
    if (room.sensors.humidity >= humidityThreshold) {
      raiseAlert({
        alertId: `humidity_${room.id}`,
        roomId: room.id,
        severity: "WARNING",
        message: `${room.name} nem oranı yüksek eşiği aştı (%${room.sensors.humidity} >= %${humidityThreshold})! Nem tahliye fanı otomatik başlatıldı.`,
      });

      for (const dev of devicesById.values()) {
        if (dev.roomId === room.id && dev.type === "fan" && !dev.state) {
          await controlDevice(dev.id, {
            state: true,
            role: "ADMIN",
            actor: "humidity-rule-engine",
            source: "AUTOMATION_RULE",
          });
        }
      }
    }

    // 4. Energy Saving Idle Motion Rule (turns off room light after prolonged absence, respecting 30s manual grace period)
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
      } else if (room.isOutdoor) {
        const deltaT = (Math.random() - 0.5) * 0.3;
        s.temperature = Number(clamp(s.temperature + deltaT, 17.5, 21.8).toFixed(1));
      } else {
        const deltaT = (Math.random() - 0.48) * 0.25;
        s.temperature = Number(clamp(s.temperature + deltaT, 19.5, 26.8).toFixed(1));
      }

      // Check if an exhaust fan is running in this room (e.g., bathroom_fan)
      let fanActive = false;
      for (const dev of devicesById.values()) {
        if (dev.roomId === room.id && dev.type === "fan" && dev.state) {
          fanActive = true;
        }
      }

      if (fanActive) {
        s.humidity = Math.round(clamp(s.humidity - 2.2, 42, 95));
      } else if (room.id === "bathroom") {
        const deltaH = (Math.random() - 0.42) * 1.8;
        s.humidity = Math.round(clamp(s.humidity + deltaH, 52, 74));
      } else {
        const deltaH = (Math.random() - 0.5) * 1.2;
        s.humidity = Math.round(clamp(s.humidity + deltaH, 36, 62));
      }

      // Natural motion toggling
      if (Math.random() < 0.2) {
        s.motion = !s.motion;
      }
      if (!s.motion) {
        noMotionStreak.set(room.id, (noMotionStreak.get(room.id) || 0) + 1);
      } else {
        noMotionStreak.set(room.id, 0);
      }

      // If not currently in a simulated smoke spike (>300), fluctuate within normal range
      if (s.smoke <= 300) {
        const minSmoke = room.isOutdoor ? 8 : 12;
        const maxSmoke = room.isOutdoor ? 18 : 55;
        const deltaSmoke = (Math.random() - 0.5) * 4;
        s.smoke = Math.round(clamp(s.smoke + deltaSmoke, minSmoke, maxSmoke));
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
        room.sensors.smoke = room.isOutdoor ? 10 : 24;
      }
      if (room.id === "bathroom" && room.sensors.humidity >= 75) {
        room.sensors.humidity = 62;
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

  async function triggerHumidityAnomaly(roomId = "bathroom") {
    const room = roomStates.get(roomId) || roomStates.get("bathroom");
    if (!room) {
      return { ok: false, message: "Oda bulunamadı." };
    }
    room.sensors.humidity = 82;
    database.insertSensorReading(room.id, room.sensors, new Date().toISOString());
    await evaluateRules(room);
    broadcast("SENSOR_UPDATE", {
      rooms: Array.from(roomStates.values()).map((r) => ({
        id: r.id,
        name: r.name,
        shortName: r.shortName,
        sensors: { ...r.sensors },
      })),
      unsealedRecordCount: database.getUnsealedCount(),
    });
    return {
      ok: true,
      roomId: room.id,
      humidity: room.sensors.humidity,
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
      : null;

    const rawCommitMs = blockchainBridge.getAvgCommitLatencyMs();
    const avgChainCommitMs = rawCommitMs ? rawCommitMs : null;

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
    triggerHumidityAnomaly,
    getBlockchainLogs,
    getMetrics,
    startSimulation,
    stopSimulation,
  };
}

module.exports = {
  createTwinEngine,
};
