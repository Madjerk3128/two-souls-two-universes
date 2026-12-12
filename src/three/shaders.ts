import * as THREE from 'three';

/**
 * Custom GLSL shader for animated cosmic portal vortices.
 * Distinct shader parameters create Rithi's rose-gold solar vortex
 * vs. Krithi's moonlit teal-lavender water mirror.
 */
export function createPortalShaderMaterial(
  colorInner: string,
  colorOuter: string,
  swirlSpeed: number,
  rippleFreq: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uInner: { value: new THREE.Color(colorInner) },
      uOuter: { value: new THREE.Color(colorOuter) },
      uSpeed: { value: swirlSpeed },
      uFreq: { value: rippleFreq },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHover;
      uniform vec3 uInner;
      uniform vec3 uOuter;
      uniform float uSpeed;
      uniform float uFreq;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float angle = atan(p.y, p.x);

        float spiral = sin(angle * uFreq - uTime * uSpeed + r * 9.0);
        float rings = sin(r * 16.0 - uTime * (uSpeed * 1.4)) * 0.5 + 0.5;
        float core = exp(-r * 2.4);
        float rim = smoothstep(0.98, 0.72, r);

        float energy = clamp(core * 1.25 + (spiral * 0.25 + 0.35) * rings * (1.0 - r * 0.55), 0.0, 1.0);
        vec3 col = mix(uOuter, uInner, clamp(energy + uHover * 0.25, 0.0, 1.0));
        col += vec3(1.0, 0.95, 0.88) * pow(core, 2.2) * (0.6 + uHover * 0.5);

        float alpha = rim * smoothstep(0.05, 0.95, energy + 0.28);
        gl_FragColor = vec4(col, alpha * 0.92);
      }
    `,
  });
}

/**
 * Custom GLSL waterfall shader with animated foam streaks and soft edges.
 */
export function createWaterfallShaderMaterial(
  baseColor: string,
  foamColor: string,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBase: { value: new THREE.Color(baseColor) },
      uFoam: { value: new THREE.Color(foamColor) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(uv.y * 10.0 + uTime * 3.5) * 0.06 * (1.0 - uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uBase;
      uniform vec3 uFoam;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 flowUv = vec2(vUv.x * 6.0, vUv.y * 4.5 + uTime * 1.45);
        float n1 = noise(flowUv);
        float n2 = noise(flowUv * 2.1 + vec2(0.0, uTime * 0.9));
        float streak = smoothstep(0.45, 0.85, n1 * 0.6 + n2 * 0.4);
        float bottomSplash = smoothstep(0.28, 0.0, vUv.y);
        float edgeFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

        vec3 col = mix(uBase, uFoam, clamp(streak * 0.72 + bottomSplash * 0.75, 0.0, 1.0));
        float alpha = edgeFade * (0.58 + streak * 0.3 + bottomSplash * 0.2);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL nebula sky dome shader that shifts hues smoothly with scroll progress.
 */
export function createSkyDomeMaterial(
  topHex: string,
  midHex: string,
  horizonHex: string,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uTop: { value: new THREE.Color(topHex) },
      uMid: { value: new THREE.Color(midHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vWorldDir;

      void main() {
        float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
        float wave = sin(vWorldDir.x * 3.0 + uTime * 0.12) * cos(vWorldDir.z * 3.0 - uTime * 0.09) * 0.06;
        vec3 col = mix(uHorizon, uMid, smoothstep(0.15, 0.58, h + wave));
        col = mix(col, uTop, smoothstep(0.55, 0.96, h));
        col *= 0.92 + 0.12 * sin(uProgress * 6.2831);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
