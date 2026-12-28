import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Hand,
  Home,
  LayoutGrid,
  Mic,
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
import VoiceCommandBar from './components/VoiceCommandBar';
import { useVoiceControl } from './hooks/useVoiceControl';

const houseConfig = twinService.getHouseConfig();
const benchmarkResults = twinService.getBenchmarkResults();

const ROLE_LABELS = [
  { key: 'GUEST', label: 'Misafir' },
  { key: 'RESIDENT', label: 'Sakin' },
  { key: 'ADMIN', label: 'Yönetici' },
];

function getClockTheme() {
  const hour = new Date().getHours();
  return hour >= 7 && hour < 20 ? 'light' : 'dark';
}

export default function App() {
  const [state, setState] = useState(() => twinService.getState());
  const [role, setRole] = useState('RESIDENT');
  const [themeMode, setThemeMode] = useState('auto'); // 'auto' | 'light' | 'dark'
  const [clockTheme, setClockTheme] = useState(() => getClockTheme());
  const [activeSection, setActiveSection] = useState('rooms');
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [mrOpen, setMrOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [curtainSync, setCurtainSync] = useState({ roomId: null, nonce: 0, globalState: null });
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  );
  const [toasts, setToasts] = useState([]);

  const resolvedTheme = themeMode === 'auto' ? clockTheme : themeMode;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  const addToast = useCallback((message, type = 'info', durationMs = 3400) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }].slice(-4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, durationMs);
  }, []);

  useEffect(() => {
    const unsub = twinService.subscribe(setState);
    twinService.connect();

    const timer = setInterval(() => {
      const now = new Date();
      setClock(now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
      setClockTheme(now.getHours() >= 7 && now.getHours() < 20 ? 'light' : 'dark');
    }, 1000);

    return () => {
      unsub();
      clearInterval(timer);
      twinService.disconnect();
    };
  }, []);

  const cycleThemeMode = () => {
    const next = themeMode === 'auto' ? 'light' : themeMode === 'light' ? 'dark' : 'auto';
    setThemeMode(next);
    const label =
      next === 'auto'
        ? `Otomatik tema (saate göre ${getClockTheme() === 'light' ? 'açık' : 'koyu'})`
        : next === 'light'
        ? 'Açık tema seçildi'
        : 'Koyu tema seçildi';
    addToast(label, 'info');
  };

  const handleToggleDevice = useCallback(
    async (device, source = 'TABLET_3D') => {
      const res = await twinService.controlDevice(device.id, {
        state: !device.state,
        value: device.value,
        role,
        source,
      });

      if (!res.ok) {
        addToast(res.message || 'Bu işlem için yetkiniz yetersiz.', 'error');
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

      addToast(`${device.name} ${actionText}`, 'success');
      if (device.type === 'curtain') {
        setCurtainSync((prev) => ({
          roomId: device.roomId,
          nonce: prev.nonce + 1,
          globalState: prev.globalState,
        }));
      }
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
      } else if (device.type === 'curtain') {
        setCurtainSync((prev) => ({
          roomId: device.roomId,
          nonce: prev.nonce + 1,
          globalState: prev.globalState,
        }));
      }
    },
    [addToast, role]
  );

  const handleQuickScene = useCallback(
    async (action, source = 'TABLET_3D') => {
      const res = await twinService.triggerScene(action, { role, source });
      if (!res.ok) {
        addToast(res.message, 'error');
      } else {
        if (action === 'ALL_CURTAINS_ON' || action === 'ALL_CURTAINS_OFF' || action === 'AWAY_MODE') {
          setCurtainSync((prev) => ({
            roomId: 'ALL',
            nonce: prev.nonce + 1,
            globalState: action === 'ALL_CURTAINS_ON',
          }));
        }
        if (res.partial) {
          addToast(res.message, 'info', 5500);
        } else {
          addToast(res.message, 'success');
        }
      }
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
        addToast(`"${rawText}" için eşleşen komut bulunamadı.`, 'info');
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

  const handleOpenVoice = () => {
    const nextOpen = !voiceOpen;
    setVoiceOpen(nextOpen);
    if (!nextOpen && voice.listening) {
      voice.stopListening();
    } else if (nextOpen && voice.supported && !voice.listening) {
      voice.startListening();
    }
  };

  const handleCommitBatch = async () => {
    const res = await twinService.commitBatch();
    if (res.ok) {
      addToast(`Batch #${res.batchId} (${res.recordCount} kayıt) mühürlendi.`, 'success');
    }
  };

  const handleVerifyIntegrity = async () => {
    const res = await twinService.verifyIntegrity();
    addToast(
      res.tampered
        ? `Batch #${res.checkedBatchId} verisinde müdahale tespit edildi.`
        : `Batch #${res.checkedBatchId} bütünlüğü doğrulandı.`,
      res.tampered ? 'error' : 'success'
    );
  };

  const handleSimulateTamper = async () => {
    const res = await twinService.simulateTamper();
    addToast(res.message || 'Zincir dışı kayıt değiştirildi.', 'info');
  };

  const handleRestoreIntegrity = async () => {
    const res = await twinService.clearAlerts();
    if (res.ok) {
      addToast('Orijinal veriler geri yüklendi ve doğrulandı.', 'success');
    }
  };

  const isTampered = state.blockchain.integrityStatus === 'TAMPERED';
  const totalPower = Math.round(state.rooms.reduce((s, r) => s + (r.sensors?.power_w || 0), 0));

  const ThemeIcon = themeMode === 'auto' ? Clock : themeMode === 'light' ? Sun : Moon;
  const themeLabel = themeMode === 'auto' ? 'Oto' : themeMode === 'light' ? 'Açık' : 'Koyu';

  return (
    <div className="tablet-frame">
      {/* Left Large-Touch Wall-Kiosk Rail (Bottom Dock on Mobile) */}
      <nav className="nav-rail" aria-label="Ana menü">
        <div className="rail-top">
          <div className="rail-mark" title={houseConfig.house.name}>
            <Home size={20} strokeWidth={2} />
          </div>

          <button
            type="button"
            className={`rail-btn ${activeSection === 'rooms' ? 'active' : ''}`}
            onClick={() => setActiveSection('rooms')}
          >
            <LayoutGrid size={21} strokeWidth={1.9} />
            <span>Odalar</span>
          </button>

          <button
            type="button"
            className={`rail-btn ${activeSection === 'energy' ? 'active' : ''}`}
            onClick={() => setActiveSection('energy')}
          >
            <Zap size={21} strokeWidth={1.9} />
            <span>Enerji</span>
          </button>

          <button
            type="button"
            className={`rail-btn ${activeSection === 'blockchain' ? 'active' : ''}`}
            onClick={() => setActiveSection('blockchain')}
          >
            <ShieldCheck size={21} strokeWidth={1.9} />
            <span>Zincir</span>
          </button>

          <div className="rail-divider" />

          <button
            type="button"
            className={`rail-btn ${mrOpen ? 'active' : ''}`}
            onClick={() => setMrOpen(true)}
          >
            <Hand size={21} strokeWidth={1.9} />
            <span>Kamera</span>
          </button>

          <button
            type="button"
            className={`rail-btn ${voice.listening ? 'is-live' : voiceOpen ? 'active' : ''}`}
            onClick={handleOpenVoice}
          >
            <Mic size={21} strokeWidth={1.9} />
            <span>Sesli</span>
          </button>
        </div>

        <div className="rail-bottom">
          <button
            type="button"
            className="rail-btn"
            onClick={cycleThemeMode}
            title="Tema modunu değiştir (Otomatik / Açık / Koyu)"
          >
            <ThemeIcon size={20} strokeWidth={1.9} />
            <span>{themeLabel}</span>
          </button>

          <div className="conn-status">
            <span className={`conn-dot ${state.mode === 'LIVE' ? 'live' : ''}`} />
            <span>{state.mode === 'LIVE' ? 'Canlı' : 'Demo'}</span>
          </div>
        </div>
      </nav>

      {/* Center 3D Architectural Stage */}
      <main className="stage-area">
        <header className="stage-header">
          <div className="stage-clock-card">
            <div className="clock-time">{clock}</div>
            <div className="clock-meta">
              <span>{houseConfig.house.type || houseConfig.house.name}</span>
              <span>{totalPower} W</span>
            </div>
          </div>

          <div className="stage-actions">
            <div className="segmented-control" role="group" aria-label="Kullanıcı rolü">
              {ROLE_LABELS.map((item) => (
                <button
                  type="button"
                  key={item.key}
                  className={`seg-btn ${role === item.key ? 'active' : ''}`}
                  onClick={() => {
                    setRole(item.key);
                    addToast(`Aktif rol: ${item.label}`, 'info');
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`status-chip ${isTampered ? 'tampered' : 'verified'}`}
              onClick={() => setActiveSection('blockchain')}
            >
              {isTampered ? <ShieldAlert size={16} /> : <CheckCircle2 size={16} />}
              {isTampered ? 'Müdahale' : 'Doğrulandı'}
            </button>
          </div>
        </header>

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
          theme={resolvedTheme}
          curtainSync={curtainSync}
        />
      </main>

      {/* Right Touch Control Panel */}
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
          addToast('Banyo nem eşiği aşıldı (%82), tahliye fanı başlatıldı.', 'info');
        }}
        onClearAlerts={() => {
          twinService.clearAlerts();
          addToast('Alarmlar temizlendi.', 'info');
        }}
        benchmarkResults={benchmarkResults}
      />

      {/* Slide-Up Voice Command Drawer */}
      <VoiceCommandBar
        isOpen={voiceOpen}
        onClose={() => {
          if (voice.listening) voice.stopListening();
          setVoiceOpen(false);
        }}
        supported={voice.supported}
        listening={voice.listening}
        lastTranscript={voice.lastTranscript}
        errorMessage={voice.errorMessage}
        voiceCommands={houseConfig.voiceCommands}
        onToggleListen={voice.startListening}
        onRunCommand={handleVoiceMatched}
      />

      {/* Toast Notifications */}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>

      {/* Touchless Camera MR Overlay */}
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
