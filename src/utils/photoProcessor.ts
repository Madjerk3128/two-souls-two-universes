import { PhotoItem, UniverseId } from '../types/experience';

const DB_NAME = 'two-souls-local-memories';
const STORE_NAME = 'photos';
const DB_VERSION = 1;

export const DEFAULT_CAPTIONS = [
  'Some moments become memories forever.',
  'Every picture has a little story.',
  'These moments are worth keeping.',
  'Some memories never get old.',
  'Little pieces of joy, held in time.',
  'Bright days worth returning to.',
];

const SUPPORTED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export function isSupportedImageFile(file: File): boolean {
  if (SUPPORTED_TYPES.has(file.type.toLowerCase())) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name);
}

/**
 * Processes an uploaded photo 100% locally in-browser without sending it anywhere.
 * Preserves exact natural aspect ratio and faces (no cropping or face-altering filters),
 * while resizing oversized phone camera images to <= 1600px for smooth mobile WebGL textures.
 */
export async function processPhotoLocally(
  file: File,
  index: number,
): Promise<PhotoItem> {
  if (!isSupportedImageFile(file)) {
    throw new Error(`Unsupported format for "${file.name}". Please use JPG, JPEG, PNG, or WEBP.`);
  }

  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const origW = bitmap.width;
    const origH = bitmap.height;
    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(origW, origH));
    const targetW = Math.max(1, Math.round(origW * scale));
    const targetH = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);

    // Keep PNG transparency if PNG, otherwise high-quality JPEG
    const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(mime, 0.9);

    return {
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      dataUrl,
      width: targetW,
      height: targetH,
      aspectRatio: targetW / targetH,
      caption: DEFAULT_CAPTIONS[index % DEFAULT_CAPTIONS.length],
    };
  } finally {
    bitmap.close();
  }
}

/**
 * Generates artistic celestial placeholder frames when the user chooses
 * "Continue without photos" so 3D frames remain richly populated without inventing fake memories.
 */
export function createCelestialPlaceholders(universe: UniverseId): PhotoItem[] {
  const configs =
    universe === 'rithi'
      ? [
          { title: 'Starlight Dawn', bg: ['#1f0b24', '#6d1d5f', '#f5c26b'], ratio: 4 / 3 },
          { title: 'Rose Nebula', bg: ['#2c0e37', '#be185d', '#fbcfe8'], ratio: 3 / 4 },
          { title: 'Golden Horizon', bg: ['#1e102e', '#7c3aed', '#fde68a'], ratio: 1 },
          { title: 'Sky Sanctuary', bg: ['#190b28', '#9d174d', '#f9a8d4'], ratio: 4 / 3 },
        ]
      : [
          { title: 'Moonlit Lake', bg: ['#061426', '#0f766e', '#7dd3fc'], ratio: 4 / 3 },
          { title: 'Silver Grove', bg: ['#0c1230', '#4c1d95', '#a5f3fc'], ratio: 3 / 4 },
          { title: 'Aurora Whisper', bg: ['#071928', '#0d9488', '#c4b5fd'], ratio: 1 },
          { title: 'Starry Canopy', bg: ['#091529', '#1d4ed8', '#99f6e4'], ratio: 4 / 3 },
        ];

  return configs.map((cfg, idx) => {
    const w = cfg.ratio >= 1 ? 800 : 600;
    const h = Math.round(w / cfg.ratio);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, cfg.bg[0]);
      grad.addColorStop(0.55, cfg.bg[1]);
      grad.addColorStop(1, cfg.bg[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft starlight bokeh circles
      for (let i = 0; i < 28; i++) {
        const sx = ((i * 197) % w);
        const sy = ((i * 263) % h);
        const sr = 3 + (i % 7) * 5;
        ctx.fillStyle = `rgba(255,255,255,${0.06 + (i % 5) * 0.03})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle inner frame & title
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, w - 48, h - 48);

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '600 32px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(cfg.title, w / 2, h / 2);

      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = '500 16px sans-serif';
      ctx.fillText('Add your own photos anytime', w / 2, h / 2 + 38);
    }

    return {
      id: `placeholder-${universe}-${idx}`,
      name: `${cfg.title}.png`,
      dataUrl: canvas.toDataURL('image/png'),
      width: w,
      height: h,
      aspectRatio: w / h,
      caption: DEFAULT_CAPTIONS[idx % DEFAULT_CAPTIONS.length],
      isPlaceholder: true,
    };
  });
}

function openPhotoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePhotosLocally(
  universe: UniverseId,
  photos: PhotoItem[],
): Promise<void> {
  try {
    const db = await openPhotoDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(
        photos.filter((p) => !p.isPlaceholder),
        universe,
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful fallback if private browsing disables IndexedDB
  }
}

export async function loadPhotosLocally(
  universe: UniverseId,
): Promise<PhotoItem[]> {
  try {
    const db = await openPhotoDB();
    const items = await new Promise<PhotoItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(universe);
      req.onsuccess = () => resolve((req.result as PhotoItem[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items;
  } catch {
    return [];
  }
}
