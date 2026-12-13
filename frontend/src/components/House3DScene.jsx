import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import { AlertTriangle, DoorOpen, Home, LightbulbOff } from 'lucide-react';
import * as THREE from 'three';

const CAMERA_PRESETS = {
  isometric: { label: 'İzometrik', pos: [9.8, 9.2, 11.4], target: [0, 0.5, 0.8] },
  top: { label: 'Kat Planı', pos: [0, 15.5, 1.8], target: [0, 0, 0.8] },
  entrance: { label: 'Giriş Paneli', pos: [6.2, 3.6, 8.2], target: [2.5, 1.0, 3.0] },
};

function CameraRig({ presetKey }) {
  const { camera } = useThree();
  const controlsRef = useRef();
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.target));
  const animating = useRef(false);

  useEffect(() => {
    const preset = CAMERA_PRESETS[presetKey];
    if (!preset) return;
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    animating.current = true;
  }, [presetKey]);

  useFrame((_, delta) => {
    if (!animating.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 4.5);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();
    if (camera.position.distanceTo(desiredPos.current) < 0.08) {
      animating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={5.5}
      maxDistance={22}
      maxPolarAngle={Math.PI / 2 - 0.1}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
}

function ArchitecturalWall({ position, size, wallColor, capColor, opacity = 1 }) {
  const [w, h, d] = size;
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={wallColor}
          roughness={0.85}
          transparent={opacity < 1}
          opacity={opacity}
        />
      </mesh>
      {/* Architectural section-cut top rim */}
      <mesh position={[0, h / 2 + 0.015, 0]}>
        <boxGeometry args={[w + 0.01, 0.03, d + 0.01]} />
        <meshStandardMaterial color={capColor} roughness={0.6} />
      </mesh>
    </group>
  );
}

function DeviceFixture({ device, room, onToggle }) {
  const [hovered, setHovered] = useState(false);
  const louverRef = useRef();
  const [rx, , rz] = room.position;
  const [rw, , rd] = room.size;

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useFrame(({ clock }) => {
    if (louverRef.current && device.state) {
      louverRef.current.position.y = -0.22 + Math.sin(clock.getElapsedTime() * 3) * 0.03;
    }
  });

  const handleClick = (e) => {
    e.stopPropagation();
    onToggle(device);
  };

  if (device.type === 'light') {
    const level = Math.max(0.25, (device.value || 80) / 100);
    return (
      <group position={[rx, 2.35, rz]}>
        {/* Matte brass/dark ceiling mount & shade */}
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.25, 12]} />
          <meshStandardMaterial color="#3f3f46" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          castShadow
        >
          <cylinderGeometry args={[0.24, 0.34, 0.14, 24]} />
          <meshStandardMaterial
            color={device.state ? '#fef3c7' : hovered ? '#94a3b8' : '#71717a'}
            emissive={device.state ? '#f59e0b' : '#000000'}
            emissiveIntensity={device.state ? 1.15 * level : 0}
            roughness={0.4}
          />
        </mesh>
        {device.state && (
          <pointLight
            position={[0, -0.35, 0]}
            color="#ffd89b"
            intensity={5.2 * level}
            distance={7.5}
            decay={2}
          />
        )}
      </group>
    );
  }

  if (device.type === 'ac') {
    return (
      <group position={[rx - rw / 2 + 0.24, 1.5, rz]}>
        <mesh
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          castShadow
        >
          <boxGeometry args={[0.22, 0.32, 1.15]} />
          <meshStandardMaterial
            color={hovered ? '#e4e4e7' : '#f4f4f5'}
            roughness={0.35}
          />
        </mesh>
        {/* Status strip */}
        <mesh position={[0.115, -0.08, 0]}>
          <boxGeometry args={[0.015, 0.04, 0.8]} />
          <meshStandardMaterial
            color={device.state ? '#3b82f6' : '#a1a1aa'}
            emissive={device.state ? '#2563eb' : '#000000'}
            emissiveIntensity={device.state ? 1.2 : 0}
          />
        </mesh>
        {/* Subtle airflow indicator */}
        {device.state && (
          <mesh ref={louverRef} position={[0.26, -0.22, 0]}>
            <boxGeometry args={[0.16, 0.02, 0.85]} />
            <meshStandardMaterial color="#93c5fd" transparent opacity={0.55} />
          </mesh>
        )}
      </group>
    );
  }

  if (device.type === 'plug') {
    return (
      <group position={[rx + rw / 2 - 0.55, 0.96, rz - rd / 2 + 0.52]}>
        <mesh
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          castShadow
        >
          <boxGeometry args={[0.26, 0.24, 0.26]} />
          <meshStandardMaterial
            color={device.state ? '#22c55e' : hovered ? '#9ca3af' : '#71717a'}
            emissive={device.state ? '#16a34a' : '#000000'}
            emissiveIntensity={device.state ? 0.65 : 0}
            roughness={0.35}
          />
        </mesh>
      </group>
    );
  }

  if (device.type === 'door_lock') {
    return (
      <group position={[rx + 0.44, 1.05, rz + rd / 2 - 0.12]}>
        <mesh
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          castShadow
        >
          <boxGeometry args={[0.24, 0.4, 0.14]} />
          <meshStandardMaterial color="#27272a" roughness={0.4} metalness={0.3} />
        </mesh>
        {/* Lock status indicator LED bar */}
        <mesh position={[0, 0.1, 0.075]}>
          <boxGeometry args={[0.12, 0.06, 0.01]} />
          <meshStandardMaterial
            color={device.state ? '#22c55e' : '#f59e0b'}
            emissive={device.state ? '#16a34a' : '#d97706'}
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>
    );
  }

  return null;
}

