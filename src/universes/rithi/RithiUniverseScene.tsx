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
  Fireworks3D,
  MemoryCube3D,
  VolumetricBeam3D,
} from '../../three/SharedEffects';
import { SculptedCake3D } from '../../three/SculptedCake3D';
import { getMarbleTextures } from '../../three/proceduralPBR';

export const RITHI_CAM_WAYPOINTS: [number, number, number][] = [
  [0, 3.3, 12.0],     // Level 01 Arrival
  [7.8, 4.4, -7.2],   // Level 02 Memories
  [-4.2, 6.1, -25.2], // Level 03 Little Things
  [4.0, 8.5, -45.2],  // Level 04 Memory Palace
  [0, 10.2, -70.5],   // Level 05 Secret Treasure
  [0, 12.6, -93.0],   // Level 06 Grand Celebration
];

export const RITHI_LOOK_WAYPOINTS: [number, number, number][] = [
  [-0.5, 1.1, 0],
  [9.5, 2.7, -18],
  [-4, 4.5, -36],
  [4, 7.0, -58],
  [0, 8.8, -80],
  [0, 11.4, -104],
];

interface RithiUniverseSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  heroPhoto: PhotoItem;
  photos: PhotoItem[];
  palacePhoto: PhotoItem | null;
  treasurePhoto: PhotoItem | null;
  artifacts: ArtifactNote[];
  cakePlaque: string;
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

  const chestGroup = useRef<THREE.Group>(null);
  const openProgress = useRef(0);

  const palaceClone = useMemo(() => palaceGltf.scene.clone(true), [palaceGltf.scene]);
  const palaceClone2 = useMemo(() => palaceGltf.scene.clone(true), [palaceGltf.scene]);
  const chestClone = useMemo(() => chestGltf.scene.clone(true), [chestGltf.scene]);

  useFrame((_, delta) => {
    const target = treasureOpened ? 1 : 0;
    openProgress.current = THREE.MathUtils.lerp(openProgress.current, target, Math.min(1, delta * 3.5));

    const lid = chestClone.getObjectByName('chest_lid');
    const lock = chestClone.getObjectByName('chest_lock');
    if (lid) lid.rotation.x = -openProgress.current * 1.45;
    if (lock) {
      lock.position.y = -openProgress.current * 0.25;
      lock.rotation.z = openProgress.current * 0.9;
    }
  });

  return (
    <>
      <primitive object={palaceClone} position={[4, 5.2, -52.5]} scale={1.75} />
      <primitive object={palaceClone2} position={[4, 5.2, -63.5]} scale={1.55} />

      <group
        ref={chestGroup}
        position={[0, 8.2, -80]}
        scale={1.38}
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
            <pointLight position={[0, 1.5, 0]} color="#fde68a" intensity={10} distance={11} />
            <VolumetricBeam3D
              position={[0, 3.8, 0]}
              radiusTop={1.3}
              radiusBottom={0.45}
              height={6.5}
              color="#fde68a"
              opacity={0.34}
            />
            <Sparkles count={45} position={[0, 1.7, 0]} scale={[2.5, 3, 2.5]} size={3.2} color="#fde68a" speed={0.8} />
          </>
        )}
      </group>
    </>
  );
};

