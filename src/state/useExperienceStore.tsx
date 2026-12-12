import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppStage,
  PhotoItem,
  QualityTier,
  UniverseContent,
  UniverseId,
} from '../types/experience';
import {
  createCelestialPlaceholders,
  loadPhotosLocally,
  processPhotoLocally,
  savePhotosLocally,
} from '../utils/photoProcessor';
import { soundEngine } from '../audio/SoundEngine';

const DEFAULT_RITHI_CONTENT: UniverseContent = {
  openingHeadline: 'Hey Rithiiii!',
  openingSubtext: 'This little universe was waiting for you!',
  artifacts: [
    {
      id: 'rithi-orb',
      title: 'Crystal Rose Orb',
      subtitle: 'Warmth & Brightness',
      message: 'May this year bring gentle mornings, joyful laughter, and light that follows you everywhere.',
    },
    {
      id: 'rithi-compass',
      title: 'Golden Sunburst Compass',
      subtitle: 'Every New Path',
      message: 'Wherever your dreams lead you next, may every step feel fearless, cherished, and bright.',
    },
    {
      id: 'rithi-lantern',
      title: 'Starlight Lantern',
      subtitle: 'Quiet Magic',
      message: 'Here is to all the small, unspoken moments that make your presence unforgettable.',
    },
    {
      id: 'rithi-hourglass',
      title: 'Amethyst Hourglass',
      subtitle: 'Timeless Moments',
      message: 'Time rushes forward, yet the best memories with you always stay luminous and clear.',
    },
    {
      id: 'rithi-crown',
      title: 'Crowned Butterfly',
      subtitle: 'Your Grace',
      message: 'You deserve celebrations that feel as rare and thoughtful as the kindness you share.',
    },
  ],
  palaceOrLibrarySecret:
    'Behind the rose-gold colonnade lies a quiet promise: you will always have a corner of wonder waiting just for you.',
  treasureOrHiddenLetter:
    'Happy Birthday, Rithi! Keep shining in your own unmistakable way — today is all yours to celebrate.',
  celebrationHeadline: 'HAPPY BIRTHDAY, RITHI!',
  celebrationSubtext: 'Make a wish under the golden sky — and step into our memories.',
};

const DEFAULT_KRITHI_CONTENT: UniverseContent = {
  openingHeadline: 'KRITHIIII!',
  openingSubtext: 'YOUR LITTLE UNIVERSE IS READY!',
  artifacts: [
    {
      id: 'krithi-dewdrop',
      title: 'Moonstone Dewdrop',
      subtitle: 'Calm & Wonder',
      message: 'May every quiet evening feel peaceful, and every new day bring something worth smiling about.',
    },
    {
      id: 'krithi-telescope',
      title: 'Silver Starlight Lens',
      subtitle: 'Distant Horizons',
      message: 'Look as far as you dare to dream — this sky was built to remind you how limitless you are.',
    },
    {
      id: 'krithi-crane',
      title: 'Luminous Paper Crane',
      subtitle: 'Gentle Wishes',
      message: 'A thousand small wishes folded into starlight, sent directly to your corner of the universe.',
    },
    {
      id: 'krithi-quill',
      title: 'Enchanted Quill',
      subtitle: 'Your Own Story',
      message: 'Every chapter ahead belongs to you — write it boldly, gently, and completely on your own terms.',
    },
    {
      id: 'krithi-shell',
      title: 'Whispering Seashell',
      subtitle: 'Echoes of Joy',
      message: 'Even on ordinary days, remember how deeply appreciated and celebrated you truly are.',
    },
  ],
  palaceOrLibrarySecret:
    'Between the moonlit shelves sits a secret chapter saved only for you — a quiet reminder that you are endlessly valued.',
  treasureOrHiddenLetter:
    'Dear Krithi — Happy Birthday! May this enchanted year bring peace, laughter, and magic in every season.',
  celebrationHeadline: 'HAPPY BIRTHDAY, KRITHI!',
  celebrationSubtext: 'Tap the candles to make a wish, then step into our memories.',
};