function RoomFurniture({ room }) {
  const [rx, , rz] = room.position;
  const [rw, , rd] = room.size;

  if (room.id === 'living_room') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Woven area rug */}
        <mesh position={[-0.3, 0.01, 0.15]} receiveShadow>
          <boxGeometry args={[2.9, 0.02, 2.5]} />
          <meshStandardMaterial color="#e5e0d5" roughness={0.95} />
        </mesh>
        {/* Sofa base + backrest + cushions */}
        <mesh position={[-0.7, 0.2, -0.7]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.36, 0.85]} />
          <meshStandardMaterial color="#57534e" roughness={0.85} />
        </mesh>
        <mesh position={[-0.7, 0.46, -1.03]} castShadow>
          <boxGeometry args={[2.2, 0.38, 0.18]} />
          <meshStandardMaterial color="#44403c" roughness={0.85} />
        </mesh>
        <mesh position={[-1.4, 0.44, -0.75]} rotation={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.32, 0.24, 0.16]} />
          <meshStandardMaterial color="#d97706" roughness={0.9} />
        </mesh>
        {/* L-chaise extension */}
        <mesh position={[-1.42, 0.2, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.76, 0.36, 0.7]} />
          <meshStandardMaterial color="#57534e" roughness={0.85} />
        </mesh>
        {/* Oak coffee table */}
        <mesh position={[-0.35, 0.2, 0.45]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.06, 0.65]} />
          <meshStandardMaterial color="#a17c5b" roughness={0.6} />
        </mesh>
        <mesh position={[-0.35, 0.1, 0.45]}>
          <boxGeometry args={[0.95, 0.16, 0.45]} />
          <meshStandardMaterial color="#27272a" roughness={0.5} />
        </mesh>
        {/* Media console + matte wall TV */}
        <mesh position={[1.4, 0.22, 0.1]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 0.42, 1.75]} />
          <meshStandardMaterial color="#8c6d52" roughness={0.65} />
        </mesh>
        <mesh position={[1.52, 0.82, 0.1]} castShadow>
          <boxGeometry args={[0.06, 0.65, 1.3]} />
          <meshStandardMaterial color="#18181b" roughness={0.3} />
        </mesh>
        {/* Potted plant */}
        <mesh position={[1.7, 0.16, -1.55]} castShadow>
          <cylinderGeometry args={[0.18, 0.14, 0.32, 16]} />
          <meshStandardMaterial color="#d6d3cd" roughness={0.7} />
        </mesh>
        <mesh position={[1.7, 0.45, -1.55]} castShadow>
          <dodecahedronGeometry args={[0.25, 0]} />
          <meshStandardMaterial color="#4d7c5b" roughness={0.85} />
        </mesh>
      </group>
    );
  }

  if (room.id === 'kitchen') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Main stone countertop & matte cabinets */}
        <mesh position={[0.15, 0.4, -rd / 2 + 0.5]} castShadow receiveShadow>
          <boxGeometry args={[rw - 0.8, 0.78, 0.68]} />
          <meshStandardMaterial color="#52525b" roughness={0.6} />
        </mesh>
        <mesh position={[0.15, 0.81, -rd / 2 + 0.5]} castShadow receiveShadow>
          <boxGeometry args={[rw - 0.76, 0.06, 0.72]} />
          <meshStandardMaterial color="#f4f4f5" roughness={0.3} />
        </mesh>
        {/* Induction cooktop */}
        <mesh position={[-0.55, 0.845, -rd / 2 + 0.5]}>
          <boxGeometry args={[0.78, 0.02, 0.5]} />
          <meshStandardMaterial color="#18181b" roughness={0.2} />
        </mesh>
        {/* Stainless sink */}
        <mesh position={[0.65, 0.842, -rd / 2 + 0.5]}>
          <boxGeometry args={[0.65, 0.02, 0.45]} />
          <meshStandardMaterial color="#a1a1aa" metalness={0.7} roughness={0.25} />
        </mesh>
        {/* Kitchen island */}
        <mesh position={[-0.2, 0.42, 0.55]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.82, 0.78]} />
          <meshStandardMaterial color="#e4e4e7" roughness={0.5} />
        </mesh>
        <mesh position={[-0.2, 0.85, 0.55]} castShadow>
          <boxGeometry args={[1.72, 0.06, 0.85]} />
          <meshStandardMaterial color="#b08d6a" roughness={0.55} />
        </mesh>
        {/* Two minimalist stools */}
        {[-0.55, 0.15].map((sx, idx) => (
          <group key={idx} position={[sx, 0, 1.18]}>
            <mesh position={[0, 0.3, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 0.58, 12]} />
              <meshStandardMaterial color="#27272a" />
            </mesh>
            <mesh position={[0, 0.6, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.18, 0.05, 16]} />
              <meshStandardMaterial color="#a17c5b" />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (room.id === 'bedroom') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Timber platform bed */}
        <mesh position={[-0.55, 0.18, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.28, 1.65]} />
          <meshStandardMaterial color="#9c7a59" roughness={0.65} />
        </mesh>
        {/* Headboard */}
        <mesh position={[-1.55, 0.52, 0.2]} castShadow>
          <boxGeometry args={[0.12, 0.72, 1.7]} />
          <meshStandardMaterial color="#7c5d41" roughness={0.7} />
        </mesh>
        {/* Crisp mattress & folded duvet */}
        <mesh position={[-0.5, 0.36, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 0.16, 1.52]} />
          <meshStandardMaterial color="#fafaf9" roughness={0.85} />
        </mesh>
        <mesh position={[-0.15, 0.4, 0.2]} castShadow>
          <boxGeometry args={[1.25, 0.12, 1.54]} />
          <meshStandardMaterial color="#d6d3cd" roughness={0.9} />
        </mesh>
        {/* Two pillows */}
        <mesh position={[-1.25, 0.48, -0.22]} castShadow>
          <boxGeometry args={[0.36, 0.1, 0.56]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} />
        </mesh>
        <mesh position={[-1.25, 0.48, 0.62]} castShadow>
          <boxGeometry args={[0.36, 0.1, 0.56]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} />
        </mesh>
        {/* Nightstands */}
        <mesh position={[-1.4, 0.24, -0.95]} castShadow>
          <boxGeometry args={[0.42, 0.44, 0.42]} />
          <meshStandardMaterial color="#8c6d52" roughness={0.65} />
        </mesh>
        <mesh position={[-1.4, 0.24, 1.35]} castShadow>
          <boxGeometry args={[0.42, 0.44, 0.42]} />
          <meshStandardMaterial color="#8c6d52" roughness={0.65} />
        </mesh>
        {/* Tall wardrobe */}
        <mesh position={[1.45, 0.7, -1.25]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 1.38, 0.55]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (room.id === 'entrance') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Timber Front Door */}
        <mesh position={[0, 0.86, rd / 2 - 0.07]} castShadow>
          <boxGeometry args={[1.05, 1.72, 0.09]} />
          <meshStandardMaterial color="#8b5e3c" roughness={0.65} />
        </mesh>
        {/* Door handle */}
        <mesh position={[-0.36, 0.85, rd / 2 - 0.14]}>
          <boxGeometry args={[0.14, 0.04, 0.08]} />
          <meshStandardMaterial color="#d4d4d8" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Entryway bench */}
        <mesh position={[-1.1, 0.22, -0.9]} castShadow receiveShadow>
          <boxGeometry args={[1.35, 0.42, 0.45]} />
          <meshStandardMaterial color="#a17c5b" roughness={0.65} />
        </mesh>
        {/* Magnetic Wall-Mounted Tablet Kiosk */}
        <group position={[rw / 2 - 0.14, 1.15, -0.2]}>
          <mesh castShadow>
            <boxGeometry args={[0.06, 0.42, 0.66]} />
            <meshStandardMaterial color="#27272a" roughness={0.35} metalness={0.4} />
          </mesh>
          <mesh position={[-0.035, 0, 0]}>
            <boxGeometry args={[0.01, 0.35, 0.58]} />
            <meshStandardMaterial color="#f5f4f0" emissive="#d6d3cd" emissiveIntensity={0.35} />
          </mesh>
        </group>
      </group>
    );
  }

  return null;
}

