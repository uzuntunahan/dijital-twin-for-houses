import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import { AlertTriangle, DoorOpen, Home, LightbulbOff } from 'lucide-react';
import * as THREE from 'three';

const CAMERA_PRESETS = {
  isometric: { label: 'İzometrik', pos: [13.8, 13.2, 16.2], target: [-0.8, 0.35, 1.1] },
  top: { label: 'Kat Planı', pos: [-0.2, 19.5, 1.4], target: [-0.2, 0, 0.9] },
  entrance: { label: 'Giriş & Antre', pos: [8.4, 4.2, 7.2], target: [4.1, 0.9, 1.1] },
  veranda: { label: 'Salon & Veranda', pos: [-7.2, 5.2, 11.6], target: [-2.6, 0.7, 3.6] },
};

const WALL_HEIGHT = 1.85;
const WALL_THICK = 0.14;

function CameraRig({ presetKey, selectedRoomId, rooms }) {
  const { camera } = useThree();
  const controlsRef = useRef();
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;

  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.target));
  const animating = useRef(false);
  const prevSelectionRef = useRef({ presetKey, selectedRoomId });

  useEffect(() => {
    const prev = prevSelectionRef.current;
    if (prev.presetKey === presetKey && prev.selectedRoomId === selectedRoomId) {
      return;
    }
    prevSelectionRef.current = { presetKey, selectedRoomId };

    if (selectedRoomId) {
      const targetRoom = roomsRef.current.find((r) => r.id === selectedRoomId);
      if (targetRoom) {
        const [rx, , rz] = targetRoom.position;
        const [rw, , rd] = targetRoom.size;
        const span = Math.max(rw, rd);
        desiredTarget.current.set(rx, 0.55, rz);
        desiredPos.current.set(
          rx + span * 0.95 + 1.4,
          Math.max(4.6, span * 0.85 + 1.6),
          rz + span * 1.05 + 1.6
        );
        animating.current = true;
        return;
      }
    }

    const preset = CAMERA_PRESETS[presetKey];
    if (!preset) return;
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    animating.current = true;
  }, [presetKey, selectedRoomId]);

  useFrame((_, delta) => {
    if (!animating.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 4.2);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(desiredPos.current) < 0.08 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.08
    ) {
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
      maxDistance={28}
      maxPolarAngle={Math.PI / 2 - 0.08}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
}

/**
 * Splits a wall along its local X axis around openings (doors, portals, windows, sliding glass doors)
 * so transitions and sightlines are architecturally authentic.
 */
function SegmentedWall({ length, openings = [], position, rotationY = 0, wallColor, capColor, frameColor }) {
  const half = length / 2;
  const sorted = [...openings].sort((a, b) => (a.offset - a.width / 2) - (b.offset - b.width / 2));

  const solids = [];
  let cursor = -half;
  for (const op of sorted) {
    const start = Math.max(-half, op.offset - op.width / 2);
    const end = Math.min(half, op.offset + op.width / 2);
    if (start - cursor > 0.04) {
      solids.push({ cx: (cursor + start) / 2, w: start - cursor });
    }
    cursor = Math.max(cursor, end);
  }
  if (half - cursor > 0.04) {
    solids.push({ cx: (cursor + half) / 2, w: half - cursor });
  }

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Solid full-height wall segments */}
      {solids.map((seg, i) => (
        <group key={`s-${i}`} position={[seg.cx, WALL_HEIGHT / 2, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[seg.w, WALL_HEIGHT, WALL_THICK]} />
            <meshStandardMaterial color={wallColor} roughness={0.86} />
          </mesh>
          <mesh position={[0, WALL_HEIGHT / 2 + 0.018, 0]}>
            <boxGeometry args={[seg.w + 0.01, 0.036, WALL_THICK + 0.01]} />
            <meshStandardMaterial color={capColor} roughness={0.58} />
          </mesh>
        </group>
      ))}

      {/* Architectural Openings */}
      {sorted.map((op, i) => {
        const w = op.width;
        const cx = op.offset;

        if (op.kind === 'portal') {
          return (
            <group key={`o-${i}`} position={[cx, 0, 0]}>
              <mesh position={[-w / 2 + 0.03, WALL_HEIGHT / 2, 0]}>
                <boxGeometry args={[0.06, WALL_HEIGHT, WALL_THICK + 0.02]} />
                <meshStandardMaterial color={frameColor} roughness={0.55} />
              </mesh>
              <mesh position={[w / 2 - 0.03, WALL_HEIGHT / 2, 0]}>
                <boxGeometry args={[0.06, WALL_HEIGHT, WALL_THICK + 0.02]} />
                <meshStandardMaterial color={frameColor} roughness={0.55} />
              </mesh>
            </group>
          );
        }

        if (op.kind === 'door' || op.kind === 'exterior_door') {
          const isExt = op.kind === 'exterior_door';
          const leafColor = isExt ? '#6e452a' : '#b8946e';
          const swingDir = op.swing || 1;
          const openAngle = isExt ? 0.12 : swingDir * 0.62;
          return (
            <group key={`o-${i}`} position={[cx, 0, 0]}>
              {/* Door Jambs */}
              <mesh position={[-w / 2 + 0.025, WALL_HEIGHT * 0.46, 0]}>
                <boxGeometry args={[0.05, WALL_HEIGHT * 0.92, WALL_THICK + 0.03]} />
                <meshStandardMaterial color={frameColor} roughness={0.5} />
              </mesh>
              <mesh position={[w / 2 - 0.025, WALL_HEIGHT * 0.46, 0]}>
                <boxGeometry args={[0.05, WALL_HEIGHT * 0.92, WALL_THICK + 0.03]} />
                <meshStandardMaterial color={frameColor} roughness={0.5} />
              </mesh>
              {/* Hinged door leaf */}
              <group position={[-w / 2 + 0.05, 0, 0]} rotation={[0, openAngle, 0]}>
                <mesh position={[(w - 0.1) / 2, WALL_HEIGHT * 0.44, 0]} castShadow>
                  <boxGeometry args={[w - 0.1, WALL_HEIGHT * 0.88, 0.05]} />
                  <meshStandardMaterial color={leafColor} roughness={0.62} />
                </mesh>
                <mesh position={[w - 0.22, 0.82, 0.04]}>
                  <boxGeometry args={[0.1, 0.03, 0.06]} />
                  <meshStandardMaterial color="#d4d4d8" metalness={0.8} roughness={0.22} />
                </mesh>
              </group>
            </group>
          );
        }

        if (op.kind === 'sliding_door') {
          return (
            <group key={`o-${i}`} position={[cx, 0, 0]}>
              {/* Top & bottom aluminum tracks */}
              <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[w, 0.06, WALL_THICK + 0.02]} />
                <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.5} />
              </mesh>
              <mesh position={[0, WALL_HEIGHT - 0.05, 0]}>
                <boxGeometry args={[w, 0.08, WALL_THICK + 0.02]} />
                <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.5} />
              </mesh>
              {/* Two glass sliding panels (one slightly ajar) */}
              <mesh position={[-w * 0.24, WALL_HEIGHT * 0.47, -0.02]}>
                <boxGeometry args={[w * 0.48, WALL_HEIGHT * 0.9, 0.03]} />
                <meshStandardMaterial color="#bae6fd" transparent opacity={0.38} roughness={0.15} />
              </mesh>
              <mesh position={[w * 0.18, WALL_HEIGHT * 0.47, 0.025]}>
                <boxGeometry args={[w * 0.48, WALL_HEIGHT * 0.9, 0.03]} />
                <meshStandardMaterial color="#bae6fd" transparent opacity={0.32} roughness={0.15} />
              </mesh>
            </group>
          );
        }

        // Standard window or high-sill frosted bathroom/WC window
        const isFrosted = op.kind === 'frosted_window';
        const sillH = isFrosted ? 1.15 : 0.72;
        const winH = WALL_HEIGHT - sillH - 0.1;
        return (
          <group key={`o-${i}`} position={[cx, 0, 0]}>
            {/* Lower sill wall */}
            <mesh position={[0, sillH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, sillH, WALL_THICK]} />
              <meshStandardMaterial color={wallColor} roughness={0.86} />
            </mesh>
            {/* Window sill ledge */}
            <mesh position={[0, sillH + 0.02, 0]}>
              <boxGeometry args={[w + 0.06, 0.04, WALL_THICK + 0.06]} />
              <meshStandardMaterial color={frameColor} roughness={0.45} />
            </mesh>
            {/* Glazing pane */}
            <mesh position={[0, sillH + winH / 2, 0]}>
              <boxGeometry args={[w - 0.06, winH, 0.03]} />
              <meshStandardMaterial
                color={isFrosted ? '#e2e8f0' : '#bae6fd'}
                transparent
                opacity={isFrosted ? 0.68 : 0.42}
                roughness={isFrosted ? 0.65 : 0.12}
              />
            </mesh>
            {/* Center mullion & top frame */}
            <mesh position={[0, sillH + winH / 2, 0]}>
              <boxGeometry args={[0.04, winH, 0.06]} />
              <meshStandardMaterial color={frameColor} roughness={0.4} />
            </mesh>
            <mesh position={[0, WALL_HEIGHT - 0.05, 0]}>
              <boxGeometry args={[w, 0.06, WALL_THICK + 0.02]} />
              <meshStandardMaterial color={frameColor} roughness={0.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function getWindowBlindMounts(room) {
  if (room.isOutdoor || room.id === 'bathroom' || room.id === 'wc') return [];
  const [rx, , rz] = room.position;
  const [rw, , rd] = room.size;
  const openings = room.openings || {};
  const inset = WALL_THICK + 0.04;
  const mounts = [];

  for (const wallKey of ['north', 'south', 'west', 'east']) {
    const list = openings[wallKey] || [];
    for (let idx = 0; idx < list.length; idx++) {
      const op = list[idx];
      if (op.kind !== 'window' && op.kind !== 'sliding_door') continue;

      let pos;
      let rotY;
      if (wallKey === 'north') {
        pos = [rx + op.offset, 0, rz - rd / 2 + inset];
        rotY = 0;
      } else if (wallKey === 'south') {
        pos = [rx + op.offset, 0, rz + rd / 2 - inset];
        rotY = Math.PI;
      } else if (wallKey === 'west') {
        pos = [rx - rw / 2 + inset, 0, rz - op.offset];
        rotY = Math.PI / 2;
      } else {
        pos = [rx + rw / 2 - inset, 0, rz - op.offset];
        rotY = -Math.PI / 2;
      }

      mounts.push({
        key: `${room.id}-${wallKey}-${idx}`,
        pos,
        rotY,
        width: op.width,
        maxDrop: op.kind === 'sliding_door' ? 1.68 : 1.04,
      });
    }
  }
  return mounts;
}

const BLIND_TOP_Y = WALL_HEIGHT - 0.09;
const BLIND_MIN_DROP = 0.07;
const BLIND_MOTOR_SPEED = 0.22; // ~4.5s full linear travel

function RollerBlind({ mount, isOpen, openValue, onToggleBlind, onHover }) {
  const fabricRef = useRef();
  const barRef = useRef();
  const targetOpen = isOpen ? Math.max(0, Math.min(1, (openValue ?? 100) / 100)) : 0;
  const openRatioRef = useRef(targetOpen);

  useFrame((_, delta) => {
    const current = openRatioRef.current;
    const diff = targetOpen - current;
    if (Math.abs(diff) > 0.001) {
      const step = Math.min(Math.abs(diff), delta * BLIND_MOTOR_SPEED);
      openRatioRef.current = current + Math.sign(diff) * step;
    } else {
      openRatioRef.current = targetOpen;
    }

    const r = openRatioRef.current;
    const dropH = BLIND_MIN_DROP + (1 - r) * (mount.maxDrop - BLIND_MIN_DROP);
    if (fabricRef.current) {
      fabricRef.current.scale.y = dropH;
      fabricRef.current.position.y = BLIND_TOP_Y - dropH / 2;
    }
    if (barRef.current) {
      barRef.current.position.y = BLIND_TOP_Y - dropH;
    }
  });

  const initialDrop = BLIND_MIN_DROP + (1 - targetOpen) * (mount.maxDrop - BLIND_MIN_DROP);

  return (
    <group
      position={mount.pos}
      rotation={[0, mount.rotY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onToggleBlind(mount.key, isOpen);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
    >
      {/* Top roller cassette housing */}
      <mesh position={[0, BLIND_TOP_Y + 0.035, 0]} castShadow>
        <boxGeometry args={[mount.width + 0.08, 0.075, 0.075]} />
        <meshStandardMaterial color="#3f3f46" metalness={0.55} roughness={0.35} />
      </mesh>
      {/* Top-down roller blind fabric */}
      <mesh ref={fabricRef} position={[0, BLIND_TOP_Y - initialDrop / 2, 0.015]} castShadow>
        <boxGeometry args={[mount.width - 0.02, 1, 0.025]} />
        <meshStandardMaterial color={isOpen ? '#e8e3d9' : '#d4ccc0'} roughness={0.92} />
      </mesh>
      {/* Bottom aluminum weight bar */}
      <mesh ref={barRef} position={[0, BLIND_TOP_Y - initialDrop, 0.015]}>
        <boxGeometry args={[mount.width - 0.01, 0.03, 0.038]} />
        <meshStandardMaterial color="#52525b" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

function RoomCurtains({ room, device, curtainSync }) {
  const [hovered, setHovered] = useState(false);
  const [localRoomBase, setLocalRoomBase] = useState({ state: true, value: 100 });
  const [blindOverrides, setBlindOverrides] = useState({});

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  // Clear per-window overrides whenever this room's curtain device changes
  useEffect(() => {
    setBlindOverrides({});
  }, [device?.state, device?.value]);

  // Sync on explicit room button or global curtain scene
  useEffect(() => {
    if (!curtainSync || curtainSync.nonce === 0) return;
    if (curtainSync.roomId === room.id || curtainSync.roomId === 'ALL') {
      setBlindOverrides({});
      if (!device && curtainSync.roomId === 'ALL' && typeof curtainSync.globalState === 'boolean') {
        setLocalRoomBase({ state: curtainSync.globalState, value: curtainSync.globalState ? 100 : 0 });
      }
    }
  }, [curtainSync?.nonce, curtainSync?.roomId, curtainSync?.globalState, room.id, device]);

  const mounts = getWindowBlindMounts(room);
  if (mounts.length === 0) return null;

  const baseState = device
    ? { state: device.state, value: device.value ?? 100 }
    : localRoomBase;

  const handleToggleBlind = (mountKey, currentIsOpen) => {
    setBlindOverrides((prev) => ({
      ...prev,
      [mountKey]: {
        state: !currentIsOpen,
        value: !currentIsOpen ? 100 : 0,
      },
    }));
  };

  return mounts.map((mount) => {
    const eff = blindOverrides[mount.key] || baseState;
    return (
      <RollerBlind
        key={mount.key}
        mount={mount}
        isOpen={eff.state}
        openValue={eff.value}
        onToggleBlind={handleToggleBlind}
        onHover={setHovered}
      />
    );
  });
}

function DeviceFixture({ device, room, onToggle }) {
  const [hovered, setHovered] = useState(false);
  const fanRef = useRef();
  const louverRef = useRef();
  const [rx, , rz] = room.position;
  const [rw, , rd] = room.size;

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useFrame(({ clock }, delta) => {
    if (fanRef.current && device.state) {
      fanRef.current.rotation.z += delta * 10.5;
    }
    if (louverRef.current && device.state) {
      louverRef.current.position.y = -0.22 + Math.sin(clock.getElapsedTime() * 3) * 0.025;
    }
  });

  const handleClick = (e) => {
    e.stopPropagation();
    onToggle(device);
  };

  if (device.type === 'light') {
    const level = Math.max(0.25, (device.value || 80) / 100);
    const yPos = room.id === 'balcony' ? 1.55 : room.id === 'hallway' ? 2.15 : 2.38;
    const zOffset = room.id === 'balcony' ? -rd / 2 + 0.16 : 0;
    const xOffset = room.id === 'balcony' ? 0 : 0;

    return (
      <group position={[rx + xOffset, yPos, rz + zOffset]}>
        {room.id !== 'balcony' && (
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.22, 10]} />
            <meshStandardMaterial color="#3f3f46" metalness={0.4} roughness={0.5} />
          </mesh>
        )}
        <mesh
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          castShadow
        >
          {room.id === 'balcony' ? (
            <boxGeometry args={[0.42, 0.16, 0.18]} />
          ) : (
            <cylinderGeometry args={[0.18, 0.26, 0.12, 20]} />
          )}
          <meshStandardMaterial
            color={device.state ? '#fef3c7' : hovered ? '#94a3b8' : '#71717a'}
            emissive={device.state ? '#f59e0b' : '#000000'}
            emissiveIntensity={device.state ? 1.15 * level : 0}
            roughness={0.35}
          />
        </mesh>
        {device.state && (
          <pointLight
            position={[0, -0.35, 0]}
            color="#ffd89b"
            intensity={room.id === 'living_room' ? 6.0 * level : 3.8 * level}
            distance={room.id === 'living_room' ? 8.5 : 5.8}
            decay={2}
          />
        )}
      </group>
    );
  }

  if (device.type === 'ac') {
    const xOffset = room.id === 'living_room' ? -rw / 2 + 0.25 : -rw / 2 + 0.25;
    return (
      <group position={[rx + xOffset, 1.56, rz - 0.55]}>
        <mesh
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          castShadow
        >
          <boxGeometry args={[0.22, 0.3, 1.05]} />
          <meshStandardMaterial color={hovered ? '#e4e4e7' : '#f4f4f5'} roughness={0.35} />
        </mesh>
        <mesh position={[0.115, -0.07, 0]}>
          <boxGeometry args={[0.015, 0.04, 0.72]} />
          <meshStandardMaterial
            color={device.state ? '#3b82f6' : '#a1a1aa'}
            emissive={device.state ? '#2563eb' : '#000000'}
            emissiveIntensity={device.state ? 1.2 : 0}
          />
        </mesh>
        {device.state && (
          <mesh ref={louverRef} position={[0.25, -0.22, 0]}>
            <boxGeometry args={[0.16, 0.02, 0.76]} />
            <meshStandardMaterial color="#93c5fd" transparent opacity={0.55} />
          </mesh>
        )}
      </group>
    );
  }

  if (device.type === 'fan') {
    return (
      <group position={[rx + 0.45, 1.48, rz - rd / 2 + 0.16]}>
        <mesh
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          castShadow
        >
          <boxGeometry args={[0.38, 0.38, 0.12]} />
          <meshStandardMaterial color={hovered ? '#dbeafe' : '#f4f4f5'} roughness={0.4} />
        </mesh>
        <group ref={fanRef} position={[0, 0, 0.08]}>
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, i) => (
            <mesh key={i} rotation={[0, 0, ang]}>
              <boxGeometry args={[0.055, 0.24, 0.02]} />
              <meshStandardMaterial
                color={device.state ? '#2563eb' : '#71717a'}
                emissive={device.state ? '#1d4ed8' : '#000000'}
                emissiveIntensity={device.state ? 0.5 : 0}
              />
            </mesh>
          ))}
        </group>
      </group>
    );
  }

  if (device.type === 'plug') {
    const plugPos =
      room.id === 'study_room'
        ? [rx + rw / 2 - 0.52, 0.86, rz + 0.15]
        : [rx + rw / 2 - 0.42, 0.96, rz - rd / 2 + 0.45];
    return (
      <mesh
        position={plugPos}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
        castShadow
      >
        <boxGeometry args={[0.24, 0.22, 0.24]} />
        <meshStandardMaterial
          color={device.state ? '#22c55e' : hovered ? '#9ca3af' : '#71717a'}
          emissive={device.state ? '#16a34a' : '#000000'}
          emissiveIntensity={device.state ? 0.7 : 0}
          roughness={0.35}
        />
      </mesh>
    );
  }

  if (device.type === 'door_lock') {
    return (
      <group position={[rx + 0.62, 1.05, rz + rd / 2 - 0.14]}>
        <mesh
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          castShadow
        >
          <boxGeometry args={[0.22, 0.36, 0.14]} />
          <meshStandardMaterial color="#27272a" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.09, 0.075]}>
          <boxGeometry args={[0.11, 0.06, 0.01]} />
          <meshStandardMaterial
            color={device.state ? '#22c55e' : '#f59e0b'}
            emissive={device.state ? '#16a34a' : '#d97706'}
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>
    );
  }

  if (device.type === 'curtain') {
    return null;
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
        <mesh position={[-1.05, 0.01, -0.05]} receiveShadow>
          <boxGeometry args={[3.1, 0.02, 2.55]} />
          <meshStandardMaterial color="#e5e0d5" roughness={0.95} />
        </mesh>
        {/* L-shaped sectional sofa */}
        <mesh position={[-1.25, 0.2, -1.05]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.38, 0.88]} />
          <meshStandardMaterial color="#57534e" roughness={0.85} />
        </mesh>
        <mesh position={[-1.25, 0.48, -1.42]} castShadow>
          <boxGeometry args={[2.5, 0.42, 0.16]} />
          <meshStandardMaterial color="#44403c" roughness={0.85} />
        </mesh>
        <mesh position={[-2.08, 0.2, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[0.84, 0.38, 0.9]} />
          <meshStandardMaterial color="#57534e" roughness={0.85} />
        </mesh>
        <mesh position={[-1.85, 0.46, -1.1]} rotation={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.32, 0.24, 0.16]} />
          <meshStandardMaterial color="#d97706" roughness={0.9} />
        </mesh>
        {/* Oak coffee table */}
        <mesh position={[-0.95, 0.2, 0.15]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.06, 0.65]} />
          <meshStandardMaterial color="#a17c5b" roughness={0.6} />
        </mesh>
        <mesh position={[-0.95, 0.1, 0.15]}>
          <boxGeometry args={[0.92, 0.16, 0.42]} />
          <meshStandardMaterial color="#27272a" />
        </mesh>
        {/* Media console & TV against East partition */}
        <mesh position={[2.6, 0.24, -0.15]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.44, 1.85]} />
          <meshStandardMaterial color="#8c6d52" roughness={0.65} />
        </mesh>
        <mesh position={[2.76, 0.88, -0.15]} castShadow>
          <boxGeometry args={[0.06, 0.72, 1.4]} />
          <meshStandardMaterial color="#18181b" roughness={0.3} />
        </mesh>
        {/* 4-seat Dining Table */}
        <mesh position={[1.15, 0.38, 1.05]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.06, 0.9]} />
          <meshStandardMaterial color="#a17c5b" roughness={0.55} />
        </mesh>
        {[[0.65, 0.72], [1.65, 0.72], [0.65, 1.38], [1.65, 1.38]].map(([cx, cz], i) => (
          <mesh key={i} position={[cx, 0.22, cz]} castShadow>
            <boxGeometry args={[0.38, 0.42, 0.38]} />
            <meshStandardMaterial color="#52525b" roughness={0.75} />
          </mesh>
        ))}
        {/* Potted Ficus */}
        <mesh position={[0.45, 0.18, -1.65]} castShadow>
          <cylinderGeometry args={[0.18, 0.14, 0.36, 16]} />
          <meshStandardMaterial color="#d6d3cd" />
        </mesh>
        <mesh position={[0.45, 0.5, -1.65]} castShadow>
          <dodecahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial color="#4d7c5b" roughness={0.85} />
        </mesh>
      </group>
    );
  }

  if (room.id === 'master_bedroom') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Queen Bed (1.8 x 2.05m) */}
        <mesh position={[-0.75, 0.18, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[2.05, 0.28, 1.8]} />
          <meshStandardMaterial color="#9c7a59" roughness={0.65} />
        </mesh>
        <mesh position={[-1.72, 0.52, -0.35]} castShadow>
          <boxGeometry args={[0.12, 0.76, 1.86]} />
          <meshStandardMaterial color="#7c5d41" roughness={0.7} />
        </mesh>
        <mesh position={[-0.7, 0.36, -0.35]} castShadow>
          <boxGeometry args={[1.92, 0.16, 1.66]} />
          <meshStandardMaterial color="#fafaf9" roughness={0.85} />
        </mesh>
        <mesh position={[-0.3, 0.41, -0.35]} castShadow>
          <boxGeometry args={[1.18, 0.12, 1.68]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
        </mesh>
        <mesh position={[-1.4, 0.48, -0.78]} castShadow>
          <boxGeometry args={[0.36, 0.11, 0.58]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-1.4, 0.48, 0.08]} castShadow>
          <boxGeometry args={[0.36, 0.11, 0.58]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        {/* Two nightstands */}
        <mesh position={[-1.55, 0.24, -1.52]} castShadow>
          <boxGeometry args={[0.42, 0.46, 0.42]} />
          <meshStandardMaterial color="#8c6d52" />
        </mesh>
        <mesh position={[-1.55, 0.24, 0.82]} castShadow>
          <boxGeometry args={[0.42, 0.46, 0.42]} />
          <meshStandardMaterial color="#8c6d52" />
        </mesh>
        {/* Sliding Wardrobe on East wall */}
        <mesh position={[1.72, 0.78, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 1.56, 2.0]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.55} />
        </mesh>
      </group>
    );
  }

  if (room.id === 'study_room') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Single bed (1.0 x 1.95m) */}
        <mesh position={[-0.95, 0.18, -0.75]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.28, 1.95]} />
          <meshStandardMaterial color="#a17c5b" roughness={0.65} />
        </mesh>
        <mesh position={[-0.95, 0.36, -0.75]} castShadow>
          <boxGeometry args={[0.98, 0.14, 1.88]} />
          <meshStandardMaterial color="#fafaf9" />
        </mesh>
        <mesh position={[-0.95, 0.46, -1.42]} castShadow>
          <boxGeometry args={[0.62, 0.11, 0.36]} />
          <meshStandardMaterial color="#93c5fd" />
        </mesh>
        {/* Study desk + monitor + chair */}
        <mesh position={[1.18, 0.38, 0.15]} castShadow receiveShadow>
          <boxGeometry args={[0.65, 0.06, 1.4]} />
          <meshStandardMaterial color="#b08d6a" roughness={0.55} />
        </mesh>
        <mesh position={[1.18, 0.19, -0.46]}>
          <boxGeometry args={[0.55, 0.36, 0.06]} />
          <meshStandardMaterial color="#27272a" />
        </mesh>
        <mesh position={[1.18, 0.19, 0.76]}>
          <boxGeometry args={[0.55, 0.36, 0.06]} />
          <meshStandardMaterial color="#27272a" />
        </mesh>
        <mesh position={[1.34, 0.62, 0.15]} castShadow>
          <boxGeometry args={[0.04, 0.34, 0.56]} />
          <meshStandardMaterial color="#18181b" />
        </mesh>
        <mesh position={[0.62, 0.24, 0.15]} castShadow>
          <boxGeometry args={[0.42, 0.44, 0.42]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        {/* Tall bookcase */}
        <mesh position={[-0.95, 0.72, 1.38]} castShadow>
          <boxGeometry args={[0.9, 1.44, 0.34]} />
          <meshStandardMaterial color="#d6d3cd" />
        </mesh>
      </group>
    );
  }

  if (room.id === 'kitchen') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* L-shaped stone countertop + cabinets */}
        <mesh position={[0.1, 0.42, rd / 2 - 0.45]} castShadow receiveShadow>
          <boxGeometry args={[rw - 0.55, 0.82, 0.64]} />
          <meshStandardMaterial color="#52525b" roughness={0.55} />
        </mesh>
        <mesh position={[0.1, 0.85, rd / 2 - 0.45]}>
          <boxGeometry args={[rw - 0.5, 0.05, 0.68]} />
          <meshStandardMaterial color="#f4f4f5" roughness={0.28} />
        </mesh>
        {/* Induction cooktop */}
        <mesh position={[0.62, 0.88, rd / 2 - 0.45]}>
          <boxGeometry args={[0.65, 0.02, 0.48]} />
          <meshStandardMaterial color="#18181b" roughness={0.2} />
        </mesh>
        {/* East counter wing */}
        <mesh position={[rw / 2 - 0.42, 0.42, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[0.64, 0.82, 1.9]} />
          <meshStandardMaterial color="#52525b" roughness={0.55} />
        </mesh>
        <mesh position={[rw / 2 - 0.42, 0.85, -0.25]}>
          <boxGeometry args={[0.68, 0.05, 1.94]} />
          <meshStandardMaterial color="#f4f4f5" roughness={0.28} />
        </mesh>
        {/* Stainless sink */}
        <mesh position={[rw / 2 - 0.42, 0.88, -0.35]}>
          <boxGeometry args={[0.42, 0.02, 0.56]} />
          <meshStandardMaterial color="#a1a1aa" metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Tall Refrigerator */}
        <mesh position={[-rw / 2 + 0.46, 0.82, rd / 2 - 1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 1.64, 0.72]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.35} roughness={0.3} />
        </mesh>
        {/* Breakfast table */}
        <mesh position={[-0.45, 0.36, -0.75]} castShadow>
          <boxGeometry args={[0.92, 0.05, 0.72]} />
          <meshStandardMaterial color="#b08d6a" />
        </mesh>
      </group>
    );
  }

  if (room.id === 'bathroom') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Glass walk-in shower tray + divider */}
        <mesh position={[-0.52, 0.04, -0.92]} receiveShadow>
          <boxGeometry args={[0.98, 0.08, 1.15]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
        <mesh position={[0.0, 0.78, -0.92]}>
          <boxGeometry args={[0.04, 1.48, 1.12]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} roughness={0.12} />
        </mesh>
        {/* Vanity cabinet + ceramic sink */}
        <mesh position={[-0.62, 0.4, 0.48]} castShadow>
          <boxGeometry args={[0.72, 0.76, 0.52]} />
          <meshStandardMaterial color="#e7e5e4" />
        </mesh>
        <mesh position={[-0.62, 0.8, 0.48]}>
          <boxGeometry args={[0.52, 0.06, 0.38]} />
          <meshStandardMaterial color="#ffffff" roughness={0.2} />
        </mesh>
        {/* Washing machine */}
        <mesh position={[0.68, 0.42, 0.05]} castShadow>
          <boxGeometry args={[0.6, 0.84, 0.6]} />
          <meshStandardMaterial color="#f4f4f5" roughness={0.35} />
        </mesh>
        <mesh position={[0.37, 0.44, 0.05]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.02, 18]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      </group>
    );
  }

  if (room.id === 'wc') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Wall-hung toilet */}
        <mesh position={[0.0, 0.24, -0.55]} castShadow>
          <boxGeometry args={[0.38, 0.44, 0.54]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>
        <mesh position={[0.0, 0.58, -0.82]}>
          <boxGeometry args={[0.42, 0.38, 0.14]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
        {/* Compact corner basin */}
        <mesh position={[0.42, 0.38, 0.15]} castShadow>
          <boxGeometry args={[0.34, 0.12, 0.38]} />
          <meshStandardMaterial color="#ffffff" roughness={0.2} />
        </mesh>
      </group>
    );
  }

  if (room.id === 'hallway') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Corridor runner rug */}
        <mesh position={[0.0, 0.01, 0.0]} receiveShadow>
          <boxGeometry args={[5.4, 0.02, 0.86]} />
          <meshStandardMaterial color="#ddd7cc" roughness={0.95} />
        </mesh>
      </group>
    );
  }

  if (room.id === 'entrance') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Bench & coat rack */}
        <mesh position={[0.62, 0.22, -0.85]} castShadow>
          <boxGeometry args={[0.55, 0.42, 1.15]} />
          <meshStandardMaterial color="#a17c5b" roughness={0.65} />
        </mesh>
        {/* Magnetic Wall-Mounted Tablet Kiosk on East wall */}
        <group position={[rw / 2 - 0.14, 1.15, 0.15]}>
          <mesh castShadow>
            <boxGeometry args={[0.06, 0.42, 0.66]} />
            <meshStandardMaterial color="#27272a" roughness={0.35} metalness={0.4} />
          </mesh>
          <mesh position={[-0.035, 0, 0]}>
            <boxGeometry args={[0.01, 0.34, 0.58]} />
            <meshStandardMaterial color="#f5f4f0" emissive="#d6d3cd" emissiveIntensity={0.4} />
          </mesh>
        </group>
      </group>
    );
  }

  if (room.id === 'balcony') {
    return (
      <group position={[rx, 0.06, rz]}>
        {/* Tempered Glass Railings with Dark Posts */}
        {[-rw / 2 + 0.08, -rw * 0.16, rw * 0.16, rw / 2 - 0.08].map((px, i) => (
          <mesh key={`p-${i}`} position={[px, 0.48, rd / 2 - 0.05]}>
            <boxGeometry args={[0.06, 0.96, 0.06]} />
            <meshStandardMaterial color="#27272a" />
          </mesh>
        ))}
        <mesh position={[0, 0.48, rd / 2 - 0.05]}>
          <boxGeometry args={[rw - 0.12, 0.86, 0.03]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.32} roughness={0.12} />
        </mesh>
        <mesh position={[-rw / 2 + 0.05, 0.48, 0]}>
          <boxGeometry args={[0.03, 0.86, rd - 0.08]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.32} roughness={0.12} />
        </mesh>
        <mesh position={[rw / 2 - 0.05, 0.48, 0]}>
          <boxGeometry args={[0.03, 0.86, rd - 0.08]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.32} roughness={0.12} />
        </mesh>
        {/* Top handrail */}
        <mesh position={[0, 0.96, rd / 2 - 0.05]}>
          <boxGeometry args={[rw, 0.04, 0.08]} />
          <meshStandardMaterial color="#3f3f46" />
        </mesh>
        {/* Outdoor café table + 2 chairs */}
        <mesh position={[0.4, 0.34, 0.08]} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.04, 20]} />
          <meshStandardMaterial color="#a17c5b" roughness={0.65} />
        </mesh>
        <mesh position={[0.4, 0.17, 0.08]}>
          <cylinderGeometry args={[0.05, 0.08, 0.32, 12]} />
          <meshStandardMaterial color="#27272a" />
        </mesh>
        <mesh position={[-0.25, 0.21, 0.08]} castShadow>
          <boxGeometry args={[0.42, 0.4, 0.42]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
        <mesh position={[1.05, 0.21, 0.08]} castShadow>
          <boxGeometry args={[0.42, 0.4, 0.42]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
        {/* Planter box */}
        <mesh position={[-1.95, 0.22, 0.2]} castShadow>
          <boxGeometry args={[0.55, 0.44, 0.55]} />
          <meshStandardMaterial color="#d6d3cd" />
        </mesh>
        <mesh position={[-1.95, 0.62, 0.2]} castShadow>
          <dodecahedronGeometry args={[0.34, 0]} />
          <meshStandardMaterial color="#4d7c5b" roughness={0.85} />
        </mesh>
      </group>
    );
  }

  return null;
}

