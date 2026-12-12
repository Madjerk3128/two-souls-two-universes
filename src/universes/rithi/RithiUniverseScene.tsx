import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles, Stars, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { ArtifactNote, PhotoItem } from '../../types/experience';
import { createSkyDomeMaterial, createWaterfallShaderMaterial } from '../../three/shaders';
import { CameraFocusOverride, ScrollCameraRig } from '../../three/ScrollCameraRig';
import { SharedPhotoFrame } from '../../three/SharedPhotoFrame';
import {
  Balloons3D,
  BloomingFlower3D,
  Butterflies3D,
  CakeCandleFlames,
  Fireworks3D,
  MemoryCube3D,
} from '../../three/SharedEffects';

export const RITHI_CAM_WAYPOINTS: [number, number, number][] = [
  [0, 3.6, 12.5],     // Level 01 Arrival
  [7.5, 4.4, -7.5],   // Level 02 Memories
  [-4.2, 6.2, -25.5], // Level 03 Little Things
  [4.0, 8.6, -45.5],  // Level 04 Memory Palace
  [0, 10.1, -70.5],   // Level 05 Secret Treasure
  [0, 12.2, -93.5],   // Level 06 Grand Celebration
];

export const RITHI_LOOK_WAYPOINTS: [number, number, number][] = [
  [0, 0.8, 0],
  [9.5, 2.5, -18],
  [-4, 4.4, -36],
  [4, 6.8, -58],
  [0, 8.6, -80],
  [0, 10.8, -104],
];

interface RithiUniverseSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  photos: PhotoItem[];
  artifacts: ArtifactNote[];
  qualityTier: 'high' | 'balanced';
  reducedMotion: boolean;
  focusOverride: CameraFocusOverride | null;
  onSelectPhoto: (photo: PhotoItem) => void;
  onSelectArtifact: (artifact: ArtifactNote) => void;
  onOpenTreasure: () => void;
  onOpenPalaceSecret: () => void;
  treasureOpened: boolean;
  palaceDoorOpen: boolean;
  candlesLit: boolean;
  onToggleCandles: () => void;
}