function RoomUnit({ room, devices, selectedRoomId, onSelectRoom, onToggleDevice, theme }) {
  const [rx, , rz] = room.position;
  const [rw, , rd] = room.size;
  const isSelected = selectedRoomId === room.id;
  const isSmokeAlarm = (room.sensors?.smoke || 0) > 300;

  const isDark = theme === 'dark';
  const wallColor = isDark ? '#2c2c29' : '#f7f5f0';
  const capColor = isDark ? '#52524e' : '#3f3f46';

  const isWoodRoom = room.id === 'living_room' || room.id === 'bedroom';
  const defaultFloor = isWoodRoom
    ? isDark
      ? '#4a3d31'
      : '#d9c3a5'
    : isDark
    ? '#31312e'
    : '#dfd9ce';

  const floorColor = isSmokeAlarm ? '#dc2626' : isSelected ? '#bfdbfe' : defaultFloor;

  const wallHeight = 1.65;
  const wallT = 0.1;

  return (
    <group>
      {/* Floor slab */}
      <mesh
        position={[rx, 0, rz]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom(room.id);
        }}
      >
        <boxGeometry args={[rw - 0.04, 0.12, rd - 0.04]} />
        <meshStandardMaterial color={floorColor} roughness={0.78} />
      </mesh>

      {/* Architectural Walls with dark top section caps */}
      <ArchitecturalWall
        position={[rx, wallHeight / 2, rz - rd / 2 + wallT / 2]}
        size={[rw, wallHeight, wallT]}
        wallColor={wallColor}
        capColor={capColor}
      />
      <ArchitecturalWall
        position={[rx, wallHeight / 2, rz + rd / 2 - wallT / 2]}
        size={[rw, wallHeight, wallT]}
        wallColor={wallColor}
        capColor={capColor}
        opacity={0.35}
      />
      <ArchitecturalWall
        position={[rx - rw / 2 + wallT / 2, wallHeight / 2, rz]}
        size={[wallT, wallHeight, rd]}
        wallColor={wallColor}
        capColor={capColor}
      />
      <ArchitecturalWall
        position={[rx + rw / 2 - wallT / 2, wallHeight / 2, rz]}
        size={[wallT, wallHeight, rd]}
        wallColor={wallColor}
        capColor={capColor}
        opacity={0.75}
      />

      <RoomFurniture room={room} />

      {devices.map((dev) => (
        <DeviceFixture key={dev.id} device={dev} room={room} onToggle={onToggleDevice} />
      ))}

      {/* Clean Minimal Floating Room Tag */}
      <Html position={[rx, 2.08, rz]} center distanceFactor={14}>
        <div className={`room-pill-3d ${isSmokeAlarm ? 'alarm' : ''}`}>
          <span>{room.name}</span>
          <span className="room-pill-temp">
            {isSmokeAlarm
              ? `${room.sensors.smoke} ppm`
              : `${room.sensors?.temperature?.toFixed(1)}°C`}
          </span>
        </div>
      </Html>
    </group>
  );
}

