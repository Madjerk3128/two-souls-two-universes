import * as THREE from 'three';

function hash2(x: number, y: number, seed = 101): number {
  let n =
    Math.imul(x, 374761393) +
    Math.imul(y, 668265263) +
    Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * smoothNoise(u * freq, v * freq, freq, seed + i * 37);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function makeCanvas(width: number, height = width): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function heightToNormal(heights: Float32Array, size: number, strength = 2.2): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;

      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;

      let nx = -dx;
      let ny = -dy;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const i = (y * size + x) * 4;
      data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function tuneTex(tex: THREE.Texture, repeatX = 1, repeatY = 1, srgb = false): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export interface PbrTextureSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap?: THREE.Texture;
}

const marbleCache: Record<string, PbrTextureSet> = {};
export function getMarbleTextures(variant: 'rose' | 'moon'): PbrTextureSet {
  if (marbleCache[variant]) return marbleCache[variant];
  const size = 256;
  const [cCanvas, cCtx] = makeCanvas(size);
  const [rCanvas, rCtx] = makeCanvas(size);
  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n = fbm(u, v, 5, 4, variant === 'rose' ? 41 : 83);
      const vein = Math.pow(1 - Math.abs(Math.sin((u * 3.5 + v * 2.2 + n * 1.9) * Math.PI)), 6);
      heights[y * size + x] = 0.65 + n * 0.25 - vein * 0.15;

      const idx = (y * size + x) * 4;
      if (variant === 'rose') {
        cImg.data[idx] = Math.round(78 + n * 48 + vein * 115);
        cImg.data[idx + 1] = Math.round(44 + n * 34 + vein * 82);
        cImg.data[idx + 2] = Math.round(88 + n * 52 + vein * 72);
      } else {
        cImg.data[idx] = Math.round(28 + n * 28 + vein * 95);
        cImg.data[idx + 1] = Math.round(52 + n * 44 + vein * 130);
        cImg.data[idx + 2] = Math.round(86 + n * 58 + vein * 125);
      }
      cImg.data[idx + 3] = 255;

      const rough = Math.round(52 + (1 - n) * 45 + vein * 30);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  marbleCache[variant] = {
    map: tuneTex(new THREE.CanvasTexture(cCanvas), 2, 2, true),
    normalMap: tuneTex(heightToNormal(heights, size, 1.5), 2, 2, false),
    roughnessMap: tuneTex(new THREE.CanvasTexture(rCanvas), 2, 2, false),
  };
  return marbleCache[variant];
}

let barkCache: PbrTextureSet | null = null;
export function getBarkTextures(): PbrTextureSet {
  if (barkCache) return barkCache;
  const size = 256;
  const [cCanvas, cCtx] = makeCanvas(size);
  const cImg = cCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const ridge = Math.sin((u * 18 + fbm(u, v, 6, 3, 21) * 3.5) * Math.PI * 2) * 0.5 + 0.5;
      const grain = fbm(u * 2, v * 4, 8, 3, 67);
      const h = ridge * 0.65 + grain * 0.35;
      heights[y * size + x] = h;

      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(42 + h * 46);
      cImg.data[idx + 1] = Math.round(58 + h * 54);
      cImg.data[idx + 2] = Math.round(78 + h * 62);
      cImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);

  barkCache = {
    map: tuneTex(new THREE.CanvasTexture(cCanvas), 2, 3, true),
    normalMap: tuneTex(heightToNormal(heights, size, 2.8), 2, 3, false),
  };
  return barkCache;
}

let frostingCache: PbrTextureSet | null = null;
export function getFrostingTextures(): PbrTextureSet {
  if (frostingCache) return frostingCache;
  const size = 256;
  const [cCanvas, cCtx] = makeCanvas(size);
  const cImg = cCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const swirl = Math.sin((v * 14 + fbm(u, v, 4, 3, 12) * 2.5) * Math.PI * 2) * 0.5 + 0.5;
      const h = 0.6 + swirl * 0.4;
      heights[y * size + x] = h;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(238 + h * 17);
      cImg.data[idx + 1] = Math.round(226 + h * 24);
      cImg.data[idx + 2] = Math.round(236 + h * 19);
      cImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);

  frostingCache = {
    map: tuneTex(new THREE.CanvasTexture(cCanvas), 3, 2, true),
    normalMap: tuneTex(heightToNormal(heights, size, 1.8), 3, 2, false),
  };
  return frostingCache;
}

export function createCakePlaqueTexture(
  text: string,
  bgHex: string,
  borderHex: string,
  inkHex: string,
): THREE.Texture {
  const [canvas, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = inkHex;
  ctx.font = '600 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 26), 256, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

let glowSpriteCache: THREE.Texture | null = null;
/**
 * Soft circular radial bokeh texture so particles never render as harsh square dots.
 */
export function getGlowSpriteTexture(): THREE.Texture {
  if (glowSpriteCache) return glowSpriteCache;
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  glowSpriteCache = new THREE.CanvasTexture(canvas);
  glowSpriteCache.colorSpace = THREE.SRGBColorSpace;
  glowSpriteCache.needsUpdate = true;
  return glowSpriteCache;
}
