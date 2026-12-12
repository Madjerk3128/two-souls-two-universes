import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppStage,
  PhotoItem,
  QualityTier,
  UniverseContent,
  UniverseId,
} from '../types/experience';
import { createCelestialPlaceholders } from '../utils/photoProcessor';
import {
  fetchUniverseFromFirestore,
  loadLocalUniverseContent,
  saveLocalUniverseContent,
  subscribeUniverseFirestore,
} from '../services/firebaseSync';
import { soundEngine } from '../audio/SoundEngine';

export const DEFAULT_RITHI_CONTENT: UniverseContent = {
  heroPhoto: null,
  openingHeadline: 'Hey Rithiiii!',
  openingSubtext: 'This little universe was waiting for you!',
  level02Title: 'Your Memories',
  level02Message: 'Every moment captured here glows a little brighter because you are in it.',
  memoryPhotos: [],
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
  palacePhoto: null,
  treasureOrHiddenLetter:
    'Happy Birthday, Rithi! Keep shining in your own unmistakable way — today is all yours to celebrate.',
  treasurePhoto: null,
  celebrationHeadline: 'HAPPY BIRTHDAY, RITHI!',
  celebrationSubtext: 'Make a wish under the golden sky — and step into our memories.',
  cakePlaque: 'Happy Birthday Rithi',
  level07Photos: [],
  level07SongUrl: '',
  level07SongTitle: "Rithi's Celestial Theme",
  level07SongStartSec: 0,
  level07SongEndSec: 0,
  level07ClosingLine1: 'NO MATTER HOW MANY DAYS PASS...',
  level07ClosingLine2: 'THESE MEMORIES WILL ALWAYS BE SPECIAL.',
  level07ClosingSignoff: 'THANK YOU FOR BEING PART OF MY LITTLE WORLD. ❤️',
};

export const DEFAULT_KRITHI_CONTENT: UniverseContent = {
  heroPhoto: null,
  openingHeadline: 'KRITHIIII!',
  openingSubtext: 'YOUR LITTLE UNIVERSE IS READY!',
  level02Title: 'The Memory Garden',
  level02Message: 'Walk softly through the moonlit glade — every frame holds a moment worth keeping.',
  memoryPhotos: [],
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
  palacePhoto: null,
  treasureOrHiddenLetter:
    'Dear Krithi — Happy Birthday! May this enchanted year bring peace, laughter, and magic in every season.',
  treasurePhoto: null,
  celebrationHeadline: 'HAPPY BIRTHDAY, KRITHI!',
  celebrationSubtext: 'Tap the candles to make a wish, then step into our memories.',
  cakePlaque: 'Happy Birthday Krithi',
  level07Photos: [],
  level07SongUrl: '',
  level07SongTitle: "Krithi's Moonlit Serenade",
  level07SongStartSec: 0,
  level07SongEndSec: 0,
  level07ClosingLine1: 'NO MATTER HOW MANY DAYS PASS...',
  level07ClosingLine2: 'THESE MEMORIES WILL ALWAYS BE SPECIAL.',
  level07ClosingSignoff: 'THANK YOU FOR BEING PART OF MY LITTLE WORLD. ❤️',
};

function mergeContent(
  base: UniverseContent,
  incoming: Partial<UniverseContent> | null,
): UniverseContent {
  if (!incoming) return base;
  return {
    ...base,
    ...incoming,
    artifacts:
      Array.isArray(incoming.artifacts) && incoming.artifacts.length === 5
        ? incoming.artifacts
        : base.artifacts,
    memoryPhotos: Array.isArray(incoming.memoryPhotos)
      ? incoming.memoryPhotos
      : base.memoryPhotos,
    level07Photos: Array.isArray(incoming.level07Photos)
      ? incoming.level07Photos
      : base.level07Photos,
  };
}

