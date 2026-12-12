import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { PhotoItem, UniverseContent, UniverseId } from '../types/experience';

// Exact shared Firebase + Cloudinary credentials used by Secret Garden
export const firebaseConfig = {
  apiKey: 'AIzaSyCe7TOSEd1h9-jltHaEtwLMlOR9FAqyHo4',
  authDomain: 'secret-garden-birthday.firebaseapp.com',
  projectId: 'secret-garden-birthday',
  storageBucket: 'secret-garden-birthday.firebasestorage.app',
  messagingSenderId: '636780280359',
  appId: '1:636780280359:web:f498c9b7f08ebb3e862c02',
};

export const CLOUDINARY_CLOUD = 'asddty0u';
export const CLOUDINARY_PRESET = 'secret-garden';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const DOC_IDS: Record<UniverseId, string> = {
  rithi: 'two-souls-rithi',
  krithi: 'two-souls-krithi',
};

const LOCAL_KEY_PREFIX = 'two-souls-synced-content-v2:';

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function loginAdmin(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function logoutAdmin(): Promise<void> {
  await signOut(auth);
}

export function loadLocalUniverseContent(universe: UniverseId): Partial<UniverseContent> | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_KEY_PREFIX}${universe}`);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<UniverseContent>;
  } catch {
    return null;
  }
}

export function saveLocalUniverseContent(
  universe: UniverseId,
  content: UniverseContent,
): void {
  try {
    localStorage.setItem(`${LOCAL_KEY_PREFIX}${universe}`, JSON.stringify(content));
    window.dispatchEvent(
      new CustomEvent('two-souls-sync', { detail: { universe, content } }),
    );
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchUniverseFromFirestore(
  universe: UniverseId,
): Promise<Partial<UniverseContent> | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', DOC_IDS[universe]));
    if (!snap.exists()) return null;
    return snap.data() as Partial<UniverseContent>;
  } catch {
    return null;
  }
}

export function subscribeUniverseFirestore(
  universe: UniverseId,
  onUpdate: (data: Partial<UniverseContent>) => void,
): () => void {
  return onSnapshot(
    doc(db, 'settings', DOC_IDS[universe]),
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as Partial<UniverseContent>);
      }
    },
    () => {
      // keep cached/default values if offline
    },
  );
}

export async function saveUniverseToFirestore(
  universe: UniverseId,
  content: UniverseContent,
): Promise<void> {
  saveLocalUniverseContent(universe, content);
  await setDoc(
    doc(db, 'settings', DOC_IDS[universe]),
    {
      ...content,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

function uploadViaXhr<T>(
  endpoint: string,
  file: File,
  folder: string,
  onProgress?: (pct: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', CLOUDINARY_PRESET);
    form.append('folder', folder);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
          resolve(data as T);
        } else {
          reject(
            new Error(
              (data?.error && data.error.message) || `Cloudinary upload failed (${xhr.status})`,
            ),
          );
        }
      } catch {
        reject(new Error('Invalid response from Cloudinary'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading to Cloudinary'));
    xhr.send(form);
  });
}

export async function uploadImageToCloudinary(
  file: File,
  caption = 'Some moments become memories forever.',
  onProgress?: (pct: number) => void,
): Promise<PhotoItem> {
  const info = await uploadViaXhr<{
    secure_url: string;
    width: number;
    height: number;
    original_filename?: string;
  }>(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`,
    file,
    'two-souls-photos',
    onProgress,
  );

  const w = info.width || 1200;
  const h = info.height || 900;

  return {
    id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name || info.original_filename || 'memory.jpg',
    dataUrl: info.secure_url,
    width: w,
    height: h,
    aspectRatio: w / Math.max(1, h),
    caption,
  };
}

export async function uploadAudioToCloudinary(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<{ url: string; name: string }> {
  const info = await uploadViaXhr<{
    secure_url: string;
    original_filename?: string;
    format?: string;
  }>(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/video/upload`,
    file,
    'two-souls-audio',
    onProgress,
  );

  return {
    url: info.secure_url,
    name: file.name || `${info.original_filename || 'song'}.${info.format || 'mp3'}`,
  };
}

interface CloudinaryWidgetResult {
  event: string;
  info?: {
    secure_url: string;
    width?: number;
    height?: number;
    original_filename?: string;
    format?: string;
  };
}

declare global {
  interface Window {
    cloudinary?: {
      createUploadWidget: (
        options: Record<string, unknown>,
        cb: (error: Error | null, result: CloudinaryWidgetResult) => void,
      ) => { open: () => void; close: () => void };
    };
  }
}

/**
 * Opens Secret Garden's Cloudinary Upload Widget (`asddty0u / secret-garden`) directly inside Admin Studio.
 */
export function openSecretGardenCloudinaryWidget(
  resourceType: 'image' | 'video',
  multiple: boolean,
  onUploaded: (info: NonNullable<CloudinaryWidgetResult['info']>) => void,
  onError: (msg: string) => void,
): void {
  if (!window.cloudinary) {
    onError('Cloudinary widget script is still loading — please use direct file upload or try again in a second.');
    return;
  }

  const widget = window.cloudinary.createUploadWidget(
    {
      cloudName: CLOUDINARY_CLOUD,
      uploadPreset: CLOUDINARY_PRESET,
      resourceType,
      folder: resourceType === 'image' ? 'two-souls-photos' : 'two-souls-audio',
      multiple,
      maxFiles: multiple ? 20 : 1,
      clientAllowedFormats:
        resourceType === 'image'
          ? ['jpg', 'jpeg', 'png', 'webp']
          : ['mp3', 'wav', 'ogg', 'm4a', 'aac'],
      maxFileSize: resourceType === 'image' ? 12000000 : 50000000,
      singleUploadAutoClose: !multiple,
      styles: {
        palette: {
          window: '#130914',
          windowBorder: '#5a2a40',
          tabIcon: '#f472b6',
          menuIcons: '#f472b6',
          textDark: '#ffffff',
          textLight: '#ffffff',
          link: '#f5c26b',
          action: '#a855f7',
          inactiveTabIcon: '#7a5a6a',
          error: '#fb7185',
          inProgress: '#f472b6',
          complete: '#34d399',
          sourceBg: '#1a0a18',
        },
      },
    },
    (error, result) => {
      if (error) {
        onError(error.message || 'Cloudinary widget upload failed');
        return;
      }
      if (result.event === 'success' && result.info?.secure_url) {
        onUploaded(result.info);
      }
    },
  );
  widget.open();
}

export async function probeImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () =>
      resolve({ width: img.naturalWidth || 1200, height: img.naturalHeight || 900 });
    img.onerror = () => resolve({ width: 1200, height: 900 });
    img.src = url;
  });
}
