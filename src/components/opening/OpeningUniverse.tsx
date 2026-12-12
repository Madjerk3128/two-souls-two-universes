import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Html, Sparkles, Stars } from '@react-three/drei';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import * as THREE from 'three';
import { Volume2, VolumeX } from 'lucide-react';
import { UniverseId } from '../../types/experience';
import { createPortalShaderMaterial, createSkyDomeMaterial } from '../../three/shaders';
import { useExperienceStore } from '../../state/useExperienceStore';
import { soundEngine } from '../../audio/SoundEngine';

interface PortalMeshProps {
  id: UniverseId;
  position: [number, number, number];
  scale: number;
  selected: UniverseId | null;
  onSelect: (id: UniverseId) => void;
}

const RithiPortal3D: React.FC<PortalMeshProps> = ({
  position,
  scale,
  selected,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const petalsRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const vortexMat = useMemo(
    () => createPortalShaderMaterial('#fde68a', '#db2777', 2.4, 5.0),
    [],
  );

  useEffect(() => () => vortexMat.dispose(), [vortexMat]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    vortexMat.uniforms.uTime.value = t;
    vortexMat.uniforms.uHover.value = THREE.MathUtils.lerp(
      vortexMat.uniforms.uHover.value,
      hovered || selected === 'rithi' ? 1 : 0,
      0.1,
    );
    if (outerRingRef.current) outerRingRef.current.rotation.z += delta * 0.28;
    if (innerRingRef.current) innerRingRef.current.rotation.z -= delta * 0.44;
    if (petalsRef.current) petalsRef.current.rotation.z += delta * 0.16;
    if (groupRef.current) {
      const targetS = hovered ? scale * 1.07 : selected === 'rithi' ? scale * 1.18 : scale;
      groupRef.current.scale.lerp(new THREE.Vector3(targetS, targetS, targetS), 0.1);
    }
  });

  return (
    <group position={position} scale={scale}>
      <Float speed={1.4} rotationIntensity={0.18} floatIntensity={0.45}>
        <group
          ref={groupRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('rithi');
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          <pointLight color="#f472b6" intensity={hovered ? 12 : 7.5} distance={14} />

          {/* Swirling Rose-Gold Vortex Core */}
          <mesh material={vortexMat}>
            <circleGeometry args={[1.65, 64]} />
          </mesh>

          {/* Outer Molten Gold Torus */}
          <mesh ref={outerRingRef}>
            <torusGeometry args={[1.76, 0.085, 24, 96]} />
            <meshStandardMaterial
              color="#f5c26b"
              metalness={0.88}
              roughness={0.18}
              emissive="#d97706"
              emissiveIntensity={0.35}
            />
          </mesh>

          {/* Inner Amethyst Orbital Ring */}
          <mesh ref={innerRingRef} rotation={[0.25, 0.15, 0]}>
            <torusGeometry args={[1.98, 0.04, 18, 84]} />
            <meshStandardMaterial
              color="#c084fc"
              metalness={0.75}
              roughness={0.22}
              emissive="#a855f7"
              emissiveIntensity={0.45}
            />
          </mesh>

          {/* 12 Golden Petal Crystals */}
          <group ref={petalsRef}>
            {Array.from({ length: 12 }).map((_, i) => {
              const ang = (i / 12) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(ang) * 2.15, Math.sin(ang) * 2.15, 0]}
                  rotation={[0, 0, ang - Math.PI / 2]}
                >
                  <octahedronGeometry args={[0.14, 0]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#f472b6' : '#fde68a'}
                    metalness={0.6}
                    roughness={0.15}
                    emissive={i % 2 === 0 ? '#ec4899' : '#f59e0b'}
                    emissiveIntensity={0.6}
                  />
                </mesh>
              );
            })}
          </group>

          <Sparkles count={28} scale={4.2} size={2.8} speed={0.45} color="#fde68a" />
        </group>
      </Float>

      <Html position={[0, -2.65, 0]} center distanceFactor={10} style={{ pointerEvents: 'auto' }}>
        <button
          type="button"
          onClick={() => onSelect('rithi')}
          className="group whitespace-nowrap rounded-full border border-pink-300/40 bg-[#1a0b24]/90 px-6 py-2.5 text-sm font-semibold tracking-wider text-pink-50 shadow-[0_12px_36px_rgba(244,114,182,0.3)] backdrop-blur-md transition-transform duration-200 hover:scale-105 hover:border-amber-300/70 active:scale-95 min-h-[44px]"
        >
          RITHI ✨
        </button>
      </Html>
    </group>
  );
};