interface ExperienceContextValue {
  stage: AppStage;
  setStage: (s: AppStage) => void;
  universe: UniverseId;
  selectUniverse: (u: UniverseId) => void;
  contentByUniverse: Record<UniverseId, UniverseContent>;
  setUniverseContent: (u: UniverseId, next: UniverseContent) => void;
  heroPhoto: PhotoItem;
  level02Photos: PhotoItem[];
  level07Photos: PhotoItem[];
  currentLevel: number;
  setCurrentLevel: (lvl: number) => void;
  qualityTier: QualityTier;
  setQualityTier: (q: QualityTier) => void;
  isMobile: boolean;
  reducedMotion: boolean;
  muted: boolean;
  toggleMute: () => void;
  volume: number;
  setVolume: (v: number) => void;
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

export const ExperienceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stage, setStage] = useState<AppStage>('opening');
  const [universe, setUniverse] = useState<UniverseId>('rithi');

  const [contentByUniverse, setContentByUniverse] = useState<Record<UniverseId, UniverseContent>>(
    () => ({
      rithi: mergeContent(DEFAULT_RITHI_CONTENT, loadLocalUniverseContent('rithi')),
      krithi: mergeContent(DEFAULT_KRITHI_CONTENT, loadLocalUniverseContent('krithi')),
    }),
  );

  const [currentLevel, setCurrentLevel] = useState(1);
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
  const [volume, setVolumeState] = useState(0.65);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    window.addEventListener('resize', onResize);
    mq.addEventListener('change', onMq);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMq);
    };
  }, []);

  // Subscribe to live Firestore updates + local storage events from Admin Portal
  useEffect(() => {
    let active = true;

    void Promise.all([
      fetchUniverseFromFirestore('rithi'),
      fetchUniverseFromFirestore('krithi'),
    ]).then(([rData, kData]) => {
      if (!active) return;
      setContentByUniverse((prev) => ({
        rithi: rData ? mergeContent(prev.rithi, rData) : prev.rithi,
        krithi: kData ? mergeContent(prev.krithi, kData) : prev.krithi,
      }));
    });

    const unsubR = subscribeUniverseFirestore('rithi', (data) => {
      setContentByUniverse((prev) => ({
        ...prev,
        rithi: mergeContent(DEFAULT_RITHI_CONTENT, data),
      }));
    });
    const unsubK = subscribeUniverseFirestore('krithi', (data) => {
      setContentByUniverse((prev) => ({
        ...prev,
        krithi: mergeContent(DEFAULT_KRITHI_CONTENT, data),
      }));
    });

    const onLocalSync = (e: Event) => {
      const detail = (e as CustomEvent<{ universe: UniverseId; content: UniverseContent }>).detail;
      if (!detail) return;
      setContentByUniverse((prev) => ({
        ...prev,
        [detail.universe]: detail.content,
      }));
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'two-souls-synced-content-v2:rithi' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as Partial<UniverseContent>;
          setContentByUniverse((prev) => ({
            ...prev,
            rithi: mergeContent(DEFAULT_RITHI_CONTENT, parsed),
          }));
        } catch {
          // ignore
        }
      }
      if (e.key === 'two-souls-synced-content-v2:krithi' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as Partial<UniverseContent>;
          setContentByUniverse((prev) => ({
            ...prev,
            krithi: mergeContent(DEFAULT_KRITHI_CONTENT, parsed),
          }));
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('two-souls-sync', onLocalSync);
    window.addEventListener('storage', onStorage);

    return () => {
      active = false;
      unsubR();
      unsubK();
      window.removeEventListener('two-souls-sync', onLocalSync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setUniverseContent = useCallback((u: UniverseId, next: UniverseContent) => {
    saveLocalUniverseContent(u, next);
    setContentByUniverse((prev) => ({ ...prev, [u]: next }));
  }, []);

  const selectUniverse = useCallback((u: UniverseId) => {
    setUniverse(u);
    setCurrentLevel(1);
    soundEngine.playPortalEnter(u);
    soundEngine.setMode(u);
  }, []);

  const placeholders = useMemo(() => createCelestialPlaceholders(universe), [universe]);
  const activeContent = contentByUniverse[universe];

  const heroPhoto = useMemo(() => {
    if (activeContent.heroPhoto) return activeContent.heroPhoto;
    if (activeContent.memoryPhotos.length > 0) return activeContent.memoryPhotos[0];
    if (activeContent.level07Photos.length > 0) return activeContent.level07Photos[0];
    return placeholders[0];
  }, [activeContent, placeholders]);

  const level02Photos = useMemo(() => {
    if (activeContent.memoryPhotos.length > 0) return activeContent.memoryPhotos;
    if (activeContent.level07Photos.length > 0) return activeContent.level07Photos;
    if (activeContent.heroPhoto) return [activeContent.heroPhoto, ...placeholders.slice(1)];
    return placeholders;
  }, [activeContent, placeholders]);

  const level07Photos = useMemo(() => {
    const combined: PhotoItem[] = [];
    const seen = new Set<string>();
    const pushUnique = (item: PhotoItem | null | undefined) => {
      if (!item || seen.has(item.dataUrl)) return;
      seen.add(item.dataUrl);
      combined.push(item);
    };

    activeContent.level07Photos.forEach(pushUnique);
    activeContent.memoryPhotos.forEach(pushUnique);
    pushUnique(activeContent.heroPhoto);
    pushUnique(activeContent.palacePhoto);
    pushUnique(activeContent.treasurePhoto);

    return combined.length > 0 ? combined : placeholders;
  }, [activeContent, placeholders]);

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
        contentByUniverse,
        setUniverseContent,
        heroPhoto,
        level02Photos,
        level07Photos,
        currentLevel,
        setCurrentLevel,
        qualityTier,
        setQualityTier,
        isMobile,
        reducedMotion,
        muted,
        toggleMute,
        volume,
        setVolume,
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