export const RithiUniverseScene: React.FC<RithiUniverseSceneProps> = ({
  scrollProgressRef,
  heroPhoto,
  photos,
  palacePhoto,
  treasurePhoto,
  artifacts,
  cakePlaque,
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
  const skyMat = useMemo(() => createSkyDomeMaterial('#1a082f', '#581c59', '#d97706'), []);
  const waterfallMat = useMemo(() => createWaterfallShaderMaterial('#f9a8d4', '#fff7ed'), []);
  const roseMarble = useMemo(() => getMarbleTextures('rose'), []);

  const grassRef = useRef<THREE.InstancedMesh>(null);
  const palaceDoorLeftRef = useRef<THREE.Group>(null);
  const palaceDoorRightRef = useRef<THREE.Group>(null);
  const floatingBooksRef = useRef<THREE.Group>(null);
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    return () => {
      skyMat.dispose();
      waterfallMat.dispose();
    };
  }, [skyMat, waterfallMat]);

  const grassCount = qualityTier === 'high' ? 180 : 90;
  useEffect(() => {
    if (!grassRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < grassCount; i++) {
      const ang = (i / grassCount) * Math.PI * 2 + (i % 7) * 0.35;
      const rad = 1.6 + ((i * 23) % 48) / 10;
      dummy.position.set(Math.cos(ang) * rad, 0.2, Math.sin(ang) * rad);
      dummy.rotation.set(0, ang, ((i % 5) - 2) * 0.08);
      const s = 0.65 + (i % 4) * 0.2;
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

    const dt = Math.min(delta, 0.05);
    const doorRot = palaceDoorOpen ? 1.15 : 0;
    if (palaceDoorLeftRef.current) {
      palaceDoorLeftRef.current.rotation.y = THREE.MathUtils.lerp(
        palaceDoorLeftRef.current.rotation.y,
        -doorRot,
        dt * 3.5,
      );
    }
    if (palaceDoorRightRef.current) {
      palaceDoorRightRef.current.rotation.y = THREE.MathUtils.lerp(
        palaceDoorRightRef.current.rotation.y,
        doorRot,
        dt * 3.5,
      );
    }

    if (floatingBooksRef.current) {
      floatingBooksRef.current.children.forEach((book, i) => {
        book.position.y = 8.4 + Math.sin(t * 1.1 + i * 1.3) * 0.32;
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

      <fog attach="fog" args={['#260c38', 32, 108]} />
      <ambientLight intensity={0.78} color="#fce7f3" />
      <directionalLight position={[14, 24, 16]} intensity={1.5} color="#fde68a" castShadow={qualityTier === 'high'} />
      <hemisphereLight args={['#f9a8d4', '#3b0764', 0.8]} />

      <mesh material={skyMat} scale={190}>
        <sphereGeometry args={[1, 28, 28]} />
      </mesh>
      <Stars radius={95} depth={60} count={qualityTier === 'high' ? 3200 : 1600} factor={3.2} fade speed={0.4} />

      {/* Luminous Soft Cloud Mist Rings (replaces blocky spheres) */}
      {[
        [0, 1.5, -14],
        [-8, 5.5, -34],
        [8, 7.2, -58],
        [0, 10.5, -96],
      ].map(([x, y, z], i) => (
        <VolumetricBeam3D
          key={`mist-${i}`}
          position={[x, y, z]}
          rotation={[0.25, 0, i % 2 === 0 ? 0.28 : -0.25]}
          radiusTop={3.5}
          radiusBottom={7.5}
          height={16}
          color={i % 2 === 0 ? '#f9a8d4' : '#fde68a'}
          opacity={0.09}
        />
      ))}

      {/* ================================================= */}
      {/* LEVEL 01 — THE MAGICAL ARRIVAL + HERO PHOTO       */}
      {/* ================================================= */}
      <group position={[0, 0, 0]}>
        <mesh receiveShadow position={[0, -0.25, 0]}>
          <cylinderGeometry args={[7.2, 6.2, 0.78, 32]} />
          <meshStandardMaterial
            map={roseMarble.map}
            normalMap={roseMarble.normalMap}
            roughnessMap={roseMarble.roughnessMap}
            roughness={0.78}
          />
        </mesh>
        <mesh position={[0, -2.6, 0]}>
          <coneGeometry args={[6.1, 4.3, 14]} />
          <meshStandardMaterial color="#3b164e" roughness={0.86} flatShading />
        </mesh>
        {/* Glowing Fountain Pool */}
        <mesh position={[0.9, 0.16, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.1, 32]} />
          <meshStandardMaterial color="#f9a8d4" emissive="#db2777" emissiveIntensity={0.45} roughness={0.1} metalness={0.4} />
        </mesh>

        {/* Step 1 First Hero Photo Pedestal on Level 01 Island */}
        <group position={[-2.6, 0.18, 2.2]}>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.95, 1.15, 0.44, 24]} />
            <meshStandardMaterial color="#f5c26b" metalness={0.82} roughness={0.22} />
          </mesh>
          <SharedPhotoFrame
            photo={heroPhoto}
            position={[0, 1.65, 0]}
            rotation={[0, 0.25, 0]}
            scale={1.05}
            frameColor="#f5c26b"
            accentColor="#f472b6"
            onSelect={onSelectPhoto}
          />
          <pointLight position={[0, 1.8, 1.2]} color="#fde68a" intensity={2.4} distance={6} />
        </group>

        {/* Detailed Crystal-Accented Rocks */}
        {[
          [-4.2, 0.35, -1.6, 0.85],
          [3.9, 0.4, -2.2, 1.0],
          [4.4, 0.3, 1.4, 0.72],
        ].map(([rx, ry, rz, rs], i) => (
          <mesh key={i} position={[rx, ry, rz]} scale={rs} rotation={[i * 0.4, i * 0.9, 0]}>
            <dodecahedronGeometry args={[0.75, 0]} />
            <meshStandardMaterial color="#582873" roughness={0.78} flatShading />
          </mesh>
        ))}

        {/* Slender Swaying Grass */}
        <instancedMesh ref={grassRef} args={[undefined, undefined, grassCount]}>
          <coneGeometry args={[0.028, 0.34, 5]} />
          <meshStandardMaterial color="#7e3af2" emissive="#6d28d9" emissiveIntensity={0.18} roughness={0.68} />
        </instancedMesh>

        {/* Cascading GLSL Waterfall */}
        <mesh material={waterfallMat} position={[0.9, -2.2, 5.7]} rotation={[0.14, 0, 0]}>
          <planeGeometry args={[2.2, 4.9, 12, 24]} />
        </mesh>

        <BloomingFlower3D position={[-0.6, 0.35, -1.6]} petalColor="#f472b6" coreColor="#fde68a" scale={1.15} scrollRef={scrollProgressRef} bloomStart={0} bloomEnd={0.15} />
        <BloomingFlower3D position={[2.6, 0.35, 0.6]} petalColor="#e879f9" coreColor="#fef08a" scale={1.08} scrollRef={scrollProgressRef} bloomStart={0.02} bloomEnd={0.18} />
        <BloomingFlower3D position={[0.5, 0.35, -2.7]} petalColor="#fb7185" coreColor="#fde68a" scale={1.25} scrollRef={scrollProgressRef} bloomStart={0.04} bloomEnd={0.2} />

        <Butterflies3D count={qualityTier === 'high' ? 9 : 5} center={[0, 1.9, 0]} radius={4.5} colors={['#f472b6', '#fde68a', '#c084fc']} />
        <Sparkles count={qualityTier === 'high' ? 60 : 32} position={[0, 2.2, 0]} scale={[10, 4.5, 10]} size={2.6} color="#fde68a" speed={0.4} />
      </group>

      {/* ================================================= */}
      {/* LEVEL 02 — YOUR MEMORIES (MARBLE TERRACE)         */}
      {/* ================================================= */}
      <group position={[9.5, 2.5, -18]}>
        <mesh position={[0, -0.35, 0]} receiveShadow>
          <cylinderGeometry args={[6.6, 6.2, 0.65, 32]} />
          <meshStandardMaterial
            map={roseMarble.map}
            normalMap={roseMarble.normalMap}
            roughnessMap={roseMarble.roughnessMap}
            roughness={0.45}
            metalness={0.18}
          />
        </mesh>
        <mesh position={[0, -2.1, 0]}>
          <coneGeometry args={[6.0, 3.0, 16]} />
          <meshStandardMaterial color="#311547" roughness={0.85} flatShading />
        </mesh>
        {/* Golden Rim Halo */}
        <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[6.55, 0.08, 12, 48]} />
          <meshStandardMaterial color="#f5c26b" metalness={0.88} roughness={0.2} />
        </mesh>

        <MemoryCube3D
          photos={photos}
          position={[0, 1.15, 0]}
          size={1.7}
          borderColor="#f5c26b"
          onSelect={onSelectPhoto}
        />

        {photos.slice(0, 6).map((photo, idx) => {
          const count = Math.min(6, photos.length);
          const frac = count > 1 ? idx / (count - 1) - 0.5 : 0;
          const ang = frac * Math.PI * 0.85;
          const r = 4.2;
          return (
            <SharedPhotoFrame
              key={`r-mem-${photo.id}-${idx}`}
              photo={photo}
              position={[Math.sin(ang) * r + 1.0, idx % 2 === 0 ? 1.2 : 2.1, -Math.cos(ang) * r + 1.8]}
              rotation={[0, -ang * 0.5, 0]}
              scale={0.98}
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
          <cylinderGeometry args={[6.6, 2.5, 2.0, 24]} />
          <meshStandardMaterial
            map={roseMarble.map}
            normalMap={roseMarble.normalMap}
            roughness={0.5}
          />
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
                <mesh position={[0, -0.75, 0]}>
                  <cylinderGeometry args={[0.55, 0.68, 0.26, 20]} />
                  <meshStandardMaterial color="#f5c26b" metalness={0.88} roughness={0.2} />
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
                  <mesh>
                    <torusKnotGeometry args={[0.26, 0.08, 48, 8]} />
                    <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={0.45} metalness={0.65} roughness={0.2} />
                  </mesh>
                )}
                <pointLight color="#f9a8d4" intensity={2.4} distance={5} />
              </group>
            </Float>
          );
        })}
      </group>

      {/* ================================================= */}
      {/* LEVEL 04 — THE MEMORY PALACE (ORNATE MARBLE HALL) */}
      {/* ================================================= */}
      <group>
        {/* Veined Rose-Marble Palace Courtyard */}
        <mesh receiveShadow position={[4, 5.1, -58]}>
          <boxGeometry args={[14.5, 0.55, 16.5]} />
          <meshStandardMaterial
            map={roseMarble.map}
            normalMap={roseMarble.normalMap}
            roughnessMap={roseMarble.roughnessMap}
            roughness={0.25}
            metalness={0.25}
          />
        </mesh>

        {/* Glowing Palace Dome & Chandelier */}
        <mesh position={[4, 13.4, -58]}>
          <sphereGeometry args={[4.6, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color="#f5c26b" metalness={0.85} roughness={0.22} wireframe />
        </mesh>
        <pointLight position={[4, 11.2, -57]} color="#fde68a" intensity={6.5} distance={18} />

        {/* Gallery Wall Photos + Optional Level 04 Photo */}
        {(palacePhoto ? [palacePhoto, ...photos.slice(0, 3)] : photos.slice(0, 4)).map(
          (photo, idx) => (
            <SharedPhotoFrame
              key={`palace-${photo.id}-${idx}`}
              photo={photo}
              position={[idx % 2 === 0 ? -1.4 : 9.4, 7.6, -55 - Math.floor(idx / 2) * 5.2]}
              rotation={[0, idx % 2 === 0 ? Math.PI * 0.35 : -Math.PI * 0.35, 0]}
              scale={1.08}
              frameColor="#f5c26b"
              accentColor="#c084fc"
              onSelect={onSelectPhoto}
            />
          ),
        )}

        {/* Floating Illuminated Books */}
        <group ref={floatingBooksRef}>
          {[-0.2, 2.5, 5.5, 8.2].map((bx, i) => (
            <mesh key={i} position={[bx, 8.5, -56 - i * 1.4]}>
              <boxGeometry args={[0.72, 0.14, 0.96]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#f472b6' : '#c084fc'} emissive="#9d174d" emissiveIntensity={0.35} />
            </mesh>
          ))}
        </group>

        {/* Ornate Gilded Hinged Double Palace Doors (replaces plain brown box) */}
        <group
          position={[4, 5.3, -65.2]}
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
          {/* Left Door Leaf */}
          <group ref={palaceDoorLeftRef} position={[-1.55, 2.2, 0]}>
            <mesh position={[0.76, 0, 0]}>
              <boxGeometry args={[1.48, 4.3, 0.22]} />
              <meshStandardMaterial color="#4c1d4b" metalness={0.35} roughness={0.35} />
            </mesh>
            <mesh position={[0.76, 0.2, 0.13]}>
              <torusGeometry args={[0.45, 0.045, 10, 28]} />
              <meshStandardMaterial color="#f5c26b" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>

          {/* Right Door Leaf */}
          <group ref={palaceDoorRightRef} position={[1.55, 2.2, 0]}>
            <mesh position={[-0.76, 0, 0]}>
              <boxGeometry args={[1.48, 4.3, 0.22]} />
              <meshStandardMaterial color="#4c1d4b" metalness={0.35} roughness={0.35} />
            </mesh>
            <mesh position={[-0.76, 0.2, 0.13]}>
              <torusGeometry args={[0.45, 0.045, 10, 28]} />
              <meshStandardMaterial color="#f5c26b" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>

          <pointLight position={[0, 2.5, -1.5]} color="#fde68a" intensity={palaceDoorOpen ? 12 : 3.5} distance={10} />
        </group>
      </group>

      {/* ================================================= */}
      {/* LEVEL 05 — THE SECRET TREASURE                    */}
      {/* ================================================= */}
      <group>
        <mesh receiveShadow position={[0, 7.9, -80]}>
          <cylinderGeometry args={[4.8, 2.5, 0.78, 28]} />
          <meshStandardMaterial
            map={roseMarble.map}
            normalMap={roseMarble.normalMap}
            roughness={0.38}
            metalness={0.25}
          />
        </mesh>
        {treasurePhoto && (
          <SharedPhotoFrame
            photo={treasurePhoto}
            position={[3.4, 9.8, -81.5]}
            rotation={[0, -0.4, 0]}
            scale={0.9}
            frameColor="#f5c26b"
            accentColor="#fde68a"
            onSelect={onSelectPhoto}
          />
        )}
      </group>

      {/* ================================================= */}
      {/* LEVEL 06 — GRAND CELEBRATION (UNOBSTRUCTED CAKE)  */}
      {/* ================================================= */}
      <group>
        <mesh receiveShadow position={[0, 9.2, -104]}>
          <cylinderGeometry args={[8.0, 4.4, 0.78, 36]} />
          <meshStandardMaterial
            map={roseMarble.map}
            normalMap={roseMarble.normalMap}
            roughness={0.3}
            metalness={0.28}
          />
        </mesh>
        <mesh position={[0, 9.6, -104]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[7.95, 0.09, 14, 52]} />
          <meshStandardMaterial color="#f5c26b" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* Sculpted Multi-Tier Buttercream Celebration Cake */}
        <SculptedCake3D
          position={[0, 9.6, -104]}
          scale={1.32}
          variant="rithi"
          plaqueText={cakePlaque}
          candlesLit={candlesLit}
          onToggleCandles={onToggleCandles}
        />

        {/* Perimeter Balloons (never in front of the cake!) */}
        <Balloons3D
          center={[0, 9.8, -104]}
          colors={['#f472b6', '#a855f7', '#f5c26b', '#fb7185']}
          count={qualityTier === 'high' ? 12 : 8}
        />

        <Fireworks3D
          center={[0, 10.2, -104]}
          palette={['#f472b6', '#fde68a', '#c084fc', '#fb7185']}
          active={celebrating}
          count={qualityTier === 'high' ? 190 : 100}
        />

        {photos.slice(0, 4).map((photo, idx) => {
          const ang = (idx / Math.min(4, photos.length)) * Math.PI * 1.15 - Math.PI * 0.575;
          return (
            <SharedPhotoFrame
              key={`celeb-${photo.id}-${idx}`}
              photo={photo}
              position={[Math.sin(ang) * 5.8, 12.1, -104 - Math.cos(ang) * 4.4]}
              rotation={[0, -ang * 0.7, 0]}
              scale={0.9}
              frameColor="#f5c26b"
              accentColor="#f472b6"
              onSelect={onSelectPhoto}
            />
          );
        })}
      </group>

      <RithiGLBModels treasureOpened={treasureOpened} onOpenTreasure={onOpenTreasure} />
    </>
  );
};
