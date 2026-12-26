import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Fan,
  Flame,
  Lightbulb,
  Lock,
  Plug,
  ShieldAlert,
  Thermometer,
  Unlock,
  Wind,
  Zap,
} from 'lucide-react';

function DeviceIcon({ device }) {
  if (device.type === 'light') return <Lightbulb size={17} strokeWidth={1.85} />;
  if (device.type === 'ac') return <Wind size={17} strokeWidth={1.85} />;
  if (device.type === 'fan') return <Fan size={17} strokeWidth={1.85} />;
  if (device.type === 'plug') return <Plug size={17} strokeWidth={1.85} />;
  return device.state ? (
    <Lock size={17} strokeWidth={1.85} />
  ) : (
    <Unlock size={17} strokeWidth={1.85} />
  );
}

function getTileClass(device) {
  if (!device.state) return 'device-tile';
  if (device.type === 'light') return 'device-tile active-light';
  if (device.type === 'ac' || device.type === 'fan') return 'device-tile active-ac';
  return 'device-tile active-secure';
}

function PowerAreaChart({ history }) {
  if (!history || history.length < 2) {
    return <div className="inspector-sub">Canlı güç verisi toplanıyor...</div>;
  }

  const values = history.map((h) => h.power);
  const max = Math.max(...values, 150);
  const width = 310;
  const height = 86;

  const coords = values.map((val, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - (val / max) * (height - 16) - 8;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });

  const polyline = coords.map((c) => `${c[0]},${c[1]}`).join(' ');
  const area = `0,${height} ${polyline} ${width},${height}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 92 }}>
      <polygon points={area} fill="currentColor" opacity="0.08" />
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polyline}
      />
    </svg>
  );
}

const SECTION_META = {
  rooms: {
    title: 'Oda ve Cihaz Kontrolü',
    sub: 'Dokunarak cihazları yönetin veya oda seçin',
  },
  energy: {
    title: 'Enerji ve Güvenlik İzleme',
    sub: 'Anlık tüketim, gecikme ve sensör alarmları',
  },
  blockchain: {
    title: 'Hibrit Blokzincir Denetimi',
    sub: 'Off-chain SQLite + On-chain SHA-256 doğrulama',
  },
};

export default function ControlSidebar({
  activeSection,
  state,
  role,
  selectedRoomId,
  onSelectRoom,
  onToggleDevice,
  onUpdateDeviceValue,
  onCommitBatch,
  onVerifyIntegrity,
  onSimulateTamper,
  onRestoreIntegrity,
  onTriggerSmokeTest,
  onTriggerHumidityTest,
  onClearAlerts,
  benchmarkResults,
}) {
  const activeRoom = state.rooms.find((r) => r.id === selectedRoomId) || state.rooms[0];
  const filteredDevices = selectedRoomId
    ? state.devices.filter((d) => d.roomId === selectedRoomId)
    : state.devices;

  const totalPower = Math.round(state.rooms.reduce((s, r) => s + (r.sensors?.power_w || 0), 0));
  const maxRoomPower = Math.max(...state.rooms.map((r) => r.sensors?.power_w || 0), 100);
  const isTampered = state.blockchain.integrityStatus === 'TAMPERED';
  const header = SECTION_META[activeSection] || SECTION_META.rooms;

  return (
    <aside className="inspector-panel">
      <div className="inspector-header">
        <div>
          <div className="inspector-title">{header.title}</div>
          <div className="inspector-sub">{header.sub}</div>
        </div>
      </div>

      <div className="inspector-body">
        {activeSection === 'rooms' && (
          <>
            <div className="room-chips">
              <button
                className={`chip-btn ${!selectedRoomId ? 'active' : ''}`}
                onClick={() => onSelectRoom(null)}
              >
                Tüm Ev
              </button>
              {state.rooms.map((room) => (
                <button
                  key={room.id}
                  className={`chip-btn ${selectedRoomId === room.id ? 'active' : ''}`}
                  onClick={() => onSelectRoom(room.id)}
                >
                  {room.shortName || room.name}
                </button>
              ))}
            </div>

            {activeRoom && (
              <div className="metric-strip">
                <div className="metric-box">
                  <div className="metric-label">
                    <Thermometer size={12} /> {activeRoom.name} Sıcaklık
                  </div>
                  <div className="metric-value">
                    {activeRoom.sensors?.temperature?.toFixed(1)} °C
                  </div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">
                    <Droplets size={12} /> Nem & Hareket
                  </div>
                  <div className="metric-value">
                    %{activeRoom.sensors?.humidity} · {activeRoom.sensors?.motion ? 'Var' : 'Yok'}
                  </div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">
                    <Zap size={12} /> Oda Gücü
                  </div>
                  <div className="metric-value">{Math.round(activeRoom.sensors?.power_w ?? 0)} W</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">
                    <Flame size={12} /> Duman Sensörü
                  </div>
                  <div
                    className="metric-value"
                    style={{
                      color: (activeRoom.sensors?.smoke || 0) > 300 ? 'var(--danger-ink)' : undefined,
                    }}
                  >
                    {activeRoom.sensors?.smoke ?? 20} ppm
                  </div>
                </div>
              </div>
            )}

            <div className="section-label">
              <span>Cihazlar ({filteredDevices.length})</span>
              <span>Rol: {role}</span>
            </div>

            <div className="tile-grid">
              {filteredDevices.map((device) => (
                <div
                  key={device.id}
                  className={getTileClass(device)}
                  onClick={() => onToggleDevice(device)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onToggleDevice(device);
                    }
                  }}
                >
                  <div className="tile-top">
                    <div className="tile-icon">
                      <DeviceIcon device={device} />
                    </div>
                    <span className="tile-role-tag">{device.minRole}</span>
                  </div>

                  <div>
                    <div className="tile-title">{device.name}</div>
                    <div className="tile-sub">
                      {device.type === 'door_lock'
                        ? device.state
                          ? 'Kilitli'
                          : 'Kilit Açık'
                        : device.state
                        ? `${device.powerWatts} W · Açık`
                        : 'Kapalı'}
                    </div>
                  </div>

                  {device.type === 'light' && device.state && (
                    <input
                      type="range"
                      className="tile-slider"
                      min={20}
                      max={100}
                      value={device.value}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => onUpdateDeviceValue(device, Number(e.target.value))}
                      aria-label={`${device.name} parlaklık`}
                    />
                  )}

                  {device.type === 'ac' && device.state && (
                    <input
                      type="range"
                      className="tile-slider"
                      min={16}
                      max={30}
                      value={device.value}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => onUpdateDeviceValue(device, Number(e.target.value))}
                      aria-label={`${device.name} sıcaklık`}
                    />
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {activeSection === 'energy' && (
          <>
            <div className="surface-card">
              <div className="section-label">
                <span>
                  <Activity size={12} style={{ verticalAlign: 'middle' }} /> Anlık Ev Tüketimi
                </span>
                <span style={{ fontSize: 15, color: 'var(--ink-primary)' }}>{totalPower} W</span>
              </div>
              <div style={{ color: 'var(--ink-primary)' }}>
                <PowerAreaChart history={state.powerHistory} />
              </div>
              <div className="inspector-sub">
                Ortalama komut tepki süresi: <strong>{state.metrics.avgControlMs} ms</strong>
              </div>
            </div>

            <div className="surface-card">
              <div className="section-label">Oda Bazlı Güç Dağılımı</div>
              {state.rooms.map((room) => {
                const pw = Math.round(room.sensors?.power_w || 0);
                const pct = Math.min(100, Math.round((pw / maxRoomPower) * 100));
                return (
                  <div key={room.id} className="room-bar-row">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 600 }}>{room.name}</span>
                      <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--ink-muted)' }}>
                        {pw} W
                      </span>
                    </div>
                    <div className="room-bar-track">
                      <div className="room-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="surface-card">
              <div className="section-label">Anomali ve Otomasyon Simülasyonu</div>
              <div className="btn-row">
                <button className="flat-btn danger" onClick={onTriggerSmokeTest}>
                  <Flame size={14} /> Duman Testi
                </button>
                <button className="flat-btn" onClick={onTriggerHumidityTest}>
                  <Droplets size={14} /> Nem Testi (%82)
                </button>
              </div>
              <button className="flat-btn" onClick={onClearAlerts}>
                Alarmları Sıfırla ve Geri Yükle
              </button>
            </div>

            <div className="section-label">Aktif Alarmlar ({state.alerts.length})</div>
            {state.alerts.length === 0 ? (
              <div className="log-card">Tüm oda sensörleri normal çalışma aralığında.</div>
            ) : (
              state.alerts.map((al) => (
                <div
                  key={al.alertId}
                  className="log-card"
                  style={{ borderColor: 'var(--danger-border)', background: 'var(--danger-fill)' }}
                >
                  <strong style={{ color: 'var(--danger-ink)' }}>
                    <AlertTriangle size={12} style={{ verticalAlign: 'middle' }} /> {al.severity}
                  </strong>
                  <span style={{ color: 'var(--danger-ink)' }}>{al.message}</span>
                </div>
              ))
            )}
          </>
        )}

        {activeSection === 'blockchain' && (
          <>
            <div className="surface-card">
              <div className="section-label">
                <span>Bütünlük Durumu</span>
                <span className={`status-chip ${isTampered ? 'tampered' : 'verified'}`} style={{ padding: '4px 9px' }}>
                  {isTampered ? <ShieldAlert size={13} /> : <CheckCircle2 size={13} />}
                  {state.blockchain.integrityStatus}
                </span>
              </div>
              <div className="inspector-sub">
                Ağ: <strong>{state.blockchain.network}</strong>
              </div>
              <div className="mono-text">{state.blockchain.contractAddress}</div>

              <div className="btn-row">
                <button className="flat-btn primary" onClick={onCommitBatch}>
                  1. Batch Mühürle
                </button>
                <button className="flat-btn" onClick={onVerifyIntegrity}>
                  3. Doğrula
                </button>
              </div>
              <button className="flat-btn danger" onClick={onSimulateTamper}>
                2. Demo: Veriyi Manipüle Et (Tamper)
              </button>
              {isTampered && onRestoreIntegrity && (
                <button className="flat-btn" onClick={onRestoreIntegrity}>
                  Orijinal Veriyi Geri Yükle (Sıfırla)
                </button>
              )}
            </div>

            {benchmarkResults?.scenarios && (
              <div className="surface-card">
                <div className="section-label">Gas Tasarrufu (Baz Makale Kıyası)</div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Kayıt</th>
                      <th>Baz (String)</th>
                      <th>Hibrit (Hash)</th>
                      <th>Tasarruf</th>
                    </tr>
                  </thead>
                  <tbody>
                    {benchmarkResults.scenarios.map((row) => (
                      <tr key={row.recordCount}>
                        <td>{row.recordCount}</td>
                        <td>{row.baselineGas.toLocaleString('tr-TR')}</td>
                        <td>{row.hybridGas.toLocaleString('tr-TR')}</td>
                        <td style={{ color: 'var(--secure-ink)', fontWeight: 700 }}>
                          %{row.savingsPercent}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="section-label">Son Zincir Mühürleri ({state.batches.length})</div>
            {state.batches.length === 0 ? (
              <div className="log-card">
                Henüz mühürlenmiş batch yok. İlk adımla SHA-256 özeti zincire yazabilirsiniz.
              </div>
            ) : (
              state.batches.map((b) => (
                <div key={b.batchId} className="log-card">
                  <div>
                    <strong>Batch #{b.batchId}</strong> · {b.recordCount} kayıt · {b.gasUsed} gas
                  </div>
                  <div className="mono-text">SHA-256: {b.sha256Hash}</div>
                </div>
              ))
            )}

            <div className="section-label">Kritik Komut Logları ({state.criticalCommands.length})</div>
            {state.criticalCommands.map((cmd, idx) => (
              <div key={idx} className="log-card">
                <div>
                  <strong>{cmd.deviceId}</strong> — {cmd.action} ({cmd.role} / {cmd.source})
                </div>
                <div className="mono-text">Tx: {cmd.txHash}</div>
              </div>
            ))}
          </>
        )}
      </div>
    </aside>
  );
}