const KrithiPortal3D: React.FC<PortalMeshProps> = ({
  position,
  scale,
  selected,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const archRingRef = useRef<THREE.Mesh>(null);
  const crescentRef = useRef<THREE.Mesh>(null);
  const obelisksRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const vortexMat = useMemo(
    () => createPortalShaderMaterial('#a5f3fc', '#6366f1', -1.8, 3.0),
    [],
  );

  useEffect(() => () => vortexMat.dispose(), [vortexMat]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    vortexMat.uniforms.uTime.value = t;
    vortexMat.uniforms.uHover.value = THREE.MathUtils.lerp(
      vortexMat.uniforms.uHover.value,
      hovered || selected === 'krithi' ? 1 : 0,
      0.1,
    );
    if (archRingRef.current) archRingRef.current.rotation.y = Math.sin(t * 0.45) * 0.18;
    if (crescentRef.current) crescentRef.current.rotation.z -= delta * 0.22;
    if (obelisksRef.current) obelisksRef.current.rotation.z -= delta * 0.14;
    if (groupRef.current) {
      const targetS = hovered ? scale * 1.07 : selected === 'krithi' ? scale * 1.18 : scale;
      groupRef.current.scale.lerp(new THREE.Vector3(targetS, targetS, targetS), 0.1);
    }
  });

  return (
    <group position={position} scale={scale}>
      <Float speed={1.15} rotationIntensity={0.14} floatIntensity={0.4}>
        <group
          ref={groupRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('krithi');
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          <pointLight color="#2dd4bf" intensity={hovered ? 12 : 7.5} distance={14} />

          {/* Aurora-Ripple Water Mirror Core */}
          <mesh material={vortexMat}>
            <circleGeometry args={[1.65, 64]} />
          </mesh>

          {/* Hexagonal Moonstone Frame */}
          <mesh ref={archRingRef}>
            <torusGeometry args={[1.78, 0.08, 6, 6]} />
            <meshStandardMaterial
              color="#7dd3fc"
              metalness={0.82}
              roughness={0.2}
              emissive="#0ea5e9"
              emissiveIntensity={0.4}
            />
          </mesh>

          {/* Moonlit Crescent Halo */}
          <mesh ref={crescentRef} rotation={[0.2, -0.2, 0.7]}>
            <torusGeometry args={[2.02, 0.045, 20, 72, Math.PI * 1.35]} />
            <meshStandardMaterial
              color="#c4b5fd"
              metalness={0.78}
              roughness={0.18}
              emissive="#8b5cf6"
              emissiveIntensity={0.5}
            />
          </mesh>

          {/* Orbiting Teal Crystal Prisms */}
          <group ref={obelisksRef}>
            {Array.from({ length: 8 }).map((_, i) => {
              const ang = (i / 8) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(ang) * 2.18, Math.sin(ang) * 2.18, 0]}
                  rotation={[0, 0, ang]}
                >
                  <coneGeometry args={[0.1, 0.34, 4]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#2dd4bf' : '#c4b5fd'}
                    metalness={0.65}
                    roughness={0.16}
                    emissive={i % 2 === 0 ? '#14b8a6' : '#a78bfa'}
                    emissiveIntensity={0.65}
                  />
                </mesh>
              );
            })}
          </group>

          <Sparkles count={28} scale={4.2} size={2.6} speed={0.35} color="#7dd3fc" />
        </group>
      </Float>

      <Html position={[0, -2.65, 0]} center distanceFactor={10} style={{ pointerEvents: 'auto' }}>
        <button
          type="button"
          onClick={() => onSelect('krithi')}
          className="group whitespace-nowrap rounded-full border border-teal-300/40 bg-[#071526]/90 px-6 py-2.5 text-sm font-semibold tracking-wider text-cyan-50 shadow-[0_12px_36px_rgba(45,212,191,0.28)] backdrop-blur-md transition-transform duration-200 hover:scale-105 hover:border-violet-300/70 active:scale-95 min-h-[44px]"
        >
          KRITHI 🌸
        </button>
      </Html>
    </group>
  );
};

