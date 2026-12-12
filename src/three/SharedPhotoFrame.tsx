import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PhotoItem } from '../types/experience';

interface SharedPhotoFrameProps {
  photo: PhotoItem;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  frameColor?: string;
  accentColor?: string;
  floatSpeed?: number;
  floatPhase?: number;
  onSelect?: (photo: PhotoItem) => void;
}

/**
 * Aspect-ratio-preserving 3D framed photograph.
 * Loads photo.dataUrl directly into a WebGL texture with linear filtering and sRGB color space,
 * never stretching or cropping faces.
 */
export const SharedPhotoFrame: React.FC<SharedPhotoFrameProps> = ({
  photo,
  position,
  rotation = [0, 0, 0],
  scale = 1,
  frameColor = '#f5c26b',
  accentColor = '#f472b6',
  floatSpeed = 0.8,
  floatPhase = 0,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let disposed = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const tex = new THREE.Texture(img);
    img.onload = () => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      setTexture(tex);
    };
    img.src = photo.dataUrl;
    return () => {
      disposed = true;
      tex.dispose();
    };
  }, [photo.dataUrl]);

  const { planeW, planeH } = useMemo(() => {
    const ratio = Math.max(0.55, Math.min(1.85, photo.aspectRatio || 1.33));
    const baseHeight = 1.65;
    if (ratio >= 1) {
      return { planeW: baseHeight * ratio * 0.86, planeH: baseHeight * 0.86 };
    }
    return { planeW: baseHeight * ratio, planeH: baseHeight };
  }, [photo.aspectRatio]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.y = position[1] + Math.sin(t * floatSpeed + floatPhase) * 0.14;
    const targetScale = hovered ? scale * 1.07 : scale;
    groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
  });

  const border = 0.12;

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        if (!onSelect) return;
        e.stopPropagation();
        onSelect(photo);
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
      {/* Ornate outer metallic frame */}
      <mesh castShadow receiveShadow position={[0, 0, -0.05]}>
        <boxGeometry args={[planeW + border * 2.2, planeH + border * 2.2, 0.08]} />
        <meshStandardMaterial
          color={frameColor}
          metalness={0.78}
          roughness={0.24}
          emissive={hovered ? accentColor : '#000000'}
          emissiveIntensity={hovered ? 0.25 : 0}
        />
      </mesh>

      {/* Recessed mat board */}
      <mesh position={[0, 0, -0.005]}>
        <boxGeometry args={[planeW + 0.08, planeH + 0.08, 0.03]} />
        <meshStandardMaterial color="#161422" roughness={0.65} metalness={0.1} />
      </mesh>

      {/* Photo surface */}
      <mesh position={[0, 0, 0.015]}>
        <planeGeometry args={[planeW, planeH]} />
        {texture ? (
          <meshStandardMaterial
            key={texture.uuid}
            map={texture}
            emissiveMap={texture}
            emissive="#ffffff"
            emissiveIntensity={0.32}
            roughness={0.88}
            metalness={0.0}
          />
        ) : (
          <meshStandardMaterial key="loading" color="#1e1b2e" roughness={0.6} />
        )}
      </mesh>
    </group>
  );
};
