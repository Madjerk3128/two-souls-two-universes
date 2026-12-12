import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createCakePlaqueTexture, getFrostingTextures } from './proceduralPBR';

interface SculptedCake3DProps {
  position: [number, number, number];
  scale?: number;
  variant: 'rithi' | 'krithi';
  plaqueText: string;
  candlesLit: boolean;
  onToggleCandles: () => void;
}

/**
 * Hand-crafted multi-tiered patisserie celebration cake with swirled buttercream,
 * ganache drips, piped pearl rosettes, glazed berries, curved fondant plaque, and interactive candles.
 */
export const SculptedCake3D: React.FC<SculptedCake3DProps> = ({
  position,
  scale = 1,
  variant,
  plaqueText,
  candlesLit,
  onToggleCandles,
}) => {
  const flamesRef = useRef<THREE.Group>(null);
  const frosting = useMemo(() => getFrostingTextures(), []);

  const isRithi = variant === 'rithi';
  const tierColors = isRithi
    ? ['#fff1f6', '#fbcfe8', '#f9a8d4']
    : ['#eff8ff', '#bae6fd', '#ddd6fe'];
  const dripColor = isRithi ? '#581c3a' : '#1e1b4b';
  const trimColor = isRithi ? '#f5c26b' : '#7dd3fc';
  const berryColor = isRithi ? '#e11d48' : '#2dd4bf';
  const flameColor = isRithi ? '#fde047' : '#a5f3fc';

  const plaqueTex = useMemo(
    () =>
      createCakePlaqueTexture(
        plaqueText || (isRithi ? 'Happy Birthday Rithi' : 'Happy Birthday Krithi'),
        isRithi ? '#fff7fb' : '#f0f9ff',
        trimColor,
        isRithi ? '#831843' : '#1e3a8a',
      ),
    [plaqueText, isRithi, trimColor],
  );

  useEffect(() => () => plaqueTex.dispose(), [plaqueTex]);

  useFrame(({ clock }) => {
    if (!flamesRef.current || !candlesLit) return;
    const t = clock.getElapsedTime();
    flamesRef.current.children.forEach((flame, idx) => {
      const s = 0.85 + Math.sin(t * 14 + idx * 1.9) * 0.2;
      flame.scale.set(0.95, s * 1.3, 0.95);
    });
  });

  return (
    <group
      position={position}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        onToggleCandles();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Porcelain & Gilded Pedestal Stand */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.65, 0.82, 0.16, 32]} />
        <meshStandardMaterial color={trimColor} metalness={0.82} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.3, 0.38, 24]} />
        <meshStandardMaterial color={trimColor} metalness={0.82} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.65, 1.54, 0.1, 42]} />
        <meshStandardMaterial color="#fff9f4" roughness={0.18} metalness={0.08} />
      </mesh>

      {/* Tier 1 (Bottom) */}
      <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.28, 1.32, 0.74, 42]} />
        <meshStandardMaterial
          map={frosting.map}
          normalMap={frosting.normalMap}
          color={tierColors[0]}
          roughness={0.5}
        />
      </mesh>

      {/* Piped Rosette Pearl Rim 1 */}
      {Array.from({ length: 20 }).map((_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return (
          <mesh key={`p1-${i}`} position={[Math.cos(a) * 1.3, 0.65, Math.sin(a) * 1.3]}>
            <sphereGeometry args={[0.08, 10, 10]} />
            <meshStandardMaterial color={i % 2 === 0 ? trimColor : '#ffffff'} roughness={0.35} />
          </mesh>
        );
      })}

      {/* Tier 2 (Middle) */}
      <mesh position={[0, 1.62, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.92, 0.96, 0.58, 36]} />
        <meshStandardMaterial
          map={frosting.map}
          normalMap={frosting.normalMap}
          color={tierColors[1]}
          roughness={0.48}
        />
      </mesh>

      {/* Piped Rosette Pearl Rim 2 */}
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <mesh key={`p2-${i}`} position={[Math.cos(a) * 0.95, 1.36, Math.sin(a) * 0.95]}>
            <sphereGeometry args={[0.068, 10, 10]} />
            <meshStandardMaterial color={i % 2 === 0 ? trimColor : '#ffffff'} roughness={0.35} />
          </mesh>
        );
      })}

      {/* Tier 3 (Top) */}
      <mesh position={[0, 2.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.58, 0.62, 0.5, 32]} />
        <meshStandardMaterial
          map={frosting.map}
          normalMap={frosting.normalMap}
          color={tierColors[2]}
          roughness={0.45}
        />
      </mesh>

      {/* Glossy Ganache Cap + Drips on Top Tier */}
      <mesh position={[0, 2.41, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.06, 32]} />
        <meshStandardMaterial color={dripColor} roughness={0.16} metalness={0.15} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const dripLen = 0.14 + (i % 3) * 0.07;
        return (
          <mesh
            key={`drip-${i}`}
            position={[Math.cos(a) * 0.59, 2.38 - dripLen * 0.5, Math.sin(a) * 0.59]}
          >
            <capsuleGeometry args={[0.04, dripLen, 6, 10]} />
            <meshStandardMaterial color={dripColor} roughness={0.18} />
          </mesh>
        );
      })}

      {/* Glazed Berries / Sugar Crystals Crown */}
      {Array.from({ length: 7 }).map((_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return (
          <mesh
            key={`berry-${i}`}
            position={[Math.cos(a) * 0.4, 2.5, Math.sin(a) * 0.4]}
            scale={[0.85, 1.15, 0.85]}
          >
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshPhysicalMaterial
              color={berryColor}
              roughness={0.18}
              clearcoat={0.9}
              emissive={berryColor}
              emissiveIntensity={0.22}
            />
          </mesh>
        );
      })}

      {/* Curved Fondant Plaque Facing Camera (+Z) */}
      <mesh position={[0, 0.98, 0]} rotation={[0, -0.45, 0]}>
        <cylinderGeometry args={[1.33, 1.33, 0.42, 28, 1, true, 0, 0.9]} />
        <meshStandardMaterial
          map={plaqueTex}
          emissive="#ffffff"
          emissiveMap={plaqueTex}
          emissiveIntensity={0.22}
          roughness={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 5 Birthday Candles + Flames */}
      {[-0.22, -0.11, 0, 0.11, 0.22].map((cx, idx) => (
        <mesh key={`c-${idx}`} position={[cx, 2.6, (idx % 2 === 0 ? 0.06 : -0.06)]}>
          <cylinderGeometry args={[0.032, 0.032, 0.36, 12]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#fde68a' : '#fbcfe8'} roughness={0.35} />
        </mesh>
      ))}
      <group ref={flamesRef}>
        {[-0.22, -0.11, 0, 0.11, 0.22].map((cx, idx) => (
          <mesh
            key={`f-${idx}`}
            position={[cx, 2.86, (idx % 2 === 0 ? 0.06 : -0.06)]}
            visible={candlesLit}
          >
            <coneGeometry args={[0.038, 0.12, 10]} />
            <meshBasicMaterial color={flameColor} />
          </mesh>
        ))}
      </group>
      {candlesLit && <pointLight position={[0, 3.25, 0.2]} color={flameColor} intensity={5.5} distance={10} />}
    </group>
  );
};
