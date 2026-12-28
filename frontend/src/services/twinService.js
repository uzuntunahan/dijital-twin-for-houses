import houseConfig from '../../../shared/houseConfig.json';
import benchmarkResults from '../../../blockchain/benchmark-results.json';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';

export const ROLE_LEVEL = {
  GUEST: 1,
  RESIDENT: 2,
  ADMIN: 3,
};

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return (
    '0x' +
    Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  );
}

function randomHex(len = 64) {
  const chars = '0123456789abcdef';
  let out = '0x';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function buildInitialState() {
  const devices = houseConfig.devices.map((d) => ({
    ...d,
    state: d.defaultState,
    value: d.defaultValue,
  }));

  const rooms = houseConfig.rooms.map((r) => {
    const activePower = devices
      .filter((d) => d.roomId === r.id && d.state)
      .reduce((sum, d) => sum + d.powerWatts, 0);
    return {
      ...r,
      sensors: {
        temperature: r.isOutdoor
          ? 19.4
          : r.id === 'kitchen'
          ? 24.1
          : r.id === 'bathroom'
          ? 23.8
          : 22.8,
        humidity:
          r.id === 'bathroom'
            ? 64
            : r.id === 'wc'
            ? 52
            : r.id === 'kitchen'
            ? 50
            : 45,
        power_w: activePower,
        motion: r.id === 'living_room' || r.id === 'entrance' || r.id === 'hallway',
        smoke: r.isOutdoor ? 10 : 20,
      },
    };
  });

  const initialOffChainLog = rooms.map((r) => ({
    roomId: r.id,
    ...r.sensors,
    ts: new Date().toISOString(),
  }));

  return {
    mode: 'MOCK',
    connected: false,
    timestamp: new Date().toISOString(),
    rooms,
    devices,
    alerts: [],
    powerHistory: [],
    offChainRecords: initialOffChainLog,
    sealedBatchRecords: [],
    blockchain: {
      network: 'hardhat-local (demo-sim)',
      contractAddress: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
      lastBatchId: 0,
      lastBatchTxHash: null,
      integrityStatus: 'VERIFIED',
    },
    batches: [],
    criticalCommands: [],
    metrics: {
      avgControlMs: null,
      avgChainCommitMs: null,
    },
  };
}

class TwinService {
  constructor() {
    this.state = buildInitialState();
    this.listeners = new Set();
    this.ws = null;
    this.simTimer = null;
    this.reconnectTimer = null;
    this.controlSamples = [];
  }

  getHouseConfig() {
    return houseConfig;
  }

  getBenchmarkResults() {
    return benchmarkResults;
  }

  getState() {
    return this.state;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  emit() {
    const snapshot = { ...this.state };
    for (const fn of this.listeners) {
      fn(snapshot);
    }
  }

  async connect() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1400);

    try {
      const res = await fetch(`${API_BASE}/api/state`, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const liveData = await res.json();
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.applyLiveSnapshot(liveData);
      await Promise.all([this.refreshBlockchainLogs(), this.refreshMetrics()]);
      this.openWebSocket();
      return;
    } catch {
      clearTimeout(timeout);
      this.startMockSimulator();
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimer || this.state.mode === 'LIVE') return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.state.mode !== 'LIVE') {
        this.connect();
      }
    }, 5000);
  }

  applyLiveSnapshot(liveData) {
    const mergedRooms = houseConfig.rooms.map((cfgRoom) => {
      const liveRoom = (liveData.rooms || []).find((r) => r.id === cfgRoom.id);
      return {
        ...cfgRoom,
        sensors: liveRoom?.sensors || {
          temperature: 22.5,
          humidity: 45,
          power_w: 0,
          motion: false,
          smoke: 18,
        },
      };
    });

    const mergedDevices = houseConfig.devices.map((cfgDev) => {
      const liveDev = (liveData.devices || []).find((d) => d.id === cfgDev.id);
      return liveDev ? { ...cfgDev, ...liveDev } : { ...cfgDev, state: cfgDev.defaultState, value: cfgDev.defaultValue };
    });

    const totalPower = mergedRooms.reduce((s, r) => s + (r.sensors?.power_w || 0), 0);
    const nextHistory = [...this.state.powerHistory, { ts: new Date().toLocaleTimeString('tr-TR'), power: totalPower }].slice(-30);

    this.state = {
      ...this.state,
      mode: 'LIVE',
      connected: true,
      timestamp: liveData.timestamp || new Date().toISOString(),
      rooms: mergedRooms,
      devices: mergedDevices,
      alerts: liveData.alerts || [],
      powerHistory: nextHistory,
      blockchain: {
        ...this.state.blockchain,
        ...(liveData.blockchain || {}),
      },
    };
    this.emit();
  }

  openWebSocket() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
    }

    try {
      const ws = new WebSocket(WS_URL);
      this.ws = ws;

      ws.onopen = () => {
        if (this.simTimer) {
          clearInterval(this.simTimer);
          this.simTimer = null;
        }
        this.state.mode = 'LIVE';
        this.state.connected = true;
        this.emit();
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          this.handleWsMessage(msg);
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        this.ws = null;
        this.startMockSimulator();
        this.scheduleReconnect();
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      this.startMockSimulator();
    }
  }

  handleWsMessage(msg) {
    if (!msg || !msg.type) return;

    if (msg.type === 'STATE_SNAPSHOT' && msg.payload) {
      this.applyLiveSnapshot(msg.payload);
      return;
    }

    if (msg.type === 'SENSOR_UPDATE' && msg.payload?.rooms) {
      const updatedRooms = this.state.rooms.map((room) => {
        const incoming = msg.payload.rooms.find((r) => r.id === room.id);
        return incoming ? { ...room, sensors: incoming.sensors } : room;
      });
      const totalPower = updatedRooms.reduce((s, r) => s + (r.sensors?.power_w || 0), 0);
      this.state = {
        ...this.state,
        timestamp: msg.timestamp || new Date().toISOString(),
        rooms: updatedRooms,
        powerHistory: [...this.state.powerHistory, { ts: new Date().toLocaleTimeString('tr-TR'), power: totalPower }].slice(-30),
      };
      this.emit();
      return;
    }

    if (msg.type === 'DEVICE_CHANGED' && msg.payload?.device) {
      const changed = msg.payload.device;
      const roomPowerW = msg.payload.roomPowerW;
      this.state = {
        ...this.state,
        devices: this.state.devices.map((d) => (d.id === changed.id ? { ...d, ...changed } : d)),
        rooms:
          typeof roomPowerW === 'number'
            ? this.state.rooms.map((r) =>
                r.id === changed.roomId
                  ? { ...r, sensors: { ...r.sensors, power_w: roomPowerW } }
                  : r
              )
            : this.state.rooms,
      };
      this.emit();
      return;
    }

    if (msg.type === 'ALERT_TRIGGERED' && msg.payload) {
      const exists = this.state.alerts.some((a) => a.alertId === msg.payload.alertId);
      if (!exists) {
        this.state = {
          ...this.state,
          alerts: [msg.payload, ...this.state.alerts].slice(0, 10),
        };
        this.emit();
      }
      return;
    }

    if (msg.type === 'BLOCKCHAIN_COMMITTED') {
      this.refreshBlockchainLogs();
    }
  }

  startMockSimulator() {
    if (this.simTimer) return;
    this.state = {
      ...this.state,
      mode: 'MOCK',
      connected: false,
    };

    const initialTotal = this.state.rooms.reduce((s, r) => s + (r.sensors?.power_w || 0), 0);
    if (this.state.powerHistory.length === 0) {
      this.state.powerHistory = [{ ts: new Date().toLocaleTimeString('tr-TR'), power: initialTotal }];
    }
    this.emit();

    this.simTimer = setInterval(() => {
      const now = new Date();
      const updatedRooms = this.state.rooms.map((room) => {
        const roomDevices = this.state.devices.filter((d) => d.roomId === room.id);
        const acOn = roomDevices.some((d) => d.type === 'ac' && d.state);
        const fanOn = roomDevices.some((d) => d.type === 'fan' && d.state);
        const basePower = roomDevices
          .filter((d) => d.state)
          .reduce((sum, d) => sum + d.powerWatts, 0);

        const jitterTemp = room.isOutdoor
          ? (Math.random() - 0.5) * 0.3
          : (Math.random() - 0.5) * 0.35 + (acOn ? -0.15 : 0.05);
        const nextTemp = Number(
          Math.min(room.isOutdoor ? 22 : 31, Math.max(room.isOutdoor ? 17.5 : 18.5, room.sensors.temperature + jitterTemp)).toFixed(1)
        );
        const nextHum = fanOn
          ? Math.round(Math.max(42, room.sensors.humidity - 2.0))
          : room.id === 'bathroom'
          ? Math.round(Math.min(74, Math.max(52, room.sensors.humidity + (Math.random() - 0.42) * 1.6)))
          : Math.round(Math.min(68, Math.max(35, room.sensors.humidity + (Math.random() - 0.5) * 1.4)));
        const nextPower = Math.max(0, Math.round(basePower + (basePower > 0 ? (Math.random() - 0.5) * 10 : 0)));

        const nextSmoke =
          room.sensors.smoke > 100
            ? room.sensors.smoke
            : room.isOutdoor
            ? Math.round(8 + Math.random() * 10)
            : Math.round(16 + Math.random() * 14);

        return {
          ...room,
          sensors: {
            ...room.sensors,
            temperature: nextTemp,
            humidity: nextHum,
            power_w: nextPower,
            smoke: nextSmoke,
          },
        };
      });

      const totalPower = updatedRooms.reduce((s, r) => s + r.sensors.power_w, 0);
      const batchAppend = updatedRooms.map((r) => ({
        roomId: r.id,
        ...r.sensors,
        ts: now.toISOString(),
      }));

      this.state = {
        ...this.state,
        timestamp: now.toISOString(),
        rooms: updatedRooms,
        powerHistory: [
          ...this.state.powerHistory,
          { ts: now.toLocaleTimeString('tr-TR'), power: totalPower },
        ].slice(-30),
        offChainRecords: [...this.state.offChainRecords, ...batchAppend].slice(-120),
      };
      this.emit();
    }, 2000);
  }

  async refreshBlockchainLogs() {
    if (this.state.mode !== 'LIVE') return;
    try {
      const res = await fetch(`${API_BASE}/api/blockchain/logs`);
      if (!res.ok) return;
      const data = await res.json();
      const batches = data.batches || [];
      const latestBatch = batches[0];
      this.state = {
        ...this.state,
        batches,
        criticalCommands: data.criticalCommands || [],
        blockchain: {
          ...this.state.blockchain,
          integrityStatus: data.integrityStatus || this.state.blockchain.integrityStatus,
          ...(latestBatch
            ? { lastBatchId: latestBatch.batchId, lastBatchTxHash: latestBatch.txHash }
            : {}),
        },
      };
      this.emit();
    } catch {
      // ignore
    }
  }

  async refreshMetrics() {
    if (this.state.mode !== 'LIVE') return;
    try {
      const res = await fetch(`${API_BASE}/api/metrics`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.latency) {
        this.state = {
          ...this.state,
          metrics: {
            ...this.state.metrics,
            avgControlMs: data.latency.avgControlMs ?? null,
            avgChainCommitMs: data.latency.avgChainCommitMs ?? null,
          },
        };
        this.emit();
      }
    } catch {
      // ignore
    }
  }

  async controlDevice(deviceId, { state, value, role = 'RESIDENT', actor = 'tablet-kiosk-01', source = 'TABLET_3D' }) {
    const start = performance.now();

    if (this.state.mode === 'LIVE') {
      try {
        const res = await fetch(`${API_BASE}/api/devices/${deviceId}/control`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state, value, role, actor, source }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, ...data };
        }
        this.state = {
          ...this.state,
          devices: this.state.devices.map((d) =>
            d.id === deviceId
              ? { ...d, state: data.device?.state ?? state, value: data.device?.value ?? value ?? d.value }
              : d
          ),
        };
        this.emit();
        this.refreshMetrics();
        return data;
      } catch (err) {
        return { ok: false, error: 'NETWORK_ERROR', message: err.message };
      }
    }

    // MOCK / DEMO mode with real RBAC enforcement
    const device = this.state.devices.find((d) => d.id === deviceId);
    if (!device) {
      return { ok: false, error: 'NOT_FOUND', message: 'Cihaz bulunamadı.' };
    }

    if ((ROLE_LEVEL[role] || 0) < (ROLE_LEVEL[device.minRole] || 1)) {
      return {
        ok: false,
        error: 'RBAC_DENIED',
        message: `Bu cihaz (${device.name}) için en az ${device.minRole} yetkisi gereklidir.`,
      };
    }

    const nextState = typeof state === 'boolean' ? state : device.state;
    const nextValue = value !== undefined ? value : device.value;

    const updatedDevices = this.state.devices.map((d) =>
      d.id === deviceId ? { ...d, state: nextState, value: nextValue } : d
    );

    const updatedRooms = this.state.rooms.map((room) => {
      if (room.id !== device.roomId) return room;
      const roomPower = updatedDevices
        .filter((d) => d.roomId === room.id && d.state)
        .reduce((s, d) => s + d.powerWatts, 0);
      return {
        ...room,
        sensors: {
          ...room.sensors,
          power_w: roomPower,
        },
      };
    });

    let txHash = null;
    let criticalCommands = this.state.criticalCommands;
    if (device.type === 'door_lock' || device.minRole === 'ADMIN') {
      txHash = randomHex(64);
      criticalCommands = [
        {
          deviceId: device.id,
          action: nextState ? 'LOCKED' : 'UNLOCKED',
          role,
          source,
          txHash,
          timestamp: new Date().toISOString(),
        },
        ...criticalCommands,
      ].slice(0, 15);
    }

    const latencyMs = Number((performance.now() - start + 3.2).toFixed(1));
    this.controlSamples = [...this.controlSamples, latencyMs].slice(-20);
    const avgControlMs = Number(
      (this.controlSamples.reduce((a, b) => a + b, 0) / this.controlSamples.length).toFixed(1)
    );

    this.state = {
      ...this.state,
      devices: updatedDevices,
      rooms: updatedRooms,
      criticalCommands,
      metrics: {
        ...this.state.metrics,
        avgControlMs,
      },
    };
    this.emit();

    return {
      ok: true,
      device: { id: deviceId, state: nextState, value: nextValue },
      latencyMs,
      blockchainTxHash: txHash,
    };
  }

  async triggerScene(action, { role = 'RESIDENT', source = 'TABLET_3D' } = {}) {
    const labels = {
      WELCOME_HOME: 'Hoş Geldin Modu: Antre, koridor, salon ışıkları ve perde açıldı.',
      ALL_LIGHTS_OFF: 'Evden Çıkış Modu: Tüm ışıklar kapatıldı.',
      ALL_LIGHTS_ON: 'Tüm aydınlatmalar açıldı.',
      ALL_CURTAINS_ON: 'Tüm akıllı perdeler açıldı.',
      ALL_CURTAINS_OFF: 'Tüm akıllı perdeler kapatıldı.',
      AWAY_MODE: 'Dışarıda Modu: Işıklar, klimalar ve perdeler kapatıldı.',
    };

    if (this.state.mode === 'LIVE') {
      try {
        const res = await fetch(`${API_BASE}/api/scenes/execute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, role, source }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, message: data.message || 'Sahne çalıştırılamadı.' };
        }
        return {
          ok: true,
          message: data.message || labels[action] || 'Sahne uygulandı.',
          partial: Boolean(data.partial),
          remainingActiveDevices: data.remainingActiveDevices || [],
        };
      } catch (err) {
        return { ok: false, message: err.message };
      }
    }

    if (action === 'WELCOME_HOME') {
      await this.controlDevice('entrance_light', { state: true, role, source });
      await this.controlDevice('hallway_light', { state: true, role, source });
      await this.controlDevice('living_light', { state: true, role, source });
      await this.controlDevice('living_curtain', { state: true, value: 100, role, source });
      return { ok: true, message: labels.WELCOME_HOME };
    }

    if (action === 'ALL_CURTAINS_ON' || action === 'ALL_CURTAINS_OFF') {
      const targetState = action === 'ALL_CURTAINS_ON';
      const curtains = this.state.devices.filter((d) => d.type === 'curtain');
      const skipped = [];
      for (const c of curtains) {
        const res = await this.controlDevice(c.id, {
          state: targetState,
          value: targetState ? 100 : 0,
          role,
          source,
        });
        if (!res.ok) skipped.push(c.name);
      }
      if (skipped.length > 0) {
        return {
          ok: true,
          partial: true,
          message: targetState
            ? `Perdeler kısmen açıldı. Yetki nedeniyle değişmeyenler: ${skipped.join(', ')}.`
            : `Perdeler kısmen kapatıldı. Yetki nedeniyle açık kalanlar: ${skipped.join(', ')}.`,
        };
      }
      return { ok: true, message: labels[action] };
    }

    if (action === 'ALL_LIGHTS_OFF') {
      const lights = this.state.devices.filter((d) => d.type === 'light');
      for (const light of lights) {
        await this.controlDevice(light.id, { state: false, role, source });
      }
      return { ok: true, message: 'Evden Çıkış Modu: Tüm ışıklar kapatıldı.' };
    }

    if (action === 'ALL_LIGHTS_ON') {
      const lights = this.state.devices.filter((d) => d.type === 'light');
      for (const light of lights) {
        await this.controlDevice(light.id, { state: true, role, source });
      }
      return { ok: true, message: 'Tüm aydınlatmalar açıldı.' };
    }

    if (action === 'AWAY_MODE') {
      let updatedCount = 0;
      for (const d of this.state.devices) {
        if (d.type !== 'door_lock' && d.state) {
          const res = await this.controlDevice(d.id, { state: false, value: 0, role, source });
          if (res.ok) updatedCount += 1;
        }
      }
      const lockDev = this.state.devices.find((d) => d.type === 'door_lock');
      if (lockDev && !lockDev.state) {
        const lockRes = await this.controlDevice(lockDev.id, { state: true, role, source });
        if (lockRes.ok) updatedCount += 1;
      }

      const remainingActiveDevices = this.state.devices
        .filter((d) => d.type !== 'door_lock' && d.state)
        .map((d) => ({ id: d.id, name: d.name, type: d.type, minRole: d.minRole }));
      const doorUnlocked = this.state.devices.some((d) => d.type === 'door_lock' && !d.state);

      if (remainingActiveDevices.length === 0 && !doorUnlocked) {
        return {
          ok: true,
          partial: false,
          remainingActiveDevices,
          message: 'Evden çıkış uygulandı: Tüm cihazlar kapatıldı ve giriş kapısı kilitli.',
        };
      }

      const parts = [];
      if (remainingActiveDevices.length > 0) {
        parts.push(
          `Yetki nedeniyle açık kalanlar: ${remainingActiveDevices.map((d) => d.name).join(', ')}.`
        );
      }
      if (doorUnlocked) {
        parts.push('Giriş kapısı kilitlenemedi (Yönetici gerekli).');
      }
      return {
        ok: true,
        partial: true,
        remainingActiveDevices,
        message: `Evden çıkış kısmen uygulandı (${updatedCount} cihaz güncellendi). ${parts.join(' ')}`,
      };
    }

    return { ok: false, message: 'Bilinmeyen sahne komutu.' };
  }

  async commitBatch() {
    if (this.state.mode === 'LIVE') {
      try {
        const res = await fetch(`${API_BASE}/api/blockchain/commit-batch`, { method: 'POST' });
        const data = await res.json();
        await Promise.all([this.refreshBlockchainLogs(), this.refreshMetrics()]);
        return data;
      } catch (err) {
        return { ok: false, message: err.message };
      }
    }

    const batchId = this.state.blockchain.lastBatchId + 1;
    const recordsToSeal = this.state.offChainRecords.slice(-20);
    const serialized = JSON.stringify(recordsToSeal);
    const sha256Hash = await sha256Hex(serialized);
    const txHash = randomHex(64);

    const newBatch = {
      batchId,
      recordCount: recordsToSeal.length,
      sha256Hash,
      txHash,
      gasUsed: '49209',
      createdAt: new Date().toISOString(),
    };

    this.state = {
      ...this.state,
      sealedBatchRecords: JSON.parse(serialized),
      batches: [newBatch, ...this.state.batches].slice(0, 10),
      blockchain: {
        ...this.state.blockchain,
        lastBatchId: batchId,
        lastBatchTxHash: txHash,
        integrityStatus: 'VERIFIED',
      },
    };
    this.emit();
    return { ok: true, ...newBatch };
  }

  async verifyIntegrity() {
    if (this.state.mode === 'LIVE') {
      try {
        const res = await fetch(`${API_BASE}/api/blockchain/verify`, { method: 'POST' });
        const data = await res.json();
        this.state = {
          ...this.state,
          blockchain: {
            ...this.state.blockchain,
            integrityStatus: data.integrityStatus || (data.tampered ? 'TAMPERED' : 'VERIFIED'),
          },
        };
        this.emit();
        return data;
      } catch (err) {
        return { ok: false, tampered: false, message: err.message };
      }
    }

    if (this.state.batches.length === 0) {
      await this.commitBatch();
    }

    const latestBatch = this.state.batches[0];
    const actualHash = await sha256Hex(JSON.stringify(this.state.sealedBatchRecords));
    const tampered = actualHash !== latestBatch.sha256Hash;
    const integrityStatus = tampered ? 'TAMPERED' : 'VERIFIED';

    this.state = {
      ...this.state,
      blockchain: {
        ...this.state.blockchain,
        integrityStatus,
      },
    };
    this.emit();

    return {
      ok: true,
      integrityStatus,
      checkedBatchId: latestBatch.batchId,
      expectedHash: latestBatch.sha256Hash,
      actualHash,
      tampered,
    };
  }

  async simulateTamper() {
    if (this.state.mode === 'LIVE') {
      try {
        const res = await fetch(`${API_BASE}/api/demo/tamper`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            batchId: this.state.blockchain.lastBatchId || undefined,
          }),
        });
        return await res.json();
      } catch (err) {
        return { ok: false, message: err.message };
      }
    }

    if (this.state.batches.length === 0) {
      await this.commitBatch();
    }

    const mutated = this.state.sealedBatchRecords.map((rec, idx) =>
      idx === 0 ? { ...rec, power_w: rec.power_w + 9999, _tampered: true } : rec
    );

    this.state = {
      ...this.state,
      sealedBatchRecords: mutated,
    };
    this.emit();

    return {
      ok: true,
      message: 'Demo amaçlı off-chain sensör kaydı değiştirildi. Şimdi "Doğrula" butonuna basın.',
      affectedBatchId: this.state.batches[0].batchId,
    };
  }

  async triggerSmokeTest(roomId = 'kitchen') {
    if (this.state.mode === 'LIVE') {
      try {
        const res = await fetch(`${API_BASE}/api/demo/smoke`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId }),
        });
        return await res.json();
      } catch {
        // fallback to local preview alert below
      }
    }

    const updatedRooms = this.state.rooms.map((r) =>
      r.id === roomId
        ? { ...r, sensors: { ...r.sensors, smoke: 420 } }
        : r
    );
    const alert = {
      alertId: `smoke-${Date.now()}`,
      roomId,
      severity: 'CRITICAL',
      message: `Mutfak duman seviyesi kritik eşiği aştı (420 ppm > 300 ppm)!`,
    };
    this.state = {
      ...this.state,
      rooms: updatedRooms,
      alerts: [alert, ...this.state.alerts.filter((a) => a.roomId !== roomId)].slice(0, 8),
    };
    this.emit();
    return { ok: true };
  }

  async triggerHumidityTest(roomId = 'bathroom') {
    if (this.state.mode === 'LIVE') {
      try {
        const res = await fetch(`${API_BASE}/api/demo/humidity`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId }),
        });
        return await res.json();
      } catch {
        // fallback below
      }
    }

    const updatedRooms = this.state.rooms.map((r) =>
      r.id === roomId ? { ...r, sensors: { ...r.sensors, humidity: 82 } } : r
    );
    const updatedDevices = this.state.devices.map((d) =>
      d.roomId === roomId && d.type === 'fan' ? { ...d, state: true, value: 1 } : d
    );
    const alert = {
      alertId: `humidity-${Date.now()}`,
      roomId,
      severity: 'WARNING',
      message: 'Banyo nem oranı yüksek eşiği aştı (%82 >= %75)! Nem tahliye fanı otomatik başlatıldı.',
    };
    this.state = {
      ...this.state,
      rooms: updatedRooms,
      devices: updatedDevices,
      alerts: [alert, ...this.state.alerts.filter((a) => a.roomId !== roomId)].slice(0, 8),
    };
    this.emit();
    return { ok: true };
  }

  async clearAlerts() {
    if (this.state.mode === 'LIVE') {
      try {
        const res = await fetch(`${API_BASE}/api/demo/restore`, { method: 'POST' });
        const data = await res.json();
        await this.refreshBlockchainLogs();
        return data;
      } catch {
        // fallback below
      }
    }

    const updatedRooms = this.state.rooms.map((r) => ({
      ...r,
      sensors: {
        ...r.sensors,
        smoke: r.isOutdoor ? 10 : 20,
        humidity: r.id === 'bathroom' ? 62 : r.sensors.humidity,
      },
    }));
    this.state = {
      ...this.state,
      rooms: updatedRooms,
      alerts: [],
      blockchain: {
        ...this.state.blockchain,
        integrityStatus: 'VERIFIED',
      },
    };
    this.emit();
    return { ok: true, integrityStatus: 'VERIFIED' };
  }

  disconnect() {
    if (this.simTimer) clearInterval(this.simTimer);
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.ws) this.ws.close();
  }
}

export const twinService = new TwinService();
