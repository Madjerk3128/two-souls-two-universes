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

// Shared Firebase project (matches Secret Garden public + admin sync architecture)
export const firebaseConfig = {
  apiKey: 'AIzaSyCe7TOSEd1h9-jltHaEtwLMlOR9FAqyHo4',
  authDomain: 'secret-garden-birthday.firebaseapp.com',
  projectId: 'secret-garden-birthday',
  storageBucket: 'secret-garden-birthday.firebasestorage.app',
  messagingSenderId: '636780280359',
  appId: '1:636780280359:web:f498c9b7f08ebb3e862c02',
};

const CLOUDINARY_CLOUD = 'asddty0u';
const CLOUDINARY_PRESET = 'secret-garden';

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

/**
 * Loads universe content from local cache first, then Firestore `settings/{docId}`
 */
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
    // Ignore localStorage quota exceeded when large local fallback blobs exist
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
        const data = snap.data() as Partial<UniverseContent>;
        onUpdate(data);
      }
    },
    () => {
      // Silently ignore offline/permission hiccups and rely on cached/default content
    },
  );
}

export async function saveUniverseToFirestore(
  universe: UniverseId,
  content: UniverseContent,
): Promise<void> {
  // Always persist locally for instant cross-tab / offline preview
  saveLocalUniverseContent(universe, content);
  const payload = {
    ...content,
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'settings', DOC_IDS[universe]), payload, { merge: true });
}

/**
 * Direct Cloudinary upload for images using Secret Garden's unsigned preset (`asddty0u / secret-garden`),
 * preserving original aspect ratios and returning secure_url + dimensions.
 */
export async function uploadImageToCloudinary(
  file: File,
  caption = 'Some moments become memories forever.',
): Promise<PhotoItem> {
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', CLOUDINARY_PRESET);
  form.append('folder', 'two-souls-photos');

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`,
    { method: 'POST', body: form },
  );

  if (!res.ok) {
    throw new Error(`Cloudinary image upload failed (${res.status})`);
  }

  const info = (await res.json()) as {
    secure_url: string;
    width: number;
    height: number;
    original_filename?: string;
  };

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

/**
 * Direct Cloudinary upload for audio songs (MP3, WAV, M4A, OGG).
 * Cloudinary accepts audio files under the `video` resource endpoint.
 */
export async function uploadAudioToCloudinary(
  file: File,
): Promise<{ url: string; name: string }> {
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', CLOUDINARY_PRESET);
  form.append('folder', 'two-souls-audio');

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/video/upload`,
    { method: 'POST', body: form },
  );

  if (!res.ok) {
    throw new Error(`Cloudinary audio upload failed (${res.status})`);
  }

  const info = (await res.json()) as {
    secure_url: string;
    original_filename?: string;
    format?: string;
  };

  return {
    url: info.secure_url,
    name: file.name || `${info.original_filename || 'song'}.${info.format || 'mp3'}`,
  };
}