export default function House3DScene({
  rooms,
  devices,
  selectedRoomId,
  onSelectRoom,
  onToggleDevice,
  onQuickScene,
  alerts,
  onClearAlerts,
  theme,
}) {
  const [presetKey, setPresetKey] = useState('isometric');
  const isDark = theme === 'dark';

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {alerts.length > 0 && (
        <div className="alert-strip">
          <AlertTriangle size={16} />
          <span>{alerts[0].message}</span>
          <button
            className="hud-btn danger"
            style={{ padding: '4px 9px', fontSize: 11 }}
            onClick={onClearAlerts}
          >
            Sıfırla
          </button>
        </div>
      )}

      {/* Bottom Floating Scene & Camera Bars */}
      <div className="stage-footer">
        <div className="scene-bar">
          <button className="scene-pill-btn" onClick={() => onQuickScene('WELCOME_HOME')}>
            <Home size={14} /> Hoş Geldin
          </button>
          <button className="scene-pill-btn" onClick={() => onQuickScene('ALL_LIGHTS_OFF')}>
            <LightbulbOff size={14} /> Işıkları Kapat
          </button>
          <button className="scene-pill-btn" onClick={() => onQuickScene('AWAY_MODE')}>
            <DoorOpen size={14} /> Evden Çıkış
          </button>
        </div>

        <div className="camera-bar">
          {Object.entries(CAMERA_PRESETS).map(([key, item]) => (
            <button
              key={key}
              className={`scene-pill-btn ${presetKey === key ? 'active' : ''}`}
              onClick={() => setPresetKey(key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <Canvas shadows camera={{ position: [9.8, 9.2, 11.4], fov: 40 }}>
        <color attach="background" args={[isDark ? '#141413' : '#eceae4']} />
        <hemisphereLight
          skyColor={isDark ? '#3f3f46' : '#ffffff'}
          groundColor={isDark ? '#18181b' : '#d6d3cd'}
          intensity={isDark ? 0.55 : 0.78}
        />
        <directionalLight
          position={[9, 15, 10]}
          intensity={isDark ? 0.85 : 1.1}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />

        {/* Matte Architectural Plinth Base */}
        <mesh position={[-0.1, -0.1, 0.75]} receiveShadow>
          <boxGeometry args={[10.8, 0.14, 9.6]} />
          <meshStandardMaterial color={isDark ? '#1d1d1b' : '#e2dfd7'} roughness={0.9} />
        </mesh>

        <ContactShadows
          position={[0, -0.17, 0.75]}
          opacity={isDark ? 0.5 : 0.28}
          scale={20}
          blur={2.4}
          far={5}
        />

        {rooms.map((room) => (
          <RoomUnit
            key={room.id}
            room={room}
            devices={devices.filter((d) => d.roomId === room.id)}
            selectedRoomId={selectedRoomId}
            onSelectRoom={onSelectRoom}
            onToggleDevice={onToggleDevice}
            theme={theme}
          />
        ))}

        <CameraRig presetKey={presetKey} />
      </Canvas>
    </div>
  );
}