const CosmicEnvironment: React.FC<{
  selected: UniverseId | null;
  onSelect: (id: UniverseId) => void;
}> = ({ selected, onSelect }) => {
  const { camera, size, pointer } = useThree();
  const isCompact = size.width < 768;
  const planet1Ref = useRef<THREE.Group>(null);
  const planet2Ref = useRef<THREE.Mesh>(null);
  const astrolabeRef = useRef<THREE.Mesh>(null);

  const skyMat = useMemo(() => createSkyDomeMaterial('#040612', '#120d2c', '#091529'), []);
  useEffect(() => () => skyMat.dispose(), [skyMat]);

  // Dive-through camera animation when user picks a portal
  useEffect(() => {
    if (!selected) return;
    const targetX = isCompact ? 0 : selected === 'rithi' ? -3.15 : 3.15;
    const targetY = isCompact ? (selected === 'rithi' ? 0.85 : -2.65) : -0.45;
    gsap.to(camera.position, {
      x: targetX,
      y: targetY,
      z: 1.5,
      duration: 1.05,
      ease: 'power3.inOut',
    });
  }, [selected, camera, isCompact]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    skyMat.uniforms.uTime.value = t;
    if (planet1Ref.current) {
      planet1Ref.current.rotation.y = t * 0.08;
    }
    if (planet2Ref.current) {
      planet2Ref.current.rotation.y = -t * 0.06;
    }
    if (astrolabeRef.current) {
      astrolabeRef.current.rotation.x = t * 0.12;
      astrolabeRef.current.rotation.y = t * 0.18;
    }
    if (!selected) {
      const baseZ = isCompact ? 12.2 : 8.8;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 0.45, 0.04);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, pointer.y * 0.25 + (isCompact ? -0.45 : 0.15), 0.04);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, baseZ, 0.05);
      camera.lookAt(0, isCompact ? -0.55 : -0.2, 0);
    }
  });

  const rithiPos: [number, number, number] = isCompact ? [0, 0.85, 0] : [-3.15, -0.45, 0];
  const krithiPos: [number, number, number] = isCompact ? [0, -2.65, 0] : [3.15, -0.45, 0];
  const portalScale = isCompact ? 0.62 : 0.96;

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[8, 12, 6]} intensity={1.1} color="#fff3e0" />

      {/* Nebula Sky Dome */}
      <mesh material={skyMat} scale={75}>
        <sphereGeometry args={[1, 32, 32]} />
      </mesh>

      {/* Thousands of Stars */}
      <Stars radius={42} depth={38} count={isCompact ? 2600 : 4800} factor={3.6} saturation={0.45} fade speed={0.5} />
      <Sparkles count={isCompact ? 55 : 110} scale={[22, 14, 14]} size={2.2} speed={0.2} color="#e2e8f0" />

      {/* Distant Rose-Gold Ringed Planet */}
      <group ref={planet1Ref} position={[-11, 5.5, -18]}>
        <mesh>
          <sphereGeometry args={[2.1, 32, 32]} />
          <meshStandardMaterial color="#b9679c" roughness={0.65} metalness={0.12} />
        </mesh>
        <mesh rotation={[1.2, 0.3, 0]}>
          <torusGeometry args={[3.2, 0.16, 12, 64]} />
          <meshStandardMaterial color="#f5c26b" roughness={0.35} metalness={0.65} />
        </mesh>
      </group>

      {/* Distant Sapphire Moonlit Planet */}
      <mesh ref={planet2Ref} position={[12, 4.8, -20]}>
        <sphereGeometry args={[2.5, 32, 32]} />
        <meshStandardMaterial color="#3b82f6" roughness={0.55} metalness={0.2} emissive="#0f172a" />
      </mesh>

      {/* Slowly drifting celestial astrolabe ring */}
      <mesh ref={astrolabeRef} position={[0, 1.2, -9]}>
        <torusGeometry args={[5.5, 0.02, 12, 96]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} transparent opacity={0.35} />
      </mesh>

      <RithiPortal3D
        id="rithi"
        position={rithiPos}
        scale={portalScale}
        selected={selected}
        onSelect={onSelect}
      />

      <KrithiPortal3D
        id="krithi"
        position={krithiPos}
        scale={portalScale}
        selected={selected}
        onSelect={onSelect}
      />
    </>
  );
};

