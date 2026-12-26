import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Hand,
  Home,
  LayoutGrid,
  Mic,
  MicOff,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Zap,
} from 'lucide-react';
import { twinService } from './services/twinService';
import House3DScene from './components/House3DScene';
import ControlSidebar from './components/ControlSidebar';
import CameraMROverlay from './components/CameraMROverlay';
import { useVoiceControl } from './hooks/useVoiceControl';

const houseConfig = twinService.getHouseConfig();
const benchmarkResults = twinService.getBenchmarkResults();

const ROLE_LABELS = [
  { key: 'GUEST', label: 'Misafir' },
  { key: 'RESIDENT', label: 'Sakin' },
  { key: 'ADMIN', label: 'Yönetici' },
];

export default function App() {
  const [state, setState] = useState(() => twinService.getState());
  const [role, setRole] = useState('RESIDENT');
  const [theme, setTheme] = useState('light');
  const [activeSection, setActiveSection] = useState('rooms');
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [mrOpen, setMrOpen] = useState(false);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  );
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const addToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }].slice(-4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    const unsub = twinService.subscribe(setState);
    twinService.connect();

    const timer = setInterval(() => {
      setClock(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
    }, 1000);

    return () => {
      unsub();
      clearInterval(timer);
      twinService.disconnect();
    };
  }, []);

  const handleToggleDevice = useCallback(
    async (device, source = 'TABLET_3D') => {
      const res = await twinService.controlDevice(device.id, {
        state: !device.state,
        value: device.value,
        role,
        source,
      });

      if (!res.ok) {
        addToast(res.message || 'Yetkisiz işlem.', 'error');
        return;
      }

      const actionText =
        device.type === 'door_lock'
          ? !device.state
            ? 'kilitlendi'
            : 'kilidi açıldı'
          : !device.state
          ? 'açıldı'
          : 'kapatıldı';

      addToast(`${device.name} ${actionText} (${res.latencyMs ?? 8} ms)`, 'success');
    },
    [addToast, role]
  );

  const handleUpdateDeviceValue = useCallback(
    async (device, value) => {
      const res = await twinService.controlDevice(device.id, {
        state: device.state,
        value,
        role,
        source: 'TABLET_3D',
      });
      if (!res.ok) {
        addToast(res.message || 'Değer güncellenemedi.', 'error');
      }
    },
    [addToast, role]
  );

  const handleQuickScene = useCallback(
    async (action, source = 'TABLET_3D') => {
      const res = await twinService.triggerScene(action, { role, source });
      addToast(res.message, res.ok ? 'success' : 'error');
    },
    [addToast, role]
  );

  const handleTriggerGesture = useCallback(
    async (gestureKey) => {
      const gestureDef = houseConfig.gestures.find((g) => g.gesture === gestureKey);
      if (!gestureDef) return;

      if (gestureDef.action === 'TOGGLE_DEVICE' && gestureDef.targetDeviceId) {
        const target = state.devices.find((d) => d.id === gestureDef.targetDeviceId);
        if (target) {
          await handleToggleDevice(target, 'CAMERA_MR_GESTURE');
        }
        return;
      }

      await handleQuickScene(gestureDef.action, 'CAMERA_MR_GESTURE');
    },
    [handleQuickScene, handleToggleDevice, state.devices]
  );

  const handleVoiceMatched = useCallback(
    async (cmd, rawText) => {
      if (!cmd) {
        addToast(`Ses algılandı: "${rawText}" (eşleşen komut yok)`, 'info');
        return;
      }
      if (cmd.action === 'TOGGLE_DEVICE' && cmd.targetDeviceId) {
        const res = await twinService.controlDevice(cmd.targetDeviceId, {
          state: cmd.state,
          role,
          source: 'VOICE_CMD',
        });
        addToast(
          res.ok ? `Sesli komut uygulandı: "${cmd.phrase}"` : res.message,
          res.ok ? 'success' : 'error'
        );
        return;
      }
      await handleQuickScene(cmd.action, 'VOICE_CMD');
    },
    [addToast, handleQuickScene, role]
  );

  const voice = useVoiceControl(houseConfig.voiceCommands, handleVoiceMatched);

  const handleCommitBatch = async () => {
    const res = await twinService.commitBatch();
    if (res.ok) {
      addToast(`Batch #${res.batchId} (${res.recordCount} kayıt) zincire mühürlendi.`, 'success');
    }
  };

  const handleVerifyIntegrity = async () => {
    const res = await twinService.verifyIntegrity();
    addToast(
      res.tampered
        ? `UYARI: Batch #${res.checkedBatchId} verisinde manipülasyon tespit edildi.`
        : `Doğrulandı: Batch #${res.checkedBatchId} off-chain ve on-chain hash eşleşti.`,
      res.tampered ? 'error' : 'success'
    );
  };

  const handleSimulateTamper = async () => {
    const res = await twinService.simulateTamper();
    addToast(res.message || 'Off-chain veri manipüle edildi.', 'info');
  };

  const handleRestoreIntegrity = async () => {
    const res = await twinService.clearAlerts();
    if (res.ok) {
      addToast('Orijinal off-chain veriler geri yüklendi ve bütünlük doğrulandı.', 'success');
    }
  };

  const isTampered = state.blockchain.integrityStatus === 'TAMPERED';
  const totalPower = Math.round(state.rooms.reduce((s, r) => s + (r.sensors?.power_w || 0), 0));

  return (
    <div className="tablet-frame">
      {/* Left Slim Wall-Panel Navigation Rail */}
      <nav className="nav-rail" aria-label="Panel Gezintisi">
        <div className="rail-top">
          <div className="rail-mark" title={houseConfig.house.name}>
            <Home size={18} strokeWidth={2} />
          </div>

          <button
            className={`rail-btn ${activeSection === 'rooms' ? 'active' : ''}`}
            onClick={() => setActiveSection('rooms')}
            title="Oda ve Cihaz Kontrolü"
          >
            <LayoutGrid size={19} strokeWidth={1.8} />
          </button>

          <button
            className={`rail-btn ${activeSection === 'energy' ? 'active' : ''}`}
            onClick={() => setActiveSection('energy')}
            title="Enerji ve Güvenlik İzleme"
          >
            <Zap size={19} strokeWidth={1.8} />
          </button>

          <button
            className={`rail-btn ${activeSection === 'blockchain' ? 'active' : ''}`}
            onClick={() => setActiveSection('blockchain')}
            title="Hibrit Blokzincir Denetimi"
          >
            <ShieldCheck size={19} strokeWidth={1.8} />
          </button>

          <div className="rail-divider" />

          <button
            className="rail-btn"
            onClick={() => setMrOpen(true)}
            title="Kamera MR (Temassız El Hareketi)"
          >
            <Hand size={19} strokeWidth={1.8} />
          </button>

          <button
            className={`rail-btn ${voice.listening ? 'voice-live' : ''}`}
            onClick={() => {
              if (!voice.supported) {
                addToast('Tarayıcı Web Speech API desteklemiyor (Chrome/Edge kullanın).', 'error');
                return;
              }
              voice.startListening();
            }}
            title="Türkçe Sesli Komut"
          >
            {voice.listening ? <Mic size={19} strokeWidth={1.8} /> : <MicOff size={19} strokeWidth={1.8} />}
          </button>
        </div>

        <div className="rail-bottom">
          <button
            className="rail-btn"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            title={theme === 'light' ? 'Gece Moduna Geç' : 'Gündüz Moduna Geç'}
          >
            {theme === 'light' ? <Moon size={18} strokeWidth={1.8} /> : <Sun size={18} strokeWidth={1.8} />}
          </button>

          <div
            className={`conn-dot ${state.mode === 'LIVE' ? 'live' : ''}`}
            title={state.mode === 'LIVE' ? 'Canlı Backend Bağlı' : 'Yerel Demo Simülasyonu'}
          />
        </div>
      </nav>

      {/* Center 3D Architectural Maquette Stage */}
      <main className="stage-area">
        <div className="stage-header">
          <div className="stage-clock-card">
            <div className="clock-time">{clock}</div>
            <div className="clock-meta">
              {houseConfig.house.name} · {totalPower} W ·{' '}
              {state.mode === 'LIVE' ? 'Canlı Sistem' : 'Demo Simülasyonu'}
            </div>
          </div>

          <div className="stage-actions">
            <div className="segmented-control" role="group" aria-label="RBAC Rolü">
              {ROLE_LABELS.map((item) => (
                <button
                  key={item.key}
                  className={`seg-btn ${role === item.key ? 'active' : ''}`}
                  onClick={() => {
                    setRole(item.key);
                    addToast(`Aktif rol: ${item.label} (${item.key})`, 'info');
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              className={`status-chip ${isTampered ? 'tampered' : 'verified'}`}
              onClick={() => setActiveSection('blockchain')}
              style={{ cursor: 'pointer' }}
            >
              {isTampered ? <ShieldAlert size={14} /> : <CheckCircle2 size={14} />}
              {state.blockchain.integrityStatus}
            </button>

            <button className="hud-btn" onClick={() => setMrOpen(true)}>
              <Hand size={14} /> Kamera MR
            </button>

            <button
              className={`hud-btn ${voice.listening ? 'active-voice' : ''}`}
              onClick={() => {
                if (!voice.supported) {
                  addToast('Tarayıcı Web Speech API desteklemiyor (Chrome/Edge kullanın).', 'error');
                  return;
                }
                voice.startListening();
              }}
            >
              {voice.listening ? <Mic size={14} /> : <MicOff size={14} />}
              {voice.listening ? 'Dinleniyor' : 'Sesli'}
            </button>

            <button
              className="hud-btn danger"
              onClick={() => {
                twinService.triggerSmokeTest('kitchen');
                addToast('Mutfak duman alarmı tetiklendi (420 ppm).', 'error');
              }}
              title="Duman alarmı simülasyonunu tetikler"
            >
              <Flame size={14} /> Duman Testi
            </button>
          </div>
        </div>

        <House3DScene
          rooms={state.rooms}
          devices={state.devices}
          selectedRoomId={selectedRoomId}
          onSelectRoom={setSelectedRoomId}
          onToggleDevice={(dev) => handleToggleDevice(dev, 'TABLET_3D')}
          onQuickScene={(action) => handleQuickScene(action, 'TABLET_3D')}
          alerts={state.alerts}
          onClearAlerts={() => {
            twinService.clearAlerts();
            addToast('Alarmlar temizlendi.', 'info');
          }}
          theme={theme}
        />
      </main>

      {/* Right Matte Inspector Panel */}
      <ControlSidebar
        activeSection={activeSection}
        state={state}
        role={role}
        selectedRoomId={selectedRoomId}
        onSelectRoom={setSelectedRoomId}
        onToggleDevice={(dev) => handleToggleDevice(dev, 'TABLET_3D')}
        onUpdateDeviceValue={handleUpdateDeviceValue}
        onCommitBatch={handleCommitBatch}
        onVerifyIntegrity={handleVerifyIntegrity}
        onSimulateTamper={handleSimulateTamper}
        onRestoreIntegrity={handleRestoreIntegrity}
        onTriggerSmokeTest={() => {
          twinService.triggerSmokeTest('kitchen');
          addToast('Mutfak duman alarmı tetiklendi (420 ppm).', 'error');
        }}
        onTriggerHumidityTest={() => {
          twinService.triggerHumidityTest('bathroom');
          addToast('Banyo nem eşiği aşıldı (%82) — tahliye fanı başlatıldı.', 'info');
        }}
        onClearAlerts={() => {
          twinService.clearAlerts();
          addToast('Alarmlar temizlendi.', 'info');
        }}
        benchmarkResults={benchmarkResults}
      />

      {/* Toast Notifications */}
      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>

      {/* Touchless Camera MR Modal */}
      <CameraMROverlay
        isOpen={mrOpen}
        onClose={() => setMrOpen(false)}
        gestures={houseConfig.gestures}
        rooms={state.rooms}
        onTriggerGesture={handleTriggerGesture}
      />
    </div>
  );
}
