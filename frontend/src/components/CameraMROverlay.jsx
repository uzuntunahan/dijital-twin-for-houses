import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { Hand, Thermometer, VideoOff, X, Zap } from 'lucide-react';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

function classifyHandGesture(landmarks) {
  if (!landmarks || landmarks.length < 21) return null;

  const indexUp = landmarks[8].y < landmarks[6].y;
  const middleUp = landmarks[12].y < landmarks[10].y;
  const ringUp = landmarks[16].y < landmarks[14].y;
  const pinkyUp = landmarks[20].y < landmarks[18].y;

  const thumbExtended =
    Math.abs(landmarks[4].x - landmarks[9].x) > Math.abs(landmarks[3].x - landmarks[9].x) * 1.15;

  const nonThumbCount = [indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length;

  if (nonThumbCount === 0 && !thumbExtended) return 'CLOSED_FIST';
  if (indexUp && !middleUp && !ringUp && !pinkyUp) return 'ONE_FINGER';
  if (indexUp && middleUp && !ringUp && !pinkyUp) return 'TWO_FINGERS';
  if (indexUp && middleUp && ringUp && !pinkyUp) return 'THREE_FINGERS';
  if (nonThumbCount === 4) return 'OPEN_PALM';

  return null;
}

export default function CameraMROverlay({
  isOpen,
  onClose,
  gestures,
  rooms,
  onTriggerGesture,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [status, setStatus] = useState('Kamera ve MediaPipe Hands hazırlanıyor...');
  const [cameraError, setCameraError] = useState(null);
  const [detectedGesture, setDetectedGesture] = useState(null);
  const [holdProgress, setHoldProgress] = useState(0);

  const holdStateRef = useRef({ gesture: null, startTime: 0, cooldownUntil: 0 });
  const onTriggerRef = useRef(onTriggerGesture);
  onTriggerRef.current = onTriggerGesture;

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    let stream = null;
    let rafId = null;
    let handLandmarker = null;

    async function init() {
      try {
        setCameraError(null);
        setStatus('MediaPipe el takip modeli yükleniyor...');

        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm'
        );
        if (!active) return;

        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
        });
        if (!active) return;

        setStatus('Kamera izni bekleniyor...');
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: 640, height: 480 },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus('Aktif — Islak veya kirli elle ekrana dokunmadan el hareketi yapabilirsiniz');

        let lastVideoTime = -1;

        const renderFrame = () => {
          if (!active) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;

          if (video && canvas && video.readyState >= 2) {
            if (canvas.width !== video.videoWidth) {
              canvas.width = video.videoWidth || 640;
              canvas.height = video.videoHeight || 480;
            }
            const ctx = canvas.getContext('2d');
            ctx.save();
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

            if (video.currentTime !== lastVideoTime) {
              lastVideoTime = video.currentTime;
              const result = handLandmarker.detectForVideo(video, performance.now());

              if (result.landmarks && result.landmarks.length > 0) {
                const lm = result.landmarks[0];

                ctx.strokeStyle = '#e4e4e7';
                ctx.lineWidth = 2;
                for (const [a, b] of HAND_CONNECTIONS) {
                  ctx.beginPath();
                  ctx.moveTo(lm[a].x * canvas.width, lm[a].y * canvas.height);
                  ctx.lineTo(lm[b].x * canvas.width, lm[b].y * canvas.height);
                  ctx.stroke();
                }

                ctx.fillStyle = '#22c55e';
                for (const pt of lm) {
                  ctx.beginPath();
                  ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 3.5, 0, Math.PI * 2);
                  ctx.fill();
                }

                const gesture = classifyHandGesture(lm);
                const now = Date.now();
                const hs = holdStateRef.current;

                if (gesture && now >= hs.cooldownUntil) {
                  setDetectedGesture(gesture);
                  if (hs.gesture === gesture) {
                    const elapsed = now - hs.startTime;
                    const pct = Math.min(100, Math.round((elapsed / 800) * 100));
                    setHoldProgress(pct);
                    if (elapsed >= 800) {
                      hs.cooldownUntil = now + 2000;
                      hs.gesture = null;
                      hs.startTime = 0;
                      setHoldProgress(0);
                      onTriggerRef.current(gesture);
                    }
                  } else {
                    hs.gesture = gesture;
                    hs.startTime = now;
                    setHoldProgress(10);
                  }
                } else if (!gesture) {
                  hs.gesture = null;
                  hs.startTime = 0;
                  setDetectedGesture(null);
                  setHoldProgress(0);
                }
              } else {
                holdStateRef.current.gesture = null;
                setDetectedGesture(null);
                setHoldProgress(0);
              }
            }
            ctx.restore();
          }

          rafId = requestAnimationFrame(renderFrame);
        };

        rafId = requestAnimationFrame(renderFrame);
      } catch (err) {
        if (!active) return;
        setCameraError(
          err?.message || 'Kamera açılamadı. Sağdaki demo kartlarıyla el hareketlerini test edebilirsiniz.'
        );
        setStatus('Kamera bağlantısı yok — Demo Simülasyon Modu');
      }
    }

    init();

    return () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (handLandmarker) {
        try {
          handLandmarker.close();
        } catch {
          // ignore
        }
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const totalPower = rooms.reduce((s, r) => s + (r.sensors?.power_w || 0), 0);
  const living = rooms.find((r) => r.id === 'living_room');
  const activeGestureMeta = gestures.find((g) => g.gesture === detectedGesture);

  return (
    <div className="mr-backdrop" onClick={onClose}>
      <div className="mr-modal" onClick={(e) => e.stopPropagation()}>
        <div className="mr-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Hand size={18} />
            <div>
              <div className="inspector-title">Temassız Kamera MR Modu</div>
              <div className="inspector-sub">{status}</div>
            </div>
          </div>
          <button className="flat-btn" onClick={onClose}>
            <X size={15} /> Kapat
          </button>
        </div>

        <div className="mr-body">
          <div className="mr-stage">
            <video ref={videoRef} playsInline muted style={{ opacity: 0 }} />
            <canvas ref={canvasRef} />

            {cameraError && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  padding: 24,
                  textAlign: 'center',
                  color: '#e4e4e7',
                }}
              >
                <VideoOff size={32} />
                <div style={{ fontWeight: 600 }}>Kamera Kullanılamıyor</div>
                <div style={{ fontSize: 12, color: '#a1a1aa', maxWidth: 340 }}>{cameraError}</div>
              </div>
            )}

            <div className="mr-hud-overlay">
              <div className="mr-hud-row">
                <div className="mr-hud-chip">
                  <Zap size={13} /> Toplam Güç: {totalPower} W
                </div>
                <div className="mr-hud-chip">
                  <Thermometer size={13} /> Salon: {living?.sensors?.temperature?.toFixed(1)} °C
                </div>
              </div>

              <div className="mr-progress-wrap">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span>
                    {activeGestureMeta
                      ? `Algılanan: ${activeGestureMeta.label}`
                      : 'Kameraya 0, 1, 2, 3 veya 5 parmak gösterin (0.8 sn sabit tutun)'}
                  </span>
                  <span>%{holdProgress}</span>
                </div>
                <div className="mr-progress-bar">
                  <div className="mr-progress-fill" style={{ width: `${holdProgress}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="mr-side">
            <div className="section-label">El Hareketi Komutları</div>
            <div className="inspector-sub" style={{ marginBottom: 4 }}>
              Mutfakta veya elleriniz ıslak/kirliyken dokunmadan kontrol sağlar. Test etmek için
              kartlara da tıklayabilirsiniz:
            </div>
            {gestures.map((g) => (
              <button
                key={g.gesture}
                className={`gesture-btn ${detectedGesture === g.gesture ? 'detected' : ''}`}
                onClick={() => onTriggerGesture(g.gesture)}
              >
                <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--ink-primary)' }}>
                  {g.label}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                  {g.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