export const OpeningUniverse: React.FC = () => {
  const { selectUniverse, setStage, isMobile, muted, toggleMute } = useExperienceStore();
  const [selected, setSelected] = useState<UniverseId | null>(null);

  const handleChoosePortal = (id: UniverseId) => {
    if (selected) return;
    setSelected(id);
    selectUniverse(id);
    window.setTimeout(() => {
      setStage('universe');
    }, 980);
  };

  return (
    <section
      className="relative h-[100dvh] w-full overflow-hidden bg-[#050711]"
      onPointerDown={() => soundEngine.unlock()}
    >
      <Canvas
        dpr={isMobile ? [1, 1.6] : [1, 2]}
        camera={{ position: [0, 0.15, isMobile ? 11.4 : 8.8], fov: isMobile ? 52 : 46 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <CosmicEnvironment selected={selected} onSelect={handleChoosePortal} />
      </Canvas>

      {/* Top Subtle Audio + Discreet Creator Admin Link */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-4 sm:px-8">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-300/80">
          Cosmic Gateway
        </span>
        <div className="pointer-events-auto flex items-center gap-2">
          <a
            href="./admin.html"
            title="Creator Admin Studio"
            className="flex h-10 items-center rounded-full border border-white/10 bg-slate-950/55 px-3 font-mono text-[10px] uppercase tracking-widest text-slate-400 backdrop-blur-md transition hover:border-white/30 hover:text-white"
          >
            Admin
          </a>
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              toggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-slate-950/65 text-slate-100 backdrop-blur-md transition hover:border-white/35"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Editorial Cosmic Header Overlay */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: selected ? 0 : 1, y: selected ? -16 : 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none fixed inset-x-0 top-12 z-10 flex flex-col items-center px-4 text-center sm:top-10"
      >
        <h1 className="font-display max-w-4xl text-[clamp(1.42rem,5vw,3.75rem)] font-semibold leading-[1.06] tracking-tight text-slate-50 drop-shadow-[0_6px_28px_rgba(5,7,17,0.85)]">
          TWO SPECIAL PEOPLE.
          <br />
          TWO DIFFERENT WORLDS.
        </h1>
        <p className="mt-2 max-w-xl text-xs text-slate-200/90 sm:mt-3 sm:text-base drop-shadow-[0_2px_12px_rgba(5,7,17,0.9)]">
          Today, the universe has something special for you both.
        </p>
      </motion.div>

      {/* Bottom Portal Guidance */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: selected ? 0 : 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
        className="pointer-events-none fixed inset-x-0 bottom-5 z-10 flex justify-center px-4"
      >
        <p className="rounded-full border border-white/10 bg-[#050711]/70 px-4 py-1.5 text-xs text-slate-300 backdrop-blur-md">
          Tap a glowing portal to step inside her universe
        </p>
      </motion.div>

      {/* Warp Transition Overlay */}
      {selected && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, ease: 'easeIn' }}
          className="pointer-events-none fixed inset-0 z-30"
          style={{
            background:
              selected === 'rithi'
                ? 'radial-gradient(circle at center, rgba(245,194,107,0.45), rgba(168,85,247,0.65), #090412)'
                : 'radial-gradient(circle at center, rgba(45,212,191,0.42), rgba(59,130,246,0.6), #040914)',
          }}
        />
      )}
    </section>
  );
};
