import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PhotoItem } from '../types/experience';
import { getGlowSpriteTexture } from './proceduralPBR';

/**
 * Soft volumetric light shaft cone (no harsh polygon edges).
 */
export const VolumetricBeam3D: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  radiusTop?: number;
  radiusBottom?: number;
  height?: number;
  color: string;
  opacity?: number;
}> = ({
  position,
  rotation = [0, 0, 0],
  radiusTop = 0.6,
  radiusBottom = 3.2,
  height = 14,
  color,
  opacity = 0.16,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacity },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPos.xyz;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
            vec3 viewDir = normalize(vViewPos);
            float fresnel = pow(abs(dot(normalize(vNormal), viewDir)), 1.6);
            gl_FragColor = vec4(uColor, verticalFade * fresnel * uOpacity);
          }
        `,
      }),
    [color, opacity],
  );

  useEffect(() => () => mat.dispose(), [mat]);

  return (
    <mesh position={position} rotation={rotation} material={mat}>
      <cylinderGeometry args={[radiusTop, radiusBottom, height, 28, 1, true]} />
    </mesh>
  );
};

/**
 * Animated 3D butterflies with flapping left/right wings orbiting a center point.
 */
export const Butterflies3D: React.FC<{
  count: number;
  center: [number, number, number];
  radius: number;
  colors: string[];
}> = ({ count, center, radius, colors }) => {
  const groupRef = useRef<THREE.Group>(null);
  const items = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        angleOffset: (i / count) * Math.PI * 2,
        r: radius * (0.55 + ((i * 37) % 45) / 100),
        yOffset: ((i % 5) - 2) * 0.55,
        speed: 0.32 + (i % 4) * 0.09,
        flapSpeed: 8 + (i % 3) * 2.5,
        color: colors[i % colors.length],
        scale: 0.16 + (i % 3) * 0.05,
      })),
    [count, radius, colors],
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((child, idx) => {
      const cfg = items[idx];
      if (!cfg) return;
      const a = cfg.angleOffset + t * cfg.speed;
      child.position.set(
        center[0] + Math.cos(a) * cfg.r,
        center[1] + cfg.yOffset + Math.sin(t * 1.6 + idx) * 0.35,
        center[2] + Math.sin(a) * cfg.r,
      );
      child.rotation.y = -a + Math.PI * 0.5;
      const flap = Math.sin(t * cfg.flapSpeed + idx) * 0.72;
      const leftWing = child.children[0];
      const rightWing = child.children[1];
      if (leftWing) leftWing.rotation.z = flap;
      if (rightWing) rightWing.rotation.z = -flap;
    });
  });

  return (
    <group ref={groupRef}>
      {items.map((cfg, i) => (
        <group key={i} scale={cfg.scale}>
          <mesh position={[-0.45, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.55, 6]} />
            <meshStandardMaterial
              color={cfg.color}
              emissive={cfg.color}
              emissiveIntensity={0.65}
              side={THREE.DoubleSide}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0.45, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.55, 6]} />
            <meshStandardMaterial
              color={cfg.color}
              emissive={cfg.color}
              emissiveIntensity={0.65}
              side={THREE.DoubleSide}
              roughness={0.3}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Scroll-driven blooming 3D flower whose petals open smoothly with scroll progress.
 */
export const BloomingFlower3D: React.FC<{
  position: [number, number, number];
  petalColor: string;
  coreColor: string;
  scale?: number;
  scrollRef: React.MutableRefObject<number>;
  bloomStart: number;
  bloomEnd: number;
}> = ({ position, petalColor, coreColor, scale = 1, scrollRef, bloomStart, bloomEnd }) => {
  const petalsRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!petalsRef.current) return;
    const raw = (scrollRef.current - bloomStart) / Math.max(0.01, bloomEnd - bloomStart);
    const bloom = THREE.MathUtils.clamp(raw, 0.25, 1);
    petalsRef.current.children.forEach((petal) => {
      const targetTilt = THREE.MathUtils.lerp(0.28, 1.15, bloom);
      petal.rotation.x = THREE.MathUtils.lerp(petal.rotation.x, targetTilt, 0.08);
    });
  });

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[0.04, 0.055, 0.7, 8]} />
        <meshStandardMaterial color="#1f6f54" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color={coreColor} emissive={coreColor} emissiveIntensity={0.85} />
      </mesh>
      <group ref={petalsRef}>
        {Array.from({ length: 8 }).map((_, i) => {
          const ang = (i / 8) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, ang, 0]}>
              <mesh position={[0, 0.16, 0.15]} scale={[0.55, 1, 0.35]}>
                <sphereGeometry args={[0.2, 10, 10]} />
                <meshStandardMaterial
                  color={petalColor}
                  emissive={petalColor}
                  emissiveIntensity={0.28}
                  roughness={0.32}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

/**
 * Rotating 3D Memory Cube displaying up to 6 photos across its faces with aspect-fitted canvas textures.
 */
export const MemoryCube3D: React.FC<{
  photos: PhotoItem[];
  position: [number, number, number];
  size?: number;
  borderColor?: string;
  onSelect?: (photo: PhotoItem) => void;
}> = ({ photos, position, size = 1.6, borderColor = '#f5c26b', onSelect }) => {
  const cubeRef = useRef<THREE.Mesh>(null);
  const [materials, setMaterials] = useState<THREE.MeshStandardMaterial[]>([]);

  useEffect(() => {
    let alive = true;
    const mats: THREE.MeshStandardMaterial[] = [];
    const textures: THREE.Texture[] = [];

    for (let i = 0; i < 6; i++) {
      const photo = photos[i % photos.length];
      const mat = new THREE.MeshStandardMaterial({
        color: '#221b35',
        roughness: 0.55,
        metalness: 0.05,
      });
      if (photo) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (!alive) return;
          const canvas = document.createElement('canvas');
          canvas.width = 512;
          canvas.height = 512;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#120d1f';
            ctx.fillRect(0, 0, 512, 512);
            const pad = 26;
            const box = 512 - pad * 2;
            const ratio = img.width / img.height;
            const drawW = ratio >= 1 ? box : box * ratio;
            const drawH = ratio >= 1 ? box / ratio : box;
            ctx.drawImage(img, (512 - drawW) / 2, (512 - drawH) / 2, drawW, drawH);
            ctx.strokeStyle = borderColor;
            ctx.lineWidth = 10;
            ctx.strokeRect(10, 10, 492, 492);
            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            textures.push(tex);
            mat.map = tex;
            mat.emissiveMap = tex;
            mat.emissive.set('#ffffff');
            mat.emissiveIntensity = 0.28;
            mat.color.set('#ffffff');
            mat.needsUpdate = true;
          }
        };
        img.src = photo.dataUrl;
      }
      mats.push(mat);
    }
    setMaterials(mats);

    return () => {
      alive = false;
      textures.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    };
  }, [photos, borderColor]);

  useFrame(({ clock }, delta) => {
    if (!cubeRef.current) return;
    cubeRef.current.rotation.y += delta * 0.34;
    cubeRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.5) * 0.2;
    cubeRef.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 1.1) * 0.14;
  });

  return (
    <mesh
      ref={cubeRef}
      position={position}
      material={materials}
      onClick={(e) => {
        if (!onSelect || photos.length === 0) return;
        e.stopPropagation();
        onSelect(photos[0]);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <boxGeometry args={[size, size, size]} />
    </mesh>
  );
};

/**
 * Perimeter floating 3D balloons arranged cleanly to the left, right, and behind the cake
 * so no balloon ever blocks the front view of the birthday cake.
 */
export const Balloons3D: React.FC<{
  center: [number, number, number];
  colors: string[];
  count?: number;
}> = ({ center, colors, count = 12 }) => {
  const groupRef = useRef<THREE.Group>(null);
  const balloons = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => {
        // Fan behind and to the sides (-145deg to +145deg around back -Z) leaving front +Z camera lane open
        const frac = count > 1 ? i / (count - 1) : 0.5;
        const ang = -Math.PI * 0.85 + frac * Math.PI * 1.7;
        const r = 5.4 + (i % 3) * 1.15;
        return {
          x: Math.sin(ang) * r,
          y: 2.3 + (i % 4) * 0.75,
          z: -Math.cos(ang) * r - 1.2,
          color: colors[i % colors.length],
          speed: 0.65 + (i % 3) * 0.22,
          phase: i * 0.9,
        };
      }),
    [count, colors],
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((child, idx) => {
      const b = balloons[idx];
      if (!b) return;
      child.position.y = b.y + Math.sin(t * b.speed + b.phase) * 0.35;
      child.rotation.z = Math.sin(t * 0.8 + b.phase) * 0.08;
    });
  });

  return (
    <group ref={groupRef} position={center}>
      {balloons.map((b, i) => (
        <group key={i} position={[b.x, b.y, b.z]}>
          <mesh scale={[0.92, 1.18, 0.92]}>
            <sphereGeometry args={[0.42, 20, 20]} />
            <meshPhysicalMaterial
              color={b.color}
              roughness={0.14}
              metalness={0.12}
              clearcoat={0.9}
              clearcoatRoughness={0.1}
            />
          </mesh>
          <mesh position={[0, -0.95, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 1.05, 6]} />
            <meshBasicMaterial color="#e2e8f0" transparent opacity={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Soft circular radial bokeh fireworks (never square pixels).
 */
export const Fireworks3D: React.FC<{
  center: [number, number, number];
  palette: string[];
  active: boolean;
  count?: number;
}> = ({ center, palette, active, count = 180 }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const glowTex = useMemo(() => getGlowSpriteTexture(), []);

  const { positions, velocities, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const burstGroup = i % 3;
      const originX = (burstGroup - 1) * 5.0;
      const originY = 5.4 + (burstGroup % 2) * 1.6;
      const originZ = -4.5 + burstGroup * 1.4;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 1.8 + Math.random() * 2.4;

      pos[i * 3] = originX;
      pos[i * 3 + 1] = originY;
      pos[i * 3 + 2] = originZ;

      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      vel[i * 3 + 1] = Math.cos(phi) * speed;
      vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      c.set(palette[i % palette.length]);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, velocities: vel, colors: col };
  }, [count, palette]);

  useFrame(({ clock }) => {
    if (!pointsRef.current || !active) return;
    const t = clock.getElapsedTime();
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const burstGroup = i % 3;
      const cycle = (t * 0.52 + burstGroup * 0.33) % 1;
      const originX = (burstGroup - 1) * 5.0;
      const originY = 5.4 + (burstGroup % 2) * 1.6;
      const originZ = -4.5 + burstGroup * 1.4;

      arr[i * 3] = originX + velocities[i * 3] * cycle * 1.7;
      arr[i * 3 + 1] = originY + velocities[i * 3 + 1] * cycle * 1.7 - cycle * cycle * 1.3;
      arr[i * 3 + 2] = originZ + velocities[i * 3 + 2] * cycle * 1.7;
    }
    attr.needsUpdate = true;
  });

  if (!active) return null;

  return (
    <points ref={pointsRef} position={center}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={glowTex}
        size={0.42}
        vertexColors
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};