const RithiGLBModels: React.FC<{
  treasureOpened: boolean;
  onOpenTreasure: () => void;
}> = ({ treasureOpened, onOpenTreasure }) => {
  const palaceGltf = useGLTF('./models/rithi-palace-arch.glb');
  const chestGltf = useGLTF('./models/rithi-chest.glb');
  const cakeGltf = useGLTF('./models/rithi-cake.glb');

  const chestGroup = useRef<THREE.Group>(null);
  const openProgress = useRef(0);

  const palaceClone = useMemo(() => palaceGltf.scene.clone(true), [palaceGltf.scene]);
  const palaceClone2 = useMemo(() => palaceGltf.scene.clone(true), [palaceGltf.scene]);
  const chestClone = useMemo(() => chestGltf.scene.clone(true), [chestGltf.scene]);
  const cakeClone = useMemo(() => cakeGltf.scene.clone(true), [cakeGltf.scene]);

  useFrame((_, delta) => {
    const target = treasureOpened ? 1 : 0;
    openProgress.current = THREE.MathUtils.lerp(openProgress.current, target, Math.min(1, delta * 3.5));

    const lid = chestClone.getObjectByName('chest_lid');
    const lock = chestClone.getObjectByName('chest_lock');
    if (lid) {
      lid.rotation.x = -openProgress.current * 1.45;
    }
    if (lock) {
      lock.position.y = -openProgress.current * 0.25;
      lock.rotation.z = openProgress.current * 0.9;
    }
  });

  return (
    <>
      {/* Level 04 Palace Grand Archways */}
      <primitive object={palaceClone} position={[4, 5.2, -52.5]} scale={1.75} />
      <primitive object={palaceClone2} position={[4, 5.2, -63.5]} scale={1.55} />

      {/* Level 05 Treasure Chest */}
      <group
        ref={chestGroup}
        position={[0, 8.2, -80]}
        scale={1.35}
        onClick={(e) => {
          e.stopPropagation();
          onOpenTreasure();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <primitive object={chestClone} />
        {treasureOpened && (
          <>
            <pointLight position={[0, 1.5, 0]} color="#fde68a" intensity={12} distance={10} />
            <mesh position={[0, 2.2, 0]}>
              <cylinderGeometry args={[1.15, 0.45, 3.4, 24, 1, true]} />
              <meshBasicMaterial
                color="#fde68a"
                transparent
                opacity={0.28}
                side={THREE.DoubleSide}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
            <Sparkles count={45} position={[0, 1.7, 0]} scale={[2.5, 3, 2.5]} size={3.2} color="#fde68a" speed={0.8} />
          </>
        )}
      </group>

      {/* Level 06 3D Birthday Cake */}
      <primitive object={cakeClone} position={[0, 9.5, -104]} scale={1.45} />
    </>
  );
};

export const RithiUniverseScene: React.FC<RithiUniverseSceneProps> = ({
  scrollProgressRef,
  photos,
  artifacts,
  qualityTier,
  reducedMotion,
  focusOverride,
  onSelectPhoto,
  onSelectArtifact,
  onOpenTreasure,
  onOpenPalaceSecret,
  treasureOpened,
  palaceDoorOpen,
  candlesLit,
  onToggleCandles,
}) => {
  const skyMat = useMemo(() => createSkyDomeMaterial('#120624', '#4c134e', '#f59e0b'), []);
  const waterfallMat = useMemo(() => createWaterfallShaderMaterial('#f9a8d4', '#fff7ed'), []);
  const cloudsRef = useRef<THREE.Group>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const palaceDoorRef = useRef<THREE.Mesh>(null);
  const floatingBooksRef = useRef<THREE.Group>(null);
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    return () => {
      skyMat.dispose();
      waterfallMat.dispose();
    };
  }, [skyMat, waterfallMat]);

  // Populate instanced meadow grass tufts on Level 01 island
  const grassCount = qualityTier === 'high' ? 140 : 75;
  useEffect(() => {
    if (!grassRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < grassCount; i++) {
      const ang = (i / grassCount) * Math.PI * 2 + (i % 7) * 0.35;
      const rad = 1.2 + ((i * 23) % 52) / 10;
      dummy.position.set(Math.cos(ang) * rad, 0.22, Math.sin(ang) * rad);
      dummy.rotation.set(0, ang, ((i % 5) - 2) * 0.08);
      const s = 0.65 + (i % 4) * 0.22;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      grassRef.current.setMatrixAt(i, dummy.matrix);
    }
    grassRef.current.instanceMatrix.needsUpdate = true;
  }, [grassCount]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    skyMat.uniforms.uTime.value = t;
    skyMat.uniforms.uProgress.value = scrollProgressRef.current;
    waterfallMat.uniforms.uTime.value = t;

    if (scrollProgressRef.current > 0.78 && !celebrating) {
      setCelebrating(true);
    }

    if (cloudsRef.current && !reducedMotion) {
      cloudsRef.current.children.forEach((c, i) => {
        const depthSpeed = i % 2 === 0 ? 0.14 : 0.08;
        c.position.x = Math.sin(t * depthSpeed + i * 1.4) * 2.4 + (i % 3 === 0 ? -9 : 9);
      });
    }

    if (palaceDoorRef.current) {
      const targetX = palaceDoorOpen ? 7.2 : 4.0;
      palaceDoorRef.current.position.x = THREE.MathUtils.lerp(
        palaceDoorRef.current.position.x,
        targetX,
        Math.min(1, delta * 3.2),
      );
    }

    if (floatingBooksRef.current) {
      floatingBooksRef.current.children.forEach((book, i) => {
        book.position.y = 8.4 + Math.sin(t * 1.1 + i * 1.3) * 0.35;
        book.rotation.y = t * 0.35 + i;
      });
    }
  });

  const artifactPositions: [number, number, number][] = [
    [-7.5, 4.7, -34],
    [-5.8, 5.1, -36.5],
    [-4.0, 5.4, -37.8],
    [-2.2, 5.1, -36.5],
    [-0.5, 4.7, -34],
  ];

  return (
    <>
      <ScrollCameraRig
        scrollProgressRef={scrollProgressRef}
        camWaypoints={RITHI_CAM_WAYPOINTS}
        lookWaypoints={RITHI_LOOK_WAYPOINTS}
        focusOverride={focusOverride}
        reducedMotion={reducedMotion}
      />

      <fog attach="fog" args={['#1d0b29', 26, 92]} />
      <ambientLight intensity={0.62} color="#fce7f3" />
      <directionalLight position={[14, 24, 16]} intensity={1.45} color="#fde68a" castShadow={qualityTier === 'high'} />
      <hemisphereLight args={['#f472b6', '#2e1065', 0.65]} />

      {/* Dynamic Nebula Sky Dome */}
      <mesh material={skyMat} scale={180}>
        <sphereGeometry args={[1, 28, 28]} />
      </mesh>
      <Stars radius={95} depth={60} count={qualityTier === 'high' ? 3200 : 1600} factor={3.2} fade speed={0.4} />

      {/* Parallax Clouds across depth layers */}
      <group ref={cloudsRef}>
        {[
          [-9, -1, -8, 1.5],
          [10, 4, -22, 1.9],
          [-11, 7, -42, 2.2],
          [12, 9, -68, 2.4],
          [-10, 12, -92, 2.1],
        ].map(([x, y, z, s], idx) => (
          <group key={idx} position={[x, y, z]} scale={s}>
            <mesh position={[0, 0, 0]}>
              <sphereGeometry args={[1.4, 14, 14]} />
              <meshStandardMaterial color="#fbcfe8" roughness={0.95} transparent opacity={0.42} />
            </mesh>
            <mesh position={[1.1, -0.25, 0.2]}>
              <sphereGeometry args={[1.05, 12, 12]} />
              <meshStandardMaterial color="#e9d5ff" roughness={0.95} transparent opacity={0.38} />
            </mesh>
            <mesh position={[-1.05, -0.3, -0.1]}>
              <sphereGeometry args={[0.95, 12, 12]} />
              <meshStandardMaterial color="#fde68a" roughness={0.95} transparent opacity={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================= */}
      {/* LEVEL 01 — THE MAGICAL ARRIVAL (FLOATING ISLAND)  */}
      {/* ================================================= */}
      <group position={[0, 0, 0]}>
        {/* Island Meadow Top */}
        <mesh receiveShadow position={[0, -0.25, 0]}>
          <cylinderGeometry args={[6.8, 5.9, 0.75, 28]} />
          <meshStandardMaterial color="#3b1d4a" roughness={0.82} />
        </mesh>
        {/* Rocky Tapered Floating Underbelly */}
        <mesh position={[0, -2.55, 0]}>
          <coneGeometry args={[5.85, 4.2, 12]} />
          <meshStandardMaterial color="#2a1638" roughness={0.9} flatShading />
        </mesh>
        {/* Golden Glow Pool on Island */}
        <mesh position={[0.4, 0.14, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.1, 32]} />
          <meshStandardMaterial color="#f9a8d4" emissive="#db2777" emissiveIntensity={0.35} roughness={0.12} metalness={0.35} />
        </mesh>

        {/* Detailed Rocks */}
        {[
          [-3.8, 0.35, -1.6, 0.8],
          [3.6, 0.4, -2.2, 0.95],
          [-2.9, 0.25, 2.9, 0.65],
          [4.2, 0.3, 1.4, 0.7],
        ].map(([rx, ry, rz, rs], i) => (
          <mesh key={i} position={[rx, ry, rz]} scale={rs} rotation={[i * 0.4, i * 0.9, 0]}>
            <dodecahedronGeometry args={[0.75, 0]} />
            <meshStandardMaterial color="#4c2863" roughness={0.85} flatShading />
          </mesh>
        ))}

        {/* Instanced Grass Tufts */}
        <instancedMesh ref={grassRef} args={[undefined, undefined, grassCount]}>
          <coneGeometry args={[0.032, 0.32, 5]} />
          <meshStandardMaterial color="#7e3af2" emissive="#6d28d9" emissiveIntensity={0.14} roughness={0.7} />
        </instancedMesh>

        {/* Cascading GLSL Waterfall off the Front Cliff */}
        <mesh material={waterfallMat} position={[0.4, -2.2, 5.45]} rotation={[0.14, 0, 0]}>
          <planeGeometry args={[2.1, 4.8, 12, 24]} />
        </mesh>

        {/* Blooming Flowers that Unfurl on Scroll */}
        <BloomingFlower3D position={[-2.2, 0.35, 1.2]} petalColor="#f472b6" coreColor="#fde68a" scale={1.15} scrollRef={scrollProgressRef} bloomStart={0} bloomEnd={0.15} />
        <BloomingFlower3D position={[2.4, 0.35, 0.8]} petalColor="#e879f9" coreColor="#fef08a" scale={1.05} scrollRef={scrollProgressRef} bloomStart={0.02} bloomEnd={0.18} />
        <BloomingFlower3D position={[0.2, 0.35, -2.5]} petalColor="#fb7185" coreColor="#fde68a" scale={1.25} scrollRef={scrollProgressRef} bloomStart={0.04} bloomEnd={0.2} />

        <Butterflies3D count={qualityTier === 'high' ? 8 : 5} center={[0, 1.8, 0]} radius={4.2} colors={['#f472b6', '#fde68a', '#c084fc']} />
        <Sparkles count={qualityTier === 'high' ? 55 : 30} position={[0, 2.0, 0]} scale={[9, 4, 9]} size={2.5} color="#fde68a" speed={0.4} />
      </group>

      {/* ================================================= */}
      {/* LEVEL 02 — YOUR MEMORIES (FLOATING FRAMES & CUBES)*/}
      {/* ================================================= */}
      <group position={[9.5, 2.5, -18]}>
        <mesh position={[0, -1.8, 0]}>
          <cylinderGeometry args={[6.2, 1.6, 2.2, 16]} />
          <meshStandardMaterial color="#27143a" roughness={0.85} flatShading />
        </mesh>

        <MemoryCube3D
          photos={photos}
          position={[0, 0.9, 0]}
          size={1.75}
          borderColor="#f5c26b"
          onSelect={onSelectPhoto}
        />

        {photos.slice(0, 6).map((photo, idx) => {
          const ang = (idx / Math.min(6, photos.length)) * Math.PI * 1.4 - Math.PI * 0.7;
          const r = 4.2;
          return (
            <SharedPhotoFrame
              key={photo.id}
              photo={photo}
              position={[Math.sin(ang) * r, (idx % 2 === 0 ? 0.6 : 1.7), -Math.cos(ang) * r + 2.5]}
              rotation={[0, -ang * 0.55, 0]}
              scale={0.95}
              frameColor="#f5c26b"
              accentColor="#f472b6"
              floatPhase={idx * 1.1}
              onSelect={onSelectPhoto}
            />
          );
        })}
      </group>

      {/* ================================================= */}
      {/* LEVEL 03 — LITTLE THINGS ABOUT YOU (5 OBJECTS)    */}
      {/* ================================================= */}
      <group>
        <mesh position={[-4, 3.2, -36]}>
          <cylinderGeometry args={[6.4, 2.2, 2.0, 20]} />
          <meshStandardMaterial color="#2a123b" roughness={0.78} />
        </mesh>

        {artifacts.map((art, idx) => {
          const pos = artifactPositions[idx] || [-4, 4.8, -36];
          return (
            <Float key={art.id} speed={1.5 + idx * 0.15} floatIntensity={0.35} rotationIntensity={0.25}>
              <group
                position={pos}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectArtifact(art);
                }}
                onPointerOver={() => {
                  document.body.style.cursor = 'pointer';
                }}
                onPointerOut={() => {
                  document.body.style.cursor = 'auto';
                }}
              >
                {/* Gilded pedestal disc */}
                <mesh position={[0, -0.75, 0]}>
                  <cylinderGeometry args={[0.52, 0.65, 0.24, 18]} />
                  <meshStandardMaterial color="#f5c26b" metalness={0.85} roughness={0.22} />
                </mesh>

                {idx === 0 && (
                  <mesh>
                    <icosahedronGeometry args={[0.45, 1]} />
                    <meshStandardMaterial color="#f472b6" emissive="#ec4899" emissiveIntensity={0.55} metalness={0.35} roughness={0.15} />
                  </mesh>
                )}
                {idx === 1 && (
                  <group>
                    <mesh>
                      <torusGeometry args={[0.42, 0.08, 14, 32]} />
                      <meshStandardMaterial color="#f5c26b" metalness={0.9} roughness={0.18} />
                    </mesh>
                    <mesh>
                      <octahedronGeometry args={[0.25, 0]} />
                      <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={0.65} />
                    </mesh>
                  </group>
                )}
                {idx === 2 && (
                  <group>
                    <mesh>
                      <cylinderGeometry args={[0.3, 0.34, 0.68, 8]} />
                      <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={0.6} transparent opacity={0.88} />
                    </mesh>
                    <mesh position={[0, 0.45, 0]}>
                      <coneGeometry args={[0.36, 0.25, 8]} />
                      <meshStandardMaterial color="#d97706" metalness={0.82} roughness={0.25} />
                    </mesh>
                  </group>
                )}
                {idx === 3 && (
                  <group>
                    <mesh position={[0, 0.2, 0]}>
                      <coneGeometry args={[0.32, 0.42, 16]} />
                      <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={0.5} roughness={0.2} />
                    </mesh>
                    <mesh position={[0, -0.2, 0]} rotation={[Math.PI, 0, 0]}>
                      <coneGeometry args={[0.32, 0.42, 16]} />
                      <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={0.5} roughness={0.2} />
                    </mesh>
                  </group>
                )}
                {idx === 4 && (
                  <group>
                    <mesh>
                      <torusKnotGeometry args={[0.26, 0.08, 48, 8]} />
                      <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={0.45} metalness={0.65} roughness={0.2} />
                    </mesh>
                  </group>
                )}
                <pointLight color="#f9a8d4" intensity={2.2} distance={4.5} />
              </group>
            </Float>
          );
        })}
      </group>

      {/* ================================================= */}
      {/* LEVEL 04 — THE MEMORY PALACE                      */}
      {/* ================================================= */}
      <group>
        {/* Palace Marble Floor */}
        <mesh receiveShadow position={[4, 5.1, -58]}>
          <boxGeometry args={[14, 0.45, 16]} />
          <meshStandardMaterial color="#3b1d4e" roughness={0.28} metalness={0.25} />
        </mesh>
        {/* Glowing Palace Dome Crown */}
        <mesh position={[4, 13.2, -58]}>
          <sphereGeometry args={[4.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color="#f5c26b" metalness={0.75} roughness={0.28} wireframe />
        </mesh>

        {/* Gallery Wall Photos inside the Palace */}
        {photos.slice(0, 4).map((photo, idx) => (
          <SharedPhotoFrame
            key={`palace-${photo.id}`}
            photo={photo}
            position={[idx % 2 === 0 ? -1.4 : 9.4, 7.6, -55 - Math.floor(idx / 2) * 5.2]}
            rotation={[0, idx % 2 === 0 ? Math.PI * 0.35 : -Math.PI * 0.35, 0]}
            scale={1.05}
            frameColor="#f5c26b"
            accentColor="#c084fc"
            onSelect={onSelectPhoto}
          />
        ))}

        {/* Floating Books orbiting the Palace */}
        <group ref={floatingBooksRef}>
          {[-0.2, 2.5, 5.5, 8.2].map((bx, i) => (
            <mesh key={i} position={[bx, 8.5, -56 - i * 1.4]}>
              <boxGeometry args={[0.7, 0.14, 0.95]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#f472b6' : '#c084fc'} emissive="#9d174d" emissiveIntensity={0.3} />
            </mesh>
          ))}
        </group>

        {/* Interactive Secret Door at Palace Rear */}
        <group position={[0, 0, 0]}>
          <mesh
            ref={palaceDoorRef}
            position={[4, 7.4, -65.2]}
            onClick={(e) => {
              e.stopPropagation();
              onOpenPalaceSecret();
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <boxGeometry args={[3.1, 4.4, 0.32]} />
            <meshStandardMaterial
              color="#f5c26b"
              metalness={0.85}
              roughness={0.2}
              emissive="#d97706"
              emissiveIntensity={0.35}
            />
          </mesh>
          {/* Hidden Courtyard Glow behind the Door */}
          <pointLight position={[4, 7.6, -66.5]} color="#fde68a" intensity={palaceDoorOpen ? 10 : 2} distance={8} />
        </group>
      </group>

      {/* ================================================= */}
      {/* LEVEL 05 — THE SECRET TREASURE (CHEST PLATFORM)   */}
      {/* ================================================= */}
      <group>
        <mesh receiveShadow position={[0, 7.9, -80]}>
          <cylinderGeometry args={[4.4, 2.2, 0.75, 24]} />
          <meshStandardMaterial color="#2b123f" roughness={0.45} metalness={0.25} />
        </mesh>
      </group>

      {/* ================================================= */}
      {/* LEVEL 06 — GRAND CELEBRATION                      */}
      {/* ================================================= */}
      <group>
        <mesh receiveShadow position={[0, 9.2, -104]}>
          <cylinderGeometry args={[7.5, 4.0, 0.7, 32]} />
          <meshStandardMaterial color="#34144b" roughness={0.35} metalness={0.28} />
        </mesh>

        <CakeCandleFlames
          position={[0, 9.5, -104]}
          scale={1.45}
          lit={candlesLit}
          flameColor="#fde047"
          onToggle={onToggleCandles}
        />

        <Balloons3D
          center={[0, 9.5, -104]}
          colors={['#f472b6', '#a855f7', '#f5c26b', '#fb7185']}
          count={qualityTier === 'high' ? 14 : 8}
        />

        <Fireworks3D
          center={[0, 9.8, -104]}
          palette={['#f472b6', '#fde68a', '#c084fc', '#fb7185']}
          active={celebrating}
          count={qualityTier === 'high' ? 180 : 100}
        />

        {/* Uploaded Photos Ringing the Birthday Stage */}
        {photos.slice(0, 4).map((photo, idx) => {
          const ang = (idx / Math.min(4, photos.length)) * Math.PI * 1.1 - Math.PI * 0.55;
          return (
            <SharedPhotoFrame
              key={`celeb-${photo.id}`}
              photo={photo}
              position={[Math.sin(ang) * 5.2, 11.4, -104 - Math.cos(ang) * 3.8]}
              rotation={[0, -ang * 0.7, 0]}
              scale={0.88}
              frameColor="#f5c26b"
              accentColor="#f472b6"
              onSelect={onSelectPhoto}
            />
          );
        })}
      </group>

      {/* GLB Models Loaded via Drei useGLTF */}
      <RithiGLBModels treasureOpened={treasureOpened} onOpenTreasure={onOpenTreasure} />
    </>
  );
};
