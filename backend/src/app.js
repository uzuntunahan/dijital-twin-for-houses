const fs = require("fs");
const http = require("http");
const path = require("path");
const express = require("express");
const cors = require("cors");
const { WebSocketServer } = require("ws");
const { createDatabase } = require("./db");
const { createBlockchainBridge } = require("./blockchainBridge");
const { createTwinEngine } = require("./twinEngine");

async function createSmartHomeServer({
  dbFilePath,
  rpcUrl,
  sensorIntervalMs = 2000,
  autoBatchThreshold = 20,
  autoStartSimulation = true,
} = {}) {
  const houseConfigPath = path.resolve(
    __dirname,
    "../../shared/houseConfig.json"
  );
  const houseConfig = JSON.parse(fs.readFileSync(houseConfigPath, "utf8"));

  const database = createDatabase(dbFilePath);
  const blockchainBridge = await createBlockchainBridge({ houseConfig, rpcUrl });

  const app = express();
  app.use(cors());
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  function broadcast(type, payload) {
    const message = JSON.stringify({
      type,
      payload,
      timestamp: new Date().toISOString(),
    });
    for (const client of wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }

  const engine = createTwinEngine({
    houseConfig,
    database,
    blockchainBridge,
    onBroadcast: broadcast,
    sensorIntervalMs,
    autoBatchThreshold,
  });

  wss.on("connection", (ws) => {
    ws.send(
      JSON.stringify({
        type: "STATE_SNAPSHOT",
        payload: engine.getState(),
        timestamp: new Date().toISOString(),
      })
    );
  });

  // 1. GET /api/state
  app.get("/api/state", (_req, res) => {
    res.json(engine.getState());
  });

  // 2. POST /api/devices/:deviceId/control
  app.post("/api/devices/:deviceId/control", async (req, res) => {
    try {
      const result = await engine.controlDevice(req.params.deviceId, req.body || {});
      res.json(result);
    } catch (err) {
      const status = err.statusCode || 500;
      res.status(status).json({
        ok: false,
        error: err.code || "INTERNAL_ERROR",
        message: err.message,
      });
    }
  });

  // 3. POST /api/scenes/execute (for MR gestures and Turkish voice scenes)
  app.post("/api/scenes/execute", async (req, res) => {
    try {
      const result = await engine.executeScene(req.body || {});
      res.json(result);
    } catch (err) {
      const status = err.statusCode || 500;
      res.status(status).json({
        ok: false,
        error: err.code || "SCENE_ERROR",
        message: err.message,
      });
    }
  });

  // 4. GET /api/blockchain/logs
  app.get("/api/blockchain/logs", (_req, res) => {
    res.json(engine.getBlockchainLogs());
  });

  // 5. POST /api/blockchain/commit-batch
  app.post("/api/blockchain/commit-batch", async (_req, res) => {
    try {
      const result = await engine.commitSensorBatch();
      res.json(result);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: "BATCH_COMMIT_FAILED",
        message: err.message,
      });
    }
  });

  // 6. POST /api/blockchain/verify
  app.post("/api/blockchain/verify", async (req, res) => {
    try {
      const result = await engine.verifyIntegrity(req.body?.batchId);
      res.json(result);
    } catch (err) {
      res.status(err.statusCode || 500).json({
        ok: false,
        error: "VERIFY_FAILED",
        message: err.message,
      });
    }
  });

  // 7. POST /api/demo/tamper
  app.post("/api/demo/tamper", async (req, res) => {
    try {
      const result = await engine.simulateTamper(req.body?.batchId);
      res.json(result);
    } catch (err) {
      res.status(err.statusCode || 500).json({
        ok: false,
        error: "TAMPER_FAILED",
        message: err.message,
      });
    }
  });

  // 8. POST /api/demo/restore (resets tampered SQLite rows & demo alerts)
  app.post("/api/demo/restore", async (_req, res) => {
    try {
      const result = await engine.restoreDemoState();
      res.json(result);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: "RESTORE_FAILED",
        message: err.message,
      });
    }
  });

  // 9. POST /api/demo/smoke (simulates smoke > 300 ppm anomaly & safety cutoff)
  app.post("/api/demo/smoke", async (req, res) => {
    try {
      const result = await engine.triggerSmokeAnomaly(req.body?.roomId || "kitchen");
      res.json(result);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: "SMOKE_DEMO_FAILED",
        message: err.message,
      });
    }
  });

  // 9b. POST /api/demo/humidity (simulates bathroom humidity >= 75% & auto exhaust fan)
  app.post("/api/demo/humidity", async (req, res) => {
    try {
      const result = await engine.triggerHumidityAnomaly(req.body?.roomId || "bathroom");
      res.json(result);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: "HUMIDITY_DEMO_FAILED",
        message: err.message,
      });
    }
  });

  // 10. GET /api/metrics
  app.get("/api/metrics", (_req, res) => {
    res.json(engine.getMetrics());
  });

  if (autoStartSimulation) {
    engine.startSimulation();
  }

  async function close() {
    engine.stopSimulation();
    for (const client of wss.clients) {
      client.terminate();
    }
    await new Promise((resolve) => wss.close(resolve));
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
    database.close();
  }

  return {
    app,
    server,
    wss,
    engine,
    database,
    blockchainBridge,
    close,
  };
}

module.exports = {
  createSmartHomeServer,
};
