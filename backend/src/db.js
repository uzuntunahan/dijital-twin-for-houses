const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

/**
 * Canonical serialization for a row from `sensor_readings`.
 * Any modification to temperature, humidity, power_w, motion, smoke, or timestamp
 * changes this canonical string and invalidates the SHA-256 batch seal.
 */
function canonicalizeReading(row) {
  return {
    id: Number(row.id),
    roomId: String(row.room_id),
    temperature: Number(Number(row.temperature).toFixed(2)),
    humidity: Number(Number(row.humidity).toFixed(2)),
    powerW: Number(Number(row.power_w).toFixed(2)),
    motion: Number(row.motion) ? 1 : 0,
    smoke: Number(Number(row.smoke).toFixed(2)),
    recordedAt: String(row.recorded_at),
  };
}

function computeBatchSha256(rows) {
  const canonicalArray = rows.map(canonicalizeReading);
  const json = JSON.stringify(canonicalArray);
  return "0x" + crypto.createHash("sha256").update(json).digest("hex");
}

function createDatabase(dbFilePath) {
  const resolvedPath =
    dbFilePath || path.resolve(__dirname, "../data/smart_twin.db");

  if (resolvedPath !== ":memory:") {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS devices (
      id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      state INTEGER NOT NULL,
      value REAL NOT NULL,
      power_watts REAL NOT NULL,
      min_role TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sensor_readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id TEXT NOT NULL,
      temperature REAL NOT NULL,
      humidity REAL NOT NULL,
      power_w REAL NOT NULL,
      motion INTEGER NOT NULL,
      smoke REAL NOT NULL,
      recorded_at TEXT NOT NULL,
      batch_id INTEGER DEFAULT NULL,
      original_temperature REAL DEFAULT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sensor_batch ON sensor_readings(batch_id);

    CREATE TABLE IF NOT EXISTS batches (
      batch_id INTEGER PRIMARY KEY,
      record_count INTEGER NOT NULL,
      sha256_hash TEXT NOT NULL,
      tx_hash TEXT NOT NULL,
      gas_used TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS critical_commands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      action TEXT NOT NULL,
      role TEXT NOT NULL,
      actor TEXT NOT NULL,
      source TEXT NOT NULL,
      tx_hash TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alerts (
      alert_id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL,
      severity TEXT NOT NULL,
      message TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
  `);

  const upsertDeviceStmt = db.prepare(`
    INSERT INTO devices (id, room_id, name, type, state, value, power_watts, min_role, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      state = excluded.state,
      value = excluded.value,
      updated_at = excluded.updated_at
  `);

  const insertDeviceIfMissingStmt = db.prepare(`
    INSERT OR IGNORE INTO devices (id, room_id, name, type, state, value, power_watts, min_role, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertReadingStmt = db.prepare(`
    INSERT INTO sensor_readings (room_id, temperature, humidity, power_w, motion, smoke, recorded_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const getUnsealedReadingsStmt = db.prepare(`
    SELECT id, room_id, temperature, humidity, power_w, motion, smoke, recorded_at
    FROM sensor_readings
    WHERE batch_id IS NULL
    ORDER BY id ASC
    LIMIT ?
  `);

  const countUnsealedReadingsStmt = db.prepare(`
    SELECT COUNT(*) AS cnt FROM sensor_readings WHERE batch_id IS NULL
  `);

  const getNextBatchIdStmt = db.prepare(`
    SELECT COALESCE(MAX(batch_id), 0) + 1 AS next_id FROM batches
  `);

  const insertBatchStmt = db.prepare(`
    INSERT INTO batches (batch_id, record_count, sha256_hash, tx_hash, gas_used, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const getReadingsByBatchStmt = db.prepare(`
    SELECT id, room_id, temperature, humidity, power_w, motion, smoke, recorded_at
    FROM sensor_readings
    WHERE batch_id = ?
    ORDER BY id ASC
  `);

  const getBatchByIdStmt = db.prepare(`
    SELECT batch_id, record_count, sha256_hash, tx_hash, gas_used, created_at
    FROM batches
    WHERE batch_id = ?
  `);

  const getLatestBatchStmt = db.prepare(`
    SELECT batch_id, record_count, sha256_hash, tx_hash, gas_used, created_at
    FROM batches
    ORDER BY batch_id DESC
    LIMIT 1
  `);

  const listBatchesStmt = db.prepare(`
    SELECT batch_id, record_count, sha256_hash, tx_hash, gas_used, created_at
    FROM batches
    ORDER BY batch_id DESC
    LIMIT ?
  `);

  const insertCriticalCommandStmt = db.prepare(`
    INSERT INTO critical_commands (device_id, action, role, actor, source, tx_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const listCriticalCommandsStmt = db.prepare(`
    SELECT device_id, action, role, actor, source, tx_hash, created_at
    FROM critical_commands
    ORDER BY id DESC
    LIMIT ?
  `);

  return {
    db,
    computeBatchSha256,

    seedDevicesFromConfig(devicesConfig) {
      const now = new Date().toISOString();
      const validIds = devicesConfig.map((d) => d.id);
      if (validIds.length > 0) {
        const placeholders = validIds.map(() => "?").join(", ");
        db.prepare(`DELETE FROM devices WHERE id NOT IN (${placeholders})`).run(
          ...validIds
        );
      }
      for (const dev of devicesConfig) {
        insertDeviceIfMissingStmt.run(
          dev.id,
          dev.roomId,
          dev.name,
          dev.type,
          dev.defaultState ? 1 : 0,
          Number(dev.defaultValue),
          Number(dev.powerWatts),
          dev.minRole,
          now
        );
      }
      return this.getAllDevices();
    },

    getAllDevices() {
      const rows = db
        .prepare(
          `SELECT id, room_id, name, type, state, value, power_watts, min_role, updated_at FROM devices ORDER BY rowid ASC`
        )
        .all();
      return rows.map((r) => ({
        id: r.id,
        roomId: r.room_id,
        name: r.name,
        type: r.type,
        state: Boolean(r.state),
        value: Number(r.value),
        powerWatts: Number(r.power_watts),
        minRole: r.min_role,
      }));
    },

    updateDevice(device) {
      const now = new Date().toISOString();
      upsertDeviceStmt.run(
        device.id,
        device.roomId,
        device.name,
        device.type,
        device.state ? 1 : 0,
        Number(device.value),
        Number(device.powerWatts),
        device.minRole,
        now
      );
    },

    insertSensorReading(roomId, sensors, recordedAt) {
      insertReadingStmt.run(
        roomId,
        Number(Number(sensors.temperature).toFixed(2)),
        Number(Number(sensors.humidity).toFixed(2)),
        Number(Number(sensors.power_w).toFixed(2)),
        sensors.motion ? 1 : 0,
        Number(Number(sensors.smoke).toFixed(2)),
        recordedAt
      );
    },

    getUnsealedCount() {
      const row = countUnsealedReadingsStmt.get();
      return Number(row.cnt);
    },

    prepareNextBatch(maxRecords = 100) {
      const rows = getUnsealedReadingsStmt.all(maxRecords);
      if (!rows.length) {
        return null;
      }
      const nextRow = getNextBatchIdStmt.get();
      const batchId = Number(nextRow.next_id);
      const sha256Hash = computeBatchSha256(rows);
      return {
        batchId,
        rows,
        recordCount: rows.length,
        sha256Hash,
      };
    },

    finalizeBatch({ batchId, rows, sha256Hash, txHash, gasUsed }) {
      const createdAt = new Date().toISOString();
      db.exec("BEGIN");
      try {
        insertBatchStmt.run(
          batchId,
          rows.length,
          sha256Hash,
          txHash,
          String(gasUsed),
          createdAt
        );
        const markStmt = db.prepare(
          `UPDATE sensor_readings SET batch_id = ? WHERE id = ?`
        );
        for (const r of rows) {
          markStmt.run(batchId, r.id);
        }
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }

      return {
        batchId,
        recordCount: rows.length,
        sha256Hash,
        txHash,
        gasUsed: String(gasUsed),
        createdAt,
      };
    },

    getBatchForVerification(batchId) {
      const batch = batchId
        ? getBatchByIdStmt.get(batchId)
        : getLatestBatchStmt.get();
      if (!batch) {
        return null;
      }
      const rows = getReadingsByBatchStmt.all(batch.batch_id);
      const actualHash = computeBatchSha256(rows);
      return {
        batchId: Number(batch.batch_id),
        recordCount: Number(batch.record_count),
        expectedHash: batch.sha256_hash,
        actualHash,
        txHash: batch.tx_hash,
        gasUsed: batch.gas_used,
        createdAt: batch.created_at,
      };
    },

    getAllSealedBatches() {
      return db
        .prepare(
          `SELECT batch_id, record_count, sha256_hash, tx_hash, gas_used, created_at FROM batches ORDER BY batch_id DESC`
        )
        .all();
    },

    tamperBatchRecord(targetBatchId) {
      const batch = targetBatchId
        ? getBatchByIdStmt.get(targetBatchId)
        : getLatestBatchStmt.get();
      if (!batch) {
        return null;
      }
      const firstRow = db
        .prepare(
          `SELECT id, room_id, temperature, original_temperature FROM sensor_readings WHERE batch_id = ? ORDER BY id ASC LIMIT 1`
        )
        .get(batch.batch_id);

      if (!firstRow) {
        return null;
      }

      const originalTemp =
        firstRow.original_temperature !== null
          ? Number(firstRow.original_temperature)
          : Number(firstRow.temperature);
      const fakeTemp = Number((originalTemp + 14.5).toFixed(2));

      db.prepare(
        `UPDATE sensor_readings SET original_temperature = COALESCE(original_temperature, temperature), temperature = ? WHERE id = ?`
      ).run(fakeTemp, firstRow.id);

      return {
        affectedBatchId: Number(batch.batch_id),
        readingId: Number(firstRow.id),
        roomId: firstRow.room_id,
        originalTemperature: originalTemp,
        tamperedTemperature: fakeTemp,
      };
    },

    restoreTamperedRecords() {
      const result = db
        .prepare(
          `UPDATE sensor_readings SET temperature = original_temperature, original_temperature = NULL WHERE original_temperature IS NOT NULL`
        )
        .run();
      return Number(result.changes || 0);
    },

    listBatches(limit = 20) {
      return listBatchesStmt.all(limit).map((b) => ({
        batchId: Number(b.batch_id),
        recordCount: Number(b.record_count),
        sha256Hash: b.sha256_hash,
        txHash: b.tx_hash,
        gasUsed: String(b.gas_used),
        createdAt: b.created_at,
      }));
    },

    insertCriticalCommand({ deviceId, action, role, actor, source, txHash }) {
      const createdAt = new Date().toISOString();
      insertCriticalCommandStmt.run(
        deviceId,
        action,
        role,
        actor || "tablet-kiosk-01",
        source || "TABLET_3D",
        txHash || null,
        createdAt
      );
      return {
        deviceId,
        action,
        role,
        source: source || "TABLET_3D",
        txHash: txHash || null,
        timestamp: createdAt,
      };
    },

    listCriticalCommands(limit = 25) {
      return listCriticalCommandsStmt.all(limit).map((c) => ({
        deviceId: c.device_id,
        action: c.action,
        role: c.role,
        source: c.source,
        txHash: c.tx_hash,
        timestamp: c.created_at,
      }));
    },

    close() {
      db.close();
    },
  };
}

module.exports = {
  createDatabase,
  computeBatchSha256,
  canonicalizeReading,
};
