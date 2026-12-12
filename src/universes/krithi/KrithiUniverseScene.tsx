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

export const KRITHI_CAM_WAYPOINTS: [number, number, number][] = [
  [0, 3.2, 12.2],      // Level 01 Dream Portal
  [-8.5, 4.1, -8.5],   // Level 02 Memory Garden
  [4.8, 5.1, -28.0],   // Level 03 Hidden Happiness
  [-2.0, 7.4, -49.5],  // Level 04 Secret Library
  [7.8, 9.0, -72.5],   // Level 05 Hidden Room
  [0, 11.2, -95.0],    // Level 06 Grand Celebration
];

export const KRITHI_LOOK_WAYPOINTS: [number, number, number][] = [
  [0, 1.8, 0],
  [-11, 2.2, -19],
  [5, 3.4, -39],
  [-2, 5.8, -61],
  [8, 7.6, -83],
  [0, 10.2, -106],
];

interface KrithiUniverseSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  photos: PhotoItem[];
  artifacts: ArtifactNote[];
  qualityTier: 'high' | 'balanced';
  reducedMotion: boolean;
  focusOverride: CameraFocusOverride | null;
  onSelectPhoto: (photo: PhotoItem) => void;
  onSelectArtifact: (artifact: ArtifactNote) => void;
  onOpenBook: () => void;
  onOpenHiddenLetter: () => void;
  bookOpened: boolean;
  hiddenRoomUnlocked: boolean;
  candlesLit: boolean;
  onToggleCandles: () => void;
}

