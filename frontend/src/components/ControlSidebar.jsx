import React from 'react';
import {
  Activity,
  AlertTriangle,
  Blinds,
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
  if (device.type === 'light') return <Lightbulb size={19} strokeWidth={1.9} />;
  if (device.type === 'curtain') return <Blinds size={19} strokeWidth={1.9} />;
  if (device.type === 'ac') return <Wind size={19} strokeWidth={1.9} />;
  if (device.type === 'fan') return <Fan size={19} strokeWidth={1.9} />;
  if (device.type === 'plug') return <Plug size={19} strokeWidth={1.9} />;
  return device.state ? (
    <Lock size={19} strokeWidth={1.9} />
  ) : (
    <Unlock size={19} strokeWidth={1.9} />
  );
}

function getTileClass(device) {
  if (!device.state) return 'device-tile';
  if (device.type === 'light' || device.type === 'curtain') return 'device-tile active-light';
  if (device.type === 'ac' || device.type === 'fan') return 'device-tile active-ac';
  return 'device-tile active-secure';
}

const ROLE_TEXT = {
  GUEST: 'Misafir',
  RESIDENT: 'Sakin',
  ADMIN: 'Yönetici',
};

function PowerAreaChart({ history }) {
  if (!history || history.length < 2) {
    return <div className="inspector-sub">Canlı güç verisi toplanıyor...</div>;
  }

  const values = history.map((h) => h.power);
  const max = Math.max(...values, 150);
  const width = 340;
  const height = 90;

  const coords = values.map((val, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - (val / max) * (height - 16) - 8;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });

  const polyline = coords.map((c) => `${c[0]},${c[1]}`).join(' ');
  const area = `0,${height} ${polyline} ${width},${height}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 96 }}>
      <polygon points={area} fill="currentColor" opacity="0.08" />
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polyline}
      />
    </svg>
  );
}

const SECTION_META = {
  rooms: {
    title: 'Oda ve cihaz kontrolü',
    sub: 'Bir oda seçtiğinizde 3B kamera o odaya odaklanır',
  },
  energy: {
    title: 'Enerji ve güvenlik',
    sub: 'Anlık tüketim, gecikme ve otomatik güvenlik kuralları',
  },
  blockchain: {
    title: 'Blokzincir bütünlük denetimi',
    sub: 'Zincir dışı SQLite ve zincir içi SHA-256 doğrulama',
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
        <div className="inspector-title">{header.title}</div>
        <div className="inspector-sub">{header.sub}</div>
      </div>

      <div className="inspector-body">
        {activeSection === 'rooms' && (
          <>
            <div className="room-strip" role="tablist" aria-label="Odalar">
              <button
                type="button"
                className={`chip-btn ${!selectedRoomId ? 'active' : ''}`}
                onClick={() => onSelectRoom(null)}
              >
                Tüm ev
              </button>
              {state.rooms.map((room) => (
                <button
                  type="button"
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
                    <Thermometer size={14} /> {activeRoom.shortName || activeRoom.name} sıcaklık
                  </div>
                  <div className="metric-value">
                    {activeRoom.sensors?.temperature?.toFixed(1)} °C
                  </div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">
                    <Droplets size={14} /> Nem oranı
                  </div>
                  <div className="metric-value">%{activeRoom.sensors?.humidity}</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">
                    <Zap size={14} /> Anlık güç
                  </div>
                  <div className="metric-value">{Math.round(activeRoom.sensors?.power_w ?? 0)} W</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">
                    <Flame size={14} /> Duman sensörü
                  </div>
                  <div
                    className={`metric-value ${(activeRoom.sensors?.smoke || 0) > 300 ? 'danger' : ''}`}
                  >
                    {activeRoom.sensors?.smoke ?? 20} ppm
                  </div>
                </div>
              </div>
            )}

            <div className="section-label">
              <span>Cihazlar ({filteredDevices.length})</span>
              <span className="section-meta">Yetki: {ROLE_TEXT[role] || role}</span>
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
                    {device.minRole !== 'GUEST' && (
                      <span className="tile-role-tag">{ROLE_TEXT[device.minRole] || device.minRole}</span>
                    )}
                  </div>

                  <div>
                    <div className="tile-title">{device.name}</div>
                    <div className="tile-sub">
                      {device.type === 'door_lock'
                        ? device.state
                          ? 'Kilitli'
                          : 'Kilit açık'
                        : device.type === 'curtain'
                        ? device.state
                          ? `Açık, %${device.value}`
                          : 'Kapalı'
                        : device.state
                        ? `Açık, ${device.powerWatts} W`
                        : 'Kapalı'}
                    </div>
                  </div>

                  {(device.type === 'light' || device.type === 'curtain') && device.state && (
                    <div className="slider-wrap" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="range"
                        className="tile-slider"
                        min={device.type === 'curtain' ? 10 : 20}
                        max={100}
                        value={device.value}
                        onChange={(e) => onUpdateDeviceValue(device, Number(e.target.value))}
                        aria-label={`${device.name} ${device.type === 'curtain' ? 'açıklık' : 'parlaklık'}`}
                      />
                      <span className="slider-val">%{device.value}</span>
                    </div>
                  )}

                  {device.type === 'ac' && device.state && (
                    <div className="slider-wrap" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="range"
                        className="tile-slider"
                        min={16}
                        max={30}
                        value={device.value}
                        onChange={(e) => onUpdateDeviceValue(device, Number(e.target.value))}
                        aria-label={`${device.name} sıcaklık`}
                      />
                      <span className="slider-val">{device.value}°</span>
                    </div>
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
                  <Activity size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Toplam ev tüketimi
                </span>
                <span style={{ fontSize: 18, color: 'var(--ink-primary)' }}>{totalPower} W</span>
              </div>
              <div style={{ color: 'var(--ink-primary)' }}>
                <PowerAreaChart history={state.powerHistory} />
              </div>
              <div className="inspector-sub">
                Ortalama komut gecikmesi:{' '}
                <strong>
                  {state.metrics.avgControlMs != null ? `${state.metrics.avgControlMs} ms` : '—'}
                </strong>
              </div>
            </div>

            <div className="surface-card">
              <div className="section-label">Oda bazlı güç dağılımı</div>
              {state.rooms.map((room) => {
                const pw = Math.round(room.sensors?.power_w || 0);
                const pct = Math.min(100, Math.round((pw / maxRoomPower) * 100));
                return (
                  <div key={room.id} className="room-bar-row">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 600 }}>{room.shortName || room.name}</span>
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
              <div className="section-label">Otomasyon ve güvenlik testleri</div>
              <div className="btn-row">
                <button type="button" className="flat-btn danger" onClick={onTriggerSmokeTest}>
                  <Flame size={16} /> Duman testi
                </button>
                <button type="button" className="flat-btn" onClick={onTriggerHumidityTest}>
                  <Droplets size={16} /> Nem testi (%82)
                </button>
              </div>
              <button type="button" className="flat-btn" onClick={onClearAlerts}>
                Alarmları sıfırla ve geri yükle
              </button>
            </div>

            <div className="section-label">Aktif alarmlar ({state.alerts.length})</div>
            {state.alerts.length === 0 ? (
              <div className="log-card">Tüm oda sensörleri normal aralıkta.</div>
            ) : (
              state.alerts.map((al) => (
                <div key={al.alertId} className="log-card alert">
                  <strong>
                    <AlertTriangle size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {al.severity === 'CRITICAL' ? 'Kritik alarm' : 'Uyarı'}
                  </strong>
                  <span>{al.message}</span>
                </div>
              ))
            )}
          </>
        )}

        {activeSection === 'blockchain' && (
          <>
            <div className="surface-card">
              <div className="section-label">
                <span>Bütünlük durumu</span>
                <span className={`status-chip compact ${isTampered ? 'tampered' : 'verified'}`}>
                  {isTampered ? <ShieldAlert size={13} /> : <CheckCircle2 size={13} />}
                  {isTampered ? 'Müdahale tespit edildi' : 'Doğrulandı'}
                </span>
              </div>
              <div className="inspector-sub">
                Ağ: <strong>{state.blockchain.network}</strong>
              </div>
              <div className="mono-text">{state.blockchain.contractAddress}</div>

              <div className="btn-row">
                <button type="button" className="flat-btn primary" onClick={onCommitBatch}>
                  Batch mühürle
                </button>
                <button type="button" className="flat-btn" onClick={onVerifyIntegrity}>
                  Bütünlüğü doğrula
                </button>
              </div>
              <button type="button" className="flat-btn danger" onClick={onSimulateTamper}>
                Veriyi manipüle et (test)
              </button>
              {isTampered && onRestoreIntegrity && (
                <button type="button" className="flat-btn" onClick={onRestoreIntegrity}>
                  Orijinal veriyi geri yükle
                </button>
              )}
            </div>

            {benchmarkResults?.scenarios && (
              <div className="surface-card">
                <div className="section-label">Gas tasarrufu karşılaştırması</div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Kayıt</th>
                      <th>Ham string</th>
                      <th>Hibrit hash</th>
                      <th>Tasarruf</th>
                    </tr>
                  </thead>
                  <tbody>
                    {benchmarkResults.scenarios.map((row) => (
                      <tr key={row.recordCount}>
                        <td>{row.recordCount}</td>
                        <td>{row.baselineGas.toLocaleString('tr-TR')}</td>
                        <td>{row.hybridGas.toLocaleString('tr-TR')}</td>
                        <td className="savings-cell">%{row.savingsPercent}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="section-label">Son zincir mühürleri ({state.batches.length})</div>
            {state.batches.length === 0 ? (
              <div className="log-card">
                Henüz mühürlenmiş paket yok. "Batch mühürle" ile SHA-256 özeti kaydedin.
              </div>
            ) : (
              state.batches.map((b) => (
                <div key={b.batchId} className="log-card">
                  <div>
                    <strong>Batch #{b.batchId}</strong>, {b.recordCount} kayıt, {b.gasUsed} gas
                  </div>
                  <div className="mono-text">{b.sha256Hash}</div>
                </div>
              ))
            )}

            <div className="section-label">Kritik komut kayıtları ({state.criticalCommands.length})</div>
            {state.criticalCommands.length === 0 ? (
              <div className="log-card">Henüz kritik komut kaydı oluşmadı.</div>
            ) : (
              state.criticalCommands.map((cmd, idx) => (
                <div key={idx} className="log-card">
                  <div>
                    <strong>{cmd.deviceId}</strong>: {cmd.action} ({ROLE_TEXT[cmd.role] || cmd.role})
                  </div>
                  <div className="mono-text">{cmd.txHash}</div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </aside>
  );
}