function RoomUnit({ room, devices, curtainSync, selectedRoomId, onSelectRoom, onToggleDevice, theme }) {
  const [rx, , rz] = room.position;
  const [rw, , rd] = room.size;
  const isSelected = selectedRoomId === room.id;
  const isSmokeAlarm = (room.sensors?.smoke || 0) > 300;
  const isHumidityWarn = (room.sensors?.humidity || 0) >= 75;

  const isDark = theme === 'dark';
  const wallColor = isDark ? '#2c2c29' : '#f7f5f0';
  const capColor = isDark ? '#52524e' : '#3f3f46';
  const frameColor = isDark ? '#18181b' : '#44403c';

  const floorPalette = {
    wood: isDark ? '#4a3d31' : '#d9c3a5',
    stone: isDark ? '#343430' : '#dfd9ce',
    ceramic: isDark ? '#2d3336' : '#e6eaec',
    deck: isDark ? '#473628' : '#bfa07d',
  };
  const baseFloor = floorPalette[room.floorType] || floorPalette.wood;
  const floorColor = isSmokeAlarm
    ? '#dc2626'
    : isHumidityWarn
    ? '#3b82f6'
    : isSelected
    ? '#bfdbfe'
    : baseFloor;

  const openings = room.openings || {};

  return (
    <group>
      {/* Room floor slab */}
      <mesh
        position={[rx, 0, rz]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom(room.id);
        }}
      >
        <boxGeometry args={[rw - 0.03, 0.12, rd - 0.03]} />
        <meshStandardMaterial color={floorColor} roughness={0.78} />
      </mesh>

      {/* Real Segmented Walls with Openings (indoor rooms only) */}
      {!room.isOutdoor && (
        <>
          <SegmentedWall
            length={rw}
            openings={openings.north}
            position={[rx, 0, rz - rd / 2 + WALL_THICK / 2]}
            wallColor={wallColor}
            capColor={capColor}
            frameColor={frameColor}
          />
          <SegmentedWall
            length={rw}
            openings={openings.south}
            position={[rx, 0, rz + rd / 2 - WALL_THICK / 2]}
            wallColor={wallColor}
            capColor={capColor}
            frameColor={frameColor}
          />
          <SegmentedWall
            length={rd}
            openings={openings.west}
            position={[rx - rw / 2 + WALL_THICK / 2, 0, rz]}
            rotationY={Math.PI / 2}
            wallColor={wallColor}
            capColor={capColor}
            frameColor={frameColor}
          />
          <SegmentedWall
            length={rd}
            openings={openings.east}
            position={[rx + rw / 2 - WALL_THICK / 2, 0, rz]}
            rotationY={Math.PI / 2}
            wallColor={wallColor}
            capColor={capColor}
            frameColor={frameColor}
          />
        </>
      )}

      <RoomFurniture room={room} />

      {devices.map((dev) => (
        <DeviceFixture key={dev.id} device={dev} room={room} onToggle={onToggleDevice} />
      ))}

      <RoomCurtains
        room={room}
        device={devices.find((d) => d.type === 'curtain') || null}
        curtainSync={curtainSync}
      />

      {/* Minimal Architectural Floating Room Tag */}
      <Html position={[rx, 2.25, rz]} center distanceFactor={17} zIndexRange={[10, 0]}>
        <div
          className={`room-pill-3d ${isSmokeAlarm ? 'alarm' : isSelected ? 'selected' : ''}`}
        >
          <span>{room.shortName || room.name}</span>
          <span className="room-pill-temp">
            {isSmokeAlarm
              ? `${room.sensors.smoke} ppm`
              : room.id === 'bathroom'
              ? `%${room.sensors?.humidity}`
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
  curtainSync,
}) {
  const [presetKey, setPresetKey] = useState('isometric');
  const isDark = theme === 'dark';
  const selectedRoom = selectedRoomId
    ? rooms.find((r) => r.id === selectedRoomId) || null
    : null;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {alerts.length > 0 && (
        <div className="alert-strip">
          <AlertTriangle size={18} />
          <span>{alerts[0].message}</span>
          <button
            type="button"
            className="alert-reset-btn"
            onClick={onClearAlerts}
          >
            Sıfırla
          </button>
        </div>
      )}

      <div className="stage-footer">
        <div className="scene-bar">
          <button type="button" className="scene-pill-btn" onClick={() => onQuickScene('WELCOME_HOME')}>
            <Home size={16} /> Hoş geldin
          </button>
          <button type="button" className="scene-pill-btn" onClick={() => onQuickScene('ALL_LIGHTS_OFF')}>
            <LightbulbOff size={16} /> Işıkları kapat
          </button>
          <button type="button" className="scene-pill-btn" onClick={() => onQuickScene('AWAY_MODE')}>
            <DoorOpen size={16} /> Evden çıkış
          </button>
        </div>

        <div className="camera-bar">
          {Object.entries(CAMERA_PRESETS).map(([key, item]) => (
            <button
              type="button"
              key={key}
              className={`scene-pill-btn ${!selectedRoom && presetKey === key ? 'active' : ''}`}
              onClick={() => {
                onSelectRoom(null);
                setPresetKey(key);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <Canvas
        shadows
        camera={{ position: [13.8, 13.2, 16.2], fov: 40 }}
        onPointerMissed={() => {
          if (selectedRoomId) onSelectRoom(null);
        }}
      >
        <color attach="background" args={[isDark ? '#101215' : '#eceff3']} />
        <hemisphereLight
          skyColor={isDark ? '#64748b' : '#ffffff'}
          groundColor={isDark ? '#1e242c' : '#d5dbe3'}
          intensity={isDark ? 0.78 : 0.84}
        />
        <directionalLight
          position={[11, 17, 12]}
          intensity={isDark ? 0.9 : 1.15}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
        />
        <directionalLight
          position={[-12, 10, -11]}
          intensity={isDark ? 0.42 : 0.25}
          color={isDark ? '#b8c9e0' : '#ffffff'}
        />

        {/* Ground Plinth Slab (clean click unfocuses without affecting drag/orbit) */}
        <mesh
          position={[-0.2, -0.1, 1.1]}
          receiveShadow
          onClick={(e) => {
            if (e.delta <= 5 && selectedRoomId) {
              e.stopPropagation();
              onSelectRoom(null);
            }
          }}
        >
          <boxGeometry args={[12.8, 0.14, 13.4]} />
          <meshStandardMaterial color={isDark ? '#191d22' : '#dfe4ec'} roughness={0.92} />
        </mesh>

        {/* West Courtyard Garden Bed nestled in the asymmetric recess */}
        <group position={[-4.5, 0.0, 0.0]}>
          <mesh receiveShadow>
            <boxGeometry args={[2.5, 0.08, 1.5]} />
            <meshStandardMaterial color={isDark ? '#273026' : '#9fb598'} roughness={0.95} />
          </mesh>
          <mesh position={[-0.7, 0.25, 0]} castShadow>
            <dodecahedronGeometry args={[0.28, 0]} />
            <meshStandardMaterial color="#4d7c5b" roughness={0.85} />
          </mesh>
          <mesh position={[0.4, 0.2, 0.15]} castShadow>
            <dodecahedronGeometry args={[0.22, 0]} />
            <meshStandardMaterial color="#5f8f69" roughness={0.85} />
          </mesh>
        </group>

        {/* Exterior Front Entry Step */}
        <mesh position={[4.3, -0.01, 3.15]} receiveShadow>
          <boxGeometry args={[1.4, 0.09, 0.7]} />
          <meshStandardMaterial color={isDark ? '#3f3f46' : '#cbd5e1'} roughness={0.85} />
        </mesh>

        <ContactShadows
          position={[-0.2, -0.17, 1.1]}
          opacity={isDark ? 0.5 : 0.26}
          scale={24}
          blur={2.4}
          far={6}
        />

        {rooms.map((room) => (
          <RoomUnit
            key={room.id}
            room={room}
            devices={devices.filter((d) => d.roomId === room.id)}
            curtainSync={curtainSync}
            selectedRoomId={selectedRoomId}
            onSelectRoom={onSelectRoom}
            onToggleDevice={onToggleDevice}
            theme={theme}
          />
        ))}

        <CameraRig presetKey={presetKey} selectedRoomId={selectedRoomId} rooms={rooms} />
      </Canvas>
    </div>
  );
}