const KrithiGLBModels: React.FC<{
  bookOpened: boolean;
  onOpenBook: () => void;
}> = ({ bookOpened, onOpenBook }) => {
  const portalArchGltf = useGLTF('./models/krithi-portal-arch.glb');
  const bookGltf = useGLTF('./models/krithi-book.glb');
  const cakeGltf = useGLTF('./models/krithi-cake.glb');

  const archClone = useMemo(() => portalArchGltf.scene.clone(true), [portalArchGltf.scene]);
  const bookClone = useMemo(() => bookGltf.scene.clone(true), [bookGltf.scene]);
  const cakeClone = useMemo(() => cakeGltf.scene.clone(true), [cakeGltf.scene]);

  const openAmt = useRef(0);

  useFrame((_, delta) => {
    const target = bookOpened ? 1 : 0;
    openAmt.current = THREE.MathUtils.lerp(openAmt.current, target, Math.min(1, delta * 3.8));
    const leftCover = bookClone.getObjectByName('book_cover_left');
    const rightCover = bookClone.getObjectByName('book_cover_right');
    if (leftCover) leftCover.rotation.y = -openAmt.current * 0.95;
    if (rightCover) rightCover.rotation.y = openAmt.current * 0.95;
  });

  return (
    <>
      {/* Level 01 Giant Moonlit Portal Arch */}
      <primitive object={archClone} position={[0, 0, 0]} scale={1.55} />

      {/* Level 04 Interactive Hinged Library Book */}
      <group
        position={[-2, 5.9, -56.2]}
        rotation={[-0.35, 0, 0]}
        scale={1.45}
        onClick={(e) => {
          e.stopPropagation();
          onOpenBook();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <primitive object={bookClone} />
        <pointLight color="#7dd3fc" intensity={bookOpened ? 6 : 2.5} distance={6} />
      </group>

      {/* Level 06 Enchanted Celebration Cake */}
      <primitive object={cakeClone} position={[0, 9.0, -106]} scale={1.45} />
    </>
  );
};

export const KrithiUniverseScene: React.FC<KrithiUniverseSceneProps> = ({
  scrollProgressRef,
  photos,
  artifacts,
  qualityTier,
  reducedMotion,
  focusOverride,
  onSelectPhoto,
  onSelectArtifact,
  onOpenBook,
  onOpenHiddenLetter,
  bookOpened,
  hiddenRoomUnlocked,
  candlesLit,
  onToggleCandles,
}) => {
  const skyMat = useMemo(() => createSkyDomeMaterial('#040a1a', '#172554', '#0f766e'), []);
  const waterfallMat = useMemo(() => createWaterfallShaderMaterial('#38bdf8', '#e0f2fe'), []);
  const astrolabeRef = useRef<THREE.Group>(null);
  const letterRef = useRef<THREE.Group>(null);
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    return () => {
      skyMat.dispose();
      waterfallMat.dispose();
    };
  }, [skyMat, waterfallMat]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    skyMat.uniforms.uTime.value = t;
    skyMat.uniforms.uProgress.value = scrollProgressRef.current;
    waterfallMat.uniforms.uTime.value = t;

    if (scrollProgressRef.current > 0.78 && !celebrating) {
      setCelebrating(true);
    }
    if (astrolabeRef.current) {
      astrolabeRef.current.rotation.y = t * 0.24;
      astrolabeRef.current.rotation.x = Math.sin(t * 0.3) * 0.15;
    }
    if (letterRef.current) {
      letterRef.current.position.y = 8.1 + Math.sin(t * 1.4) * 0.18;
      letterRef.current.rotation.y = Math.sin(t * 0.6) * 0.25;
    }
  });

  const artifactPositions: [number, number, number][] = [
    [1.6, 3.6, -37],
    [3.3, 4.1, -39.5],
    [5.0, 4.4, -40.8],
    [6.7, 4.1, -39.5],
    [8.4, 3.6, -37],
  ];

  const treePositions: [number, number, number][] = [
    [-16, 1.4, -17],
    [-14.5, 1.4, -22.5],
    [-7.2, 1.4, -23.5],
    [-6.2, 1.4, -15.5],
  ];

  return (
    <>
      <ScrollCameraRig
        scrollProgressRef={scrollProgressRef}
        camWaypoints={KRITHI_CAM_WAYPOINTS}
        lookWaypoints={KRITHI_LOOK_WAYPOINTS}
        focusOverride={focusOverride}
        reducedMotion={reducedMotion}
      />

      <fog attach="fog" args={['#061326', 24, 90]} />
      <ambientLight intensity={0.58} color="#e0f2fe" />
      <directionalLight position={[-12, 22, 14]} intensity={1.3} color="#bae6fd" castShadow={qualityTier === 'high'} />
      <hemisphereLight args={['#7dd3fc', '#1e1b4b', 0.7]} />

      <mesh material={skyMat} scale={180}>
        <sphereGeometry args={[1, 28, 28]} />
      </mesh>
      <Stars radius={95} depth={60} count={qualityTier === 'high' ? 3200 : 1600} factor={3.2} fade speed={0.35} />

      {/* Crescent Moonlight Sphere */}
      <mesh position={[-18, 24, -45]}>
        <sphereGeometry args={[4.5, 28, 28]} />
        <meshBasicMaterial color="#e0f2fe" />
      </mesh>

      {/* ================================================= */}
      {/* LEVEL 01 — THE DREAM PORTAL                       */}
      {/* ================================================= */}
      <group position={[0, 0, 0]}>
        {/* Reflective Midnight Lake Surface */}
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
          <circleGeometry args={[9.5, 42]} />
          <meshStandardMaterial color="#0b243b" metalness={0.85} roughness={0.14} />
        </mesh>
        {/* Glowing Portal Mist Ring */}
        <mesh position={[0, 3.3, 0]}>
          <circleGeometry args={[2.1, 36]} />
          <meshBasicMaterial color="#2dd4bf" transparent opacity={0.18} side={THREE.DoubleSide} />
        </mesh>
        <Sparkles count={qualityTier === 'high' ? 50 : 28} position={[0, 2.5, 0]} scale={[8, 5, 8]} size={2.4} color="#7dd3fc" speed={0.35} />
      </group>

      {/* ================================================= */}
      {/* LEVEL 02 — THE MEMORY GARDEN                      */}
      {/* ================================================= */}
      <group>
        {/* Forest Glade Ground */}
        <mesh receiveShadow position={[-11, 1.1, -19]}>
          <cylinderGeometry args={[7.4, 5.2, 0.85, 28]} />
          <meshStandardMaterial color="#0d2a38" roughness={0.82} />
        </mesh>

        {/* Enchanted Willow/Birch Trees */}
        {treePositions.map(([tx, ty, tz], i) => (
          <group key={i} position={[tx, ty, tz]}>
            <mesh position={[0, 1.5, 0]}>
              <cylinderGeometry args={[0.18, 0.34, 3.2, 10]} />
              <meshStandardMaterial color="#3b4d63" roughness={0.85} />
            </mesh>
            <mesh position={[0, 3.4, 0]}>
              <sphereGeometry args={[1.45, 14, 14]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#14b8a6' : '#818cf8'}
                emissive={i % 2 === 0 ? '#0d9488' : '#4f46e5'}
                emissiveIntensity={0.28}
                roughness={0.65}
              />
            </mesh>
          </group>
        ))}

        {/* Moonlit Waterfall */}
        <mesh material={waterfallMat} position={[-15.5, 1.2, -19]} rotation={[0, 0.9, 0]}>
          <planeGeometry args={[2.3, 5.2, 12, 24]} />
        </mesh>

        {/* Blooming Moonflowers */}
        <BloomingFlower3D position={[-12.5, 1.7, -16.5]} petalColor="#7dd3fc" coreColor="#2dd4bf" scale={1.15} scrollRef={scrollProgressRef} bloomStart={0.12} bloomEnd={0.28} />
        <BloomingFlower3D position={[-9.2, 1.7, -17.0]} petalColor="#c4b5fd" coreColor="#a5f3fc" scale={1.1} scrollRef={scrollProgressRef} bloomStart={0.14} bloomEnd={0.3} />

        {/* Floating Memory Frames & Cube */}
        <MemoryCube3D
          photos={photos}
          position={[-11, 3.1, -19]}
          size={1.45}
          borderColor="#2dd4bf"
          onSelect={onSelectPhoto}
        />

        {photos.slice(0, 6).map((photo, idx) => {
          const ang = (idx / Math.min(6, photos.length)) * Math.PI * 1.4 - Math.PI * 0.7;
          const r = 4.3;
          return (
            <SharedPhotoFrame
              key={`k-garden-${photo.id}`}
              photo={photo}
              position={[-11 + Math.sin(ang) * r, 2.9 + (idx % 2) * 0.9, -19 - Math.cos(ang) * r + 1.8]}
              rotation={[0, -ang * 0.55, 0]}
              scale={0.92}
              frameColor="#7dd3fc"
              accentColor="#2dd4bf"
              floatPhase={idx * 0.95}
              onSelect={onSelectPhoto}
            />
          );
        })}

        <Butterflies3D count={qualityTier === 'high' ? 9 : 5} center={[-11, 3.2, -19]} radius={4.4} colors={['#7dd3fc', '#c4b5fd', '#2dd4bf']} />
      </group>

      {/* ================================================= */}
      {/* LEVEL 03 — HIDDEN HAPPINESS (5 OBJECTS)           */}
      {/* ================================================= */}
      <group>
        <mesh position={[5, 2.3, -39]}>
          <cylinderGeometry args={[6.4, 2.4, 1.4, 20]} />
          <meshStandardMaterial color="#10213d" roughness={0.76} />
        </mesh>

        {artifacts.map((art, idx) => {
          const pos = artifactPositions[idx] || [5, 3.6, -39];
          return (
            <Float key={art.id} speed={1.4 + idx * 0.14} floatIntensity={0.32} rotationIntensity={0.2}>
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
                <mesh position={[0, -0.72, 0]}>
                  <cylinderGeometry args={[0.5, 0.62, 0.22, 18]} />
                  <meshStandardMaterial color="#7dd3fc" metalness={0.8} roughness={0.22} />
                </mesh>

                {idx === 0 && (
                  <mesh scale={[0.85, 1.25, 0.85]}>
                    <sphereGeometry args={[0.4, 16, 16]} />
                    <meshPhysicalMaterial color="#a5f3fc" emissive="#06b6d4" emissiveIntensity={0.45} roughness={0.1} transmission={0.3} />
                  </mesh>
                )}
                {idx === 1 && (
                  <mesh rotation={[0.5, 0.3, 0]}>
                    <cylinderGeometry args={[0.14, 0.22, 0.85, 14]} />
                    <meshStandardMaterial color="#c4b5fd" metalness={0.85} roughness={0.2} />
                  </mesh>
                )}
                {idx === 2 && (
                  <mesh>
                    <octahedronGeometry args={[0.42, 0]} />
                    <meshStandardMaterial color="#e0f2fe" emissive="#2dd4bf" emissiveIntensity={0.48} roughness={0.25} />
                  </mesh>
                )}
                {idx === 3 && (
                  <group>
                    <mesh position={[0, -0.2, 0]}>
                      <cylinderGeometry args={[0.2, 0.24, 0.32, 12]} />
                      <meshStandardMaterial color="#38bdf8" metalness={0.6} roughness={0.25} />
                    </mesh>
                    <mesh position={[0.12, 0.25, 0]} rotation={[0, 0, -0.35]}>
                      <coneGeometry args={[0.09, 0.72, 6]} />
                      <meshStandardMaterial color="#f5f3ff" emissive="#c4b5fd" emissiveIntensity={0.4} />
                    </mesh>
                  </group>
                )}
                {idx === 4 && (
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusKnotGeometry args={[0.25, 0.09, 42, 8]} />
                    <meshStandardMaterial color="#2dd4bf" emissive="#0d9488" emissiveIntensity={0.5} roughness={0.25} />
                  </mesh>
                )}
                <pointLight color="#7dd3fc" intensity={2.2} distance={4.5} />
              </group>
            </Float>
          );
        })}
      </group>

      {/* ================================================= */}
      {/* LEVEL 04 — THE SECRET LIBRARY                     */}
      {/* ================================================= */}
      <group>
        {/* Two-Tier Circular Library Floor */}
        <mesh receiveShadow position={[-2, 4.4, -61]}>
          <cylinderGeometry args={[8.5, 7.2, 0.55, 28]} />
          <meshStandardMaterial color="#10203a" roughness={0.45} metalness={0.2} />
        </mesh>

        {/* Curved Bookshelves Ring */}
        {Array.from({ length: 7 }).map((_, i) => {
          const ang = -Math.PI * 0.65 + (i / 6) * Math.PI * 1.3;
          const r = 6.8;
          return (
            <group
              key={i}
              position={[-2 + Math.sin(ang) * r, 7.0, -61 - Math.cos(ang) * r]}
              rotation={[0, -ang, 0]}
            >
              {/* Tall Carved Bookshelf */}
              <mesh>
                <boxGeometry args={[2.1, 4.6, 0.55]} />
                <meshStandardMaterial color="#1e293b" roughness={0.65} />
              </mesh>
              {/* Glowing Book Spines Row */}
              {[-1.2, 0, 1.2].map((rowY, ry) => (
                <mesh key={ry} position={[0, rowY, 0.29]}>
                  <boxGeometry args={[1.75, 0.65, 0.14]} />
                  <meshStandardMaterial
                    color={ry % 2 === 0 ? '#38bdf8' : '#c4b5fd'}
                    emissive={ry === 1 ? '#2dd4bf' : '#4f46e5'}
                    emissiveIntensity={0.25}
                  />
                </mesh>
              ))}
            </group>
          );
        })}

        {/* Rotating Astrolabe Chandelier */}
        <group ref={astrolabeRef} position={[-2, 9.8, -61]}>
          <mesh>
            <torusGeometry args={[1.6, 0.05, 12, 48]} />
            <meshStandardMaterial color="#7dd3fc" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.2, 0.04, 12, 42]} />
            <meshStandardMaterial color="#c4b5fd" metalness={0.85} roughness={0.2} />
          </mesh>
          <pointLight color="#a5f3fc" intensity={5.5} distance={14} />
        </group>

        {/* Floating Books */}
        <Sparkles count={35} position={[-2, 7.2, -61]} scale={[8, 4, 8]} size={2.6} color="#a5f3fc" speed={0.3} />
      </group>

      {/* ================================================= */}
      {/* LEVEL 05 — THE HIDDEN ROOM                        */}
      {/* ================================================= */}
      <group>
        <mesh receiveShadow position={[8, 6.4, -83]}>
          <cylinderGeometry args={[5.8, 3.2, 0.65, 24]} />
          <meshStandardMaterial color="#122645" roughness={0.42} metalness={0.25} />
        </mesh>

        {/* Floating Photos inside the Hidden Room */}
        {photos.slice(0, 3).map((photo, idx) => (
          <SharedPhotoFrame
            key={`hidden-${photo.id}`}
            photo={photo}
            position={[5.2 + idx * 2.8, 8.6 + (idx === 1 ? 0.5 : 0), -85]}
            rotation={[0, (1 - idx) * 0.35, 0]}
            scale={0.85}
            frameColor="#c4b5fd"
            accentColor="#2dd4bf"
            onSelect={onSelectPhoto}
          />
        ))}

        {/* Interactive Wax-Sealed Magical Letter */}
        <group
          ref={letterRef}
          position={[8, 8.1, -82.2]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenHiddenLetter();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <mesh rotation={[-0.2, 0, 0]}>
            <boxGeometry args={[1.55, 1.05, 0.08]} />
            <meshStandardMaterial color="#f5f3ff" emissive="#c4b5fd" emissiveIntensity={0.28} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <cylinderGeometry args={[0.18, 0.18, 0.05, 18]} />
            <meshStandardMaterial color="#2dd4bf" emissive="#14b8a6" emissiveIntensity={0.75} />
          </mesh>
          <pointLight color={hiddenRoomUnlocked ? '#2dd4bf' : '#c4b5fd'} intensity={4.5} distance={7} />
        </group>
      </group>

      {/* ================================================= */}
      {/* LEVEL 06 — GRAND CELEBRATION                      */}
      {/* ================================================= */}
      <group>
        <mesh receiveShadow position={[0, 8.7, -106]}>
          <cylinderGeometry args={[7.5, 4.2, 0.7, 32]} />
          <meshStandardMaterial color="#0e223d" roughness={0.36} metalness={0.3} />
        </mesh>

        <CakeCandleFlames
          position={[0, 9.0, -106]}
          scale={1.45}
          lit={candlesLit}
          flameColor="#a5f3fc"
          onToggle={onToggleCandles}
        />

        <Balloons3D
          center={[0, 9.2, -106]}
          colors={['#7dd3fc', '#c4b5fd', '#2dd4bf', '#e0f2fe']}
          count={qualityTier === 'high' ? 14 : 8}
        />

        <Butterflies3D
          count={qualityTier === 'high' ? 10 : 6}
          center={[0, 11.2, -106]}
          radius={5.5}
          colors={['#2dd4bf', '#7dd3fc', '#c4b5fd']}
        />

        <Fireworks3D
          center={[0, 9.5, -106]}
          palette={['#7dd3fc', '#2dd4bf', '#c4b5fd', '#f8fafc']}
          active={celebrating}
          count={qualityTier === 'high' ? 180 : 100}
        />

        {photos.slice(0, 4).map((photo, idx) => {
          const ang = (idx / Math.min(4, photos.length)) * Math.PI * 1.1 - Math.PI * 0.55;
          return (
            <SharedPhotoFrame
              key={`k-celeb-${photo.id}`}
              photo={photo}
              position={[Math.sin(ang) * 5.2, 11.0, -106 - Math.cos(ang) * 3.8]}
              rotation={[0, -ang * 0.7, 0]}
              scale={0.88}
              frameColor="#7dd3fc"
              accentColor="#2dd4bf"
              onSelect={onSelectPhoto}
            />
          );
        })}
      </group>

      <KrithiGLBModels bookOpened={bookOpened} onOpenBook={onOpenBook} />
    </>
  );
};