interface ExperienceContextValue {
  stage: AppStage;
  setStage: (s: AppStage) => void;
  universe: UniverseId;
  selectUniverse: (u: UniverseId) => void;
  photosByUniverse: Record<UniverseId, PhotoItem[]>;
  activePhotos: PhotoItem[];
  addPhotos: (files: FileList | File[]) => Promise<string[]>;
  replacePhoto: (id: string, file: File) => Promise<void>;
  removePhoto: (id: string) => void;
  reorderPhoto: (id: string, direction: -1 | 1) => void;
  updatePhotoCaption: (id: string, caption: string) => void;
  clearUploadedPhotos: () => void;
  usePlaceholders: () => void;
  contentByUniverse: Record<UniverseId, UniverseContent>;
  updateArtifactMessage: (universe: UniverseId, artifactId: string, message: string) => void;
  updateSecretMessage: (universe: UniverseId, field: 'palaceOrLibrarySecret' | 'treasureOrHiddenLetter' | 'celebrationSubtext', value: string) => void;
  currentLevel: number;
  setCurrentLevel: (lvl: number) => void;
  scrollProgress: number;
  setScrollProgress: (p: number) => void;
  qualityTier: QualityTier;
  setQualityTier: (q: QualityTier) => void;
  isMobile: boolean;
  reducedMotion: boolean;
  muted: boolean;
  toggleMute: () => void;
  volume: number;
  setVolume: (v: number) => void;
  openPhotoStudioModal: boolean;
  setOpenPhotoStudioModal: (open: boolean) => void;
  focusedPhotoId: string | null;
  setFocusedPhotoId: (id: string | null) => void;
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

export const ExperienceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stage, setStage] = useState<AppStage>('opening');
  const [universe, setUniverse] = useState<UniverseId>('rithi');
  const [photosByUniverse, setPhotosByUniverse] = useState<Record<UniverseId, PhotoItem[]>>({
    rithi: [],
    krithi: [],
  });
  const [contentByUniverse, setContentByUniverse] = useState<Record<UniverseId, UniverseContent>>(() => {
    try {
      const saved = localStorage.getItem('two-souls-custom-content-v1');
      if (saved) {
        return JSON.parse(saved) as Record<UniverseId, UniverseContent>;
      }
    } catch {
      // ignore storage errors
    }
    return {
      rithi: DEFAULT_RITHI_CONTENT,
      krithi: DEFAULT_KRITHI_CONTENT,
    };
  });

  const [currentLevel, setCurrentLevel] = useState(1);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [qualityTier, setQualityTier] = useState<QualityTier>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'balanced' : 'high',
  );
  const [muted, setMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.55);
  const [openPhotoStudioModal, setOpenPhotoStudioModal] = useState(false);
  const [focusedPhotoId, setFocusedPhotoId] = useState<string | null>(null);

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
    };
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    window.addEventListener('resize', onResize);
    mq.addEventListener('change', onMq);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMq);
    };
  }, []);

  // Load persisted local photos for both universes from IndexedDB
  useEffect(() => {
    let active = true;
    Promise.all([loadPhotosLocally('rithi'), loadPhotosLocally('krithi')]).then(([r, k]) => {
      if (!active) return;
      setPhotosByUniverse({ rithi: r, krithi: k });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('two-souls-custom-content-v1', JSON.stringify(contentByUniverse));
    } catch {
      // ignore quota errors
    }
  }, [contentByUniverse]);

  const selectUniverse = useCallback((u: UniverseId) => {
    setUniverse(u);
    setCurrentLevel(1);
    setScrollProgress(0);
    soundEngine.playPortalEnter(u);
    soundEngine.setMode(u);
  }, []);

  const activePhotos = useMemo(() => {
    const list = photosByUniverse[universe];
    if (list.length > 0) return list;
    return createCelestialPlaceholders(universe);
  }, [photosByUniverse, universe]);

  const addPhotos = useCallback(
    async (files: FileList | File[]) => {
      const arr = Array.from(files);
      const errors: string[] = [];
      const existing = photosByUniverse[universe].filter((p) => !p.isPlaceholder);
      const processed: PhotoItem[] = [];

      for (let i = 0; i < arr.length; i++) {
        try {
          const item = await processPhotoLocally(arr[i], existing.length + processed.length);
          processed.push(item);
        } catch (err) {
          errors.push(err instanceof Error ? err.message : 'Failed to process photo');
        }
      }

      if (processed.length > 0) {
        const next = [...existing, ...processed];
        setPhotosByUniverse((prev) => ({ ...prev, [universe]: next }));
        void savePhotosLocally(universe, next);
      }
      return errors;
    },
    [photosByUniverse, universe],
  );

  const replacePhoto = useCallback(
    async (id: string, file: File) => {
      const idx = photosByUniverse[universe].findIndex((p) => p.id === id);
      const item = await processPhotoLocally(file, Math.max(0, idx));
      setPhotosByUniverse((prev) => {
        const list = prev[universe].filter((p) => !p.isPlaceholder);
        const next = list.map((p) => (p.id === id ? { ...item, caption: p.caption } : p));
        void savePhotosLocally(universe, next);
        return { ...prev, [universe]: next };
      });
    },
    [photosByUniverse, universe],
  );

  const removePhoto = useCallback(
    (id: string) => {
      setPhotosByUniverse((prev) => {
        const next = prev[universe].filter((p) => p.id !== id && !p.isPlaceholder);
        void savePhotosLocally(universe, next);
        return { ...prev, [universe]: next };
      });
    },
    [universe],
  );

  const reorderPhoto = useCallback(
    (id: string, direction: -1 | 1) => {
      setPhotosByUniverse((prev) => {
        const list = [...prev[universe].filter((p) => !p.isPlaceholder)];
        const index = list.findIndex((p) => p.id === id);
        if (index < 0) return prev;
        const target = index + direction;
        if (target < 0 || target >= list.length) return prev;
        const [item] = list.splice(index, 1);
        list.splice(target, 0, item);
        void savePhotosLocally(universe, list);
        return { ...prev, [universe]: list };
      });
    },
    [universe],
  );

  const updatePhotoCaption = useCallback(
    (id: string, caption: string) => {
      setPhotosByUniverse((prev) => {
        const list = prev[universe];
        const next = list.map((p) => (p.id === id ? { ...p, caption } : p));
        void savePhotosLocally(universe, next);
        return { ...prev, [universe]: next };
      });
    },
    [universe],
  );

  const clearUploadedPhotos = useCallback(() => {
    setPhotosByUniverse((prev) => ({ ...prev, [universe]: [] }));
    void savePhotosLocally(universe, []);
  }, [universe]);

  const usePlaceholders = useCallback(() => {
    setPhotosByUniverse((prev) => {
      if (prev[universe].some((p) => !p.isPlaceholder)) return prev;
      return prev;
    });
  }, [universe]);

  const updateArtifactMessage = useCallback(
    (u: UniverseId, artifactId: string, message: string) => {
      setContentByUniverse((prev) => ({
        ...prev,
        [u]: {
          ...prev[u],
          artifacts: prev[u].artifacts.map((a) => (a.id === artifactId ? { ...a, message } : a)),
        },
      }));
    },
    [],
  );

  const updateSecretMessage = useCallback(
    (
      u: UniverseId,
      field: 'palaceOrLibrarySecret' | 'treasureOrHiddenLetter' | 'celebrationSubtext',
      value: string,
    ) => {
      setContentByUniverse((prev) => ({
        ...prev,
        [u]: {
          ...prev[u],
          [field]: value,
        },
      }));
    },
    [],
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    soundEngine.setVolume(v);
  }, []);

  return (
    <ExperienceContext.Provider
      value={{
        stage,
        setStage,
        universe,
        selectUniverse,
        photosByUniverse,
        activePhotos,
        addPhotos,
        replacePhoto,
        removePhoto,
        reorderPhoto,
        updatePhotoCaption,
        clearUploadedPhotos,
        usePlaceholders,
        contentByUniverse,
        updateArtifactMessage,
        updateSecretMessage,
        currentLevel,
        setCurrentLevel,
        scrollProgress,
        setScrollProgress,
        qualityTier,
        setQualityTier,
        isMobile,
        reducedMotion,
        muted,
        toggleMute,
        volume,
        setVolume,
        openPhotoStudioModal,
        setOpenPhotoStudioModal,
        focusedPhotoId,
        setFocusedPhotoId,
      }}
    >
      {children}
    </ExperienceContext.Provider>
  );
};

export function useExperienceStore(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) throw new Error('useExperienceStore must be used inside ExperienceProvider');
  return ctx;
}
