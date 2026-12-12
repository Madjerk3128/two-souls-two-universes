import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Edit3,
  Flame,
  Gift,
  Heart,
  Image as ImageIcon,
  LockOpen,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ArtifactNote, LevelDescriptor, PhotoItem } from '../../types/experience';
import { useExperienceStore } from '../../state/useExperienceStore';
import { CameraFocusOverride } from '../../three/ScrollCameraRig';
import { soundEngine } from '../../audio/SoundEngine';

gsap.registerPlugin(ScrollTrigger);

const RithiUniverseScene = lazy(() =>
  import('../../universes/rithi/RithiUniverseScene').then((m) => ({
    default: m.RithiUniverseScene,
  })),
);

const KrithiUniverseScene = lazy(() =>
  import('../../universes/krithi/KrithiUniverseScene').then((m) => ({
    default: m.KrithiUniverseScene,
  })),
);

const RITHI_LEVELS: LevelDescriptor[] = [
  { level: 1, code: '01', title: 'The Magical Arrival', subtitle: 'Floating rose-gold sky sanctuary' },
  { level: 2, code: '02', title: 'Your Memories', subtitle: 'Floating frames & memory cubes' },
  { level: 3, code: '03', title: 'Little Things About You', subtitle: 'Tap each artifact to reveal a message' },
  { level: 4, code: '04', title: 'The Memory Palace', subtitle: 'Colonnade hall, books & secret door' },
  { level: 5, code: '05', title: 'The Secret Treasure', subtitle: 'Tap the gilded chest to unlock' },
  { level: 6, code: '06', title: 'Grand Celebration', subtitle: 'Make a wish & enter the gallery' },
];

const KRITHI_LEVELS: LevelDescriptor[] = [
  { level: 1, code: '01', title: 'The Dream Portal', subtitle: 'Moonlit gateway over mirror waters' },
  { level: 2, code: '02', title: 'The Memory Garden', subtitle: 'Enchanted willow glade & waterfall' },
  { level: 3, code: '03', title: 'Hidden Happiness', subtitle: 'Five luminous keepsakes to open' },
  { level: 4, code: '04', title: 'The Secret Library', subtitle: 'Hinged spellbook & hidden shelves' },
  { level: 5, code: '05', title: 'The Hidden Room', subtitle: 'Unseal the star-chamber letter' },
  { level: 6, code: '06', title: 'Grand Celebration', subtitle: 'Tap the candles & enter memories' },
];

export const UniverseExperience: React.FC = () => {
  const {
    universe,
    activePhotos,
    contentByUniverse,
    updateArtifactMessage,
    updateSecretMessage,
    setStage,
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
    setOpenPhotoStudioModal,
  } = useExperienceStore();

  const isRithi = universe === 'rithi';
  const content = contentByUniverse[universe];
  const levels = isRithi ? RITHI_LEVELS : KRITHI_LEVELS;

  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const lenisRef = useRef<Lenis | null>(null);

  const [focusOverride, setFocusOverride] = useState<CameraFocusOverride | null>(null);
  const [selectedArtifact, setSelectedArtifact] = useState<ArtifactNote | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoItem | null>(null);
  const [treasureOpened, setTreasureOpened] = useState(false);
  const [palaceDoorOpen, setPalaceDoorOpen] = useState(false);
  const [bookOpened, setBookOpened] = useState(false);
  const [hiddenLetterOpen, setHiddenLetterOpen] = useState(false);
  const [secretModal, setSecretModal] = useState<'palaceOrLibrarySecret' | 'treasureOrHiddenLetter' | null>(null);
  const [candlesLit, setCandlesLit] = useState(true);
  const [editingText, setEditingText] = useState(false);
  const [showAudioControls, setShowAudioControls] = useState(false);

  // Sync Lenis + GSAP ScrollTrigger for genuine reversible vertical scroll storytelling
  useEffect(() => {
    window.scrollTo(0, 0);
    scrollProgressRef.current = 0;
    setCurrentLevel(1);

    const lenis = new Lenis({
      duration: reducedMotion ? 0.2 : 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      ScrollTrigger.update();
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const trigger = ScrollTrigger.create({
      trigger: scrollTrackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        scrollProgressRef.current = self.progress;
        const lvl = Math.min(6, Math.max(1, Math.floor(self.progress * 5.999) + 1));
        setCurrentLevel(lvl);
      },
    });

    return () => {
      cancelAnimationFrame(rafId);
      trigger.kill();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [universe, reducedMotion, setCurrentLevel]);

  const jumpToLevel = (lvl: number) => {
    soundEngine.unlock();
    if (!scrollTrackRef.current) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const targetProgress = (lvl - 1) / 5;
    const targetY = maxScroll * targetProgress;
    setFocusOverride(null);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.1 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  const handleOpenTreasure = () => {
    soundEngine.playTreasureOrBook();
    setTreasureOpened(true);
    setFocusOverride({
      position: [0, 10.1, -74.8],
      lookAt: [0, 8.8, -80],
    });
    window.setTimeout(() => {
      setSecretModal('treasureOrHiddenLetter');
    }, 650);
  };

  const handleOpenPalaceSecret = () => {
    soundEngine.playInteract(universe);
    setPalaceDoorOpen((p) => !p);
    setSecretModal('palaceOrLibrarySecret');
  };

  const handleOpenBook = () => {
    soundEngine.playTreasureOrBook();
    setBookOpened((p) => !p);
    setFocusOverride({
      position: [-2, 7.2, -52.2],
      lookAt: [-2, 6.0, -56.2],
    });
    window.setTimeout(() => {
      setSecretModal('palaceOrLibrarySecret');
    }, 520);
  };

  const handleOpenHiddenLetter = () => {
    soundEngine.playTreasureOrBook();
    setHiddenLetterOpen(true);
    setFocusOverride({
      position: [8, 8.9, -78.2],
      lookAt: [8, 8.1, -82.2],
    });
    window.setTimeout(() => {
      setSecretModal('treasureOrHiddenLetter');
    }, 480);
  };

  const handleToggleCandles = () => {
    soundEngine.playCelebration();
    setCandlesLit((prev) => !prev);
  };

  const activeMeta = useMemo(
    () => levels.find((l) => l.level === currentLevel) || levels[0],
    [levels, currentLevel],
  );

  return (
    <div
      className="relative w-full bg-[#050711]"
      onPointerDown={() => soundEngine.unlock()}
    >
      {/* Fixed 100dvh Real-Time 3D Canvas */}
      <div className="fixed inset-0 z-0 h-[100dvh] w-full">
        <Suspense
          fallback={
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#050711] px-6 text-center">
              <div
                className={`mb-4 h-12 w-12 animate-spin rounded-full border-2 border-t-transparent ${
                  isRithi ? 'border-pink-400' : 'border-teal-300'
                }`}
              />
              <p className="font-display text-2xl text-white">
                {isRithi ? "Entering Rithi's Sky Sanctuary..." : "Awakening Krithi's Moonlit Forest..."}
              </p>
            </div>
          }
        >
          <Canvas
            shadows={qualityTier === 'high'}
            dpr={isMobile ? [1, 1.55] : qualityTier === 'high' ? [1, 2] : [1, 1.25]}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            {isRithi ? (
              <RithiUniverseScene
                scrollProgressRef={scrollProgressRef}
                photos={activePhotos}
                artifacts={content.artifacts}
                qualityTier={qualityTier}
                reducedMotion={reducedMotion}
                focusOverride={focusOverride}
                onSelectPhoto={(p) => {
                  soundEngine.playInteract('rithi');
                  setLightboxPhoto(p);
                }}
                onSelectArtifact={(a) => {
                  soundEngine.playInteract('rithi');
                  setSelectedArtifact(a);
                  setEditingText(false);
                }}
                onOpenTreasure={handleOpenTreasure}
                onOpenPalaceSecret={handleOpenPalaceSecret}
                treasureOpened={treasureOpened}
                palaceDoorOpen={palaceDoorOpen}
                candlesLit={candlesLit}
                onToggleCandles={handleToggleCandles}
              />
            ) : (
              <KrithiUniverseScene
                scrollProgressRef={scrollProgressRef}
                photos={activePhotos}
                artifacts={content.artifacts}
                qualityTier={qualityTier}
                reducedMotion={reducedMotion}
                focusOverride={focusOverride}
                onSelectPhoto={(p) => {
                  soundEngine.playInteract('krithi');
                  setLightboxPhoto(p);
                }}
                onSelectArtifact={(a) => {
                  soundEngine.playInteract('krithi');
                  setSelectedArtifact(a);
                  setEditingText(false);
                }}
                onOpenBook={handleOpenBook}
                onOpenHiddenLetter={handleOpenHiddenLetter}
                bookOpened={bookOpened}
                hiddenRoomUnlocked={hiddenLetterOpen}
                candlesLit={candlesLit}
                onToggleCandles={handleToggleCandles}
              />
            )}

            {qualityTier === 'high' && !isMobile && (
              <EffectComposer multisampling={0}>
                <Bloom luminanceThreshold={0.78} mipmapBlur intensity={0.45} />
                <Vignette offset={0.35} darkness={0.45} />
              </EffectComposer>
            )}
          </Canvas>
        </Suspense>
      </div>

      {/* Top Navigation HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.setMode('opening');
              setStage('opening');
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3.5 py-2 text-xs font-medium text-slate-100 backdrop-blur-md transition hover:bg-black/75 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Portals</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenPhotoStudioModal(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3.5 py-2 text-xs font-medium text-slate-100 backdrop-blur-md transition hover:bg-black/75 sm:text-sm"
          >
            <ImageIcon className="h-4 w-4" />
            <span>Memories</span>
          </button>
        </div>

        {/* Center Level Indicator */}
        <div className="hidden rounded-full border border-white/10 bg-black/55 px-4 py-1.5 text-center backdrop-blur-md md:block">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-300">
            {isRithi ? 'RITHI' : 'KRITHI'} · LEVEL {activeMeta.code} / 07
          </span>
        </div>

        {/* Right Controls */}
        <div className="pointer-events-auto relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQualityTier(qualityTier === 'high' ? 'balanced' : 'high')}
            title="Toggle 3D quality"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-2 text-xs text-slate-200 backdrop-blur-md transition hover:bg-black/75"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{qualityTier === 'high' ? 'High 3D' : 'Balanced'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAudioControls((s) => !s)}
            aria-label="Audio controls"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-slate-100 backdrop-blur-md transition hover:bg-black/75"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {showAudioControls && (
            <div className="absolute right-0 top-14 w-56 rounded-2xl border border-white/15 bg-[#090d1c]/95 p-4 shadow-2xl backdrop-blur-xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200">Universe Audio</span>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="rounded-md bg-white/10 px-2.5 py-1 text-xs text-white"
                >
                  {muted ? 'Unmute' : 'Mute'}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-full accent-pink-400"
              />
            </div>
          )}
        </div>
      </header>

      {/* Level Jump Rail (Right on desktop, compact bottom-safe strip on mobile) */}
      <nav
        aria-label="Universe levels"
        className="fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/12 bg-black/65 px-2.5 py-1.5 backdrop-blur-md lg:bottom-auto lg:left-auto lg:right-5 lg:top-1/2 lg:-translate-x-0 lg:-translate-y-1/2 lg:flex-col lg:rounded-2xl lg:py-3"
      >
        {levels.map((lvl) => {
          const active = currentLevel === lvl.level;
          return (
            <button
              key={lvl.level}
              type="button"
              onClick={() => jumpToLevel(lvl.level)}
              title={lvl.title}
              className={`flex h-9 min-w-[36px] items-center justify-center rounded-full px-2 font-mono text-xs transition ${
                active
                  ? isRithi
                    ? 'bg-pink-400 text-slate-950 font-semibold'
                    : 'bg-teal-300 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {lvl.code}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setStage('level07')}
          title="Level 07: Our Beautiful Memories"
          className="flex h-9 items-center justify-center rounded-full border border-amber-300/35 bg-amber-300/15 px-2.5 font-mono text-xs font-semibold text-amber-200 transition hover:bg-amber-300/25"
        >
          07
        </button>
      </nav>

      {/* Scroll-Driven Storytelling Container (640vh across Levels 01-06) */}
      <div ref={scrollTrackRef} className="relative z-10 pointer-events-none h-[640vh] w-full">
        {/* LEVEL 01 OVERLAY */}
        <section className="flex h-[105vh] flex-col items-start justify-end px-5 pb-28 sm:px-12 lg:pb-20">
          <div className="pointer-events-auto max-w-xl rounded-3xl border border-white/12 bg-black/45 p-5 backdrop-blur-md sm:p-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-300">
              Level 01 · {activeMeta.level === 1 ? activeMeta.title : levels[0].title}
            </p>
            <h1
              className={`${
                isRithi ? 'font-display' : 'font-krithi'
              } mt-2 text-[clamp(2rem,5vw,3.4rem)] font-semibold leading-[1.06] text-white`}
            >
              {content.openingHeadline}
            </h1>
            <p className="mt-2 text-base text-slate-100/90 sm:text-lg">{content.openingSubtext}</p>
            <div className="mt-4 inline-flex items-center gap-2 text-xs text-slate-300">
              <ChevronDown className="h-4 w-4 animate-bounce" />
              <span>Scroll down to travel through your universe</span>
            </div>
          </div>
        </section>

        {/* LEVEL 02 OVERLAY */}
        <section className="flex h-[105vh] flex-col items-end justify-center px-5 sm:px-12">
          <div className="pointer-events-auto max-w-md rounded-3xl border border-white/12 bg-black/50 p-5 backdrop-blur-md sm:p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-300">
              Level 02 · {levels[1].title}
            </p>
            <h2 className={`${isRithi ? 'font-display' : 'font-krithi'} mt-1.5 text-3xl font-semibold text-white`}>
              {levels[1].title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              Tap any floating 3D frame or rotating memory cube to inspect it closely, or manage your photographs anytime.
            </p>
            <button
              type="button"
              onClick={() => setOpenPhotoStudioModal(true)}
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/20"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Manage Photographs ({activePhotos.length})
            </button>
          </div>
        </section>

        {/* LEVEL 03 OVERLAY (5 Interactive Magical Objects) */}
        <section className="flex h-[108vh] flex-col items-start justify-center px-5 sm:px-12">
          <div className="pointer-events-auto max-w-lg rounded-3xl border border-white/12 bg-black/55 p-5 backdrop-blur-md sm:p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-300">
              Level 03 · {levels[2].title}
            </p>
            <h2 className={`${isRithi ? 'font-display' : 'font-krithi'} mt-1.5 text-3xl font-semibold text-white`}>
              {levels[2].title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Tap any of the 5 glowing 3D keepsakes in the scene — or choose one below — to read and personalize its birthday message.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {content.artifacts.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playInteract(universe);
                    setSelectedArtifact(art);
                    setEditingText(false);
                  }}
                  className="min-h-[40px] rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
                >
                  {art.title}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* LEVEL 04 OVERLAY (Memory Palace / Secret Library) */}
        <section className="flex h-[108vh] flex-col items-end justify-center px-5 sm:px-12">
          <div className="pointer-events-auto max-w-md rounded-3xl border border-white/12 bg-black/55 p-5 backdrop-blur-md sm:p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-300">
              Level 04 · {levels[3].title}
            </p>
            <h2 className={`${isRithi ? 'font-display' : 'font-krithi'} mt-1.5 text-3xl font-semibold text-white`}>
              {levels[3].title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {isRithi
                ? 'Explore the rose-gold palace gallery and tap the glowing Secret Door at the rear hall.'
                : 'Step inside the two-tier circular library and tap the hinged enchanted book to open its secret chapter.'}
            </p>
            <button
              type="button"
              onClick={isRithi ? handleOpenPalaceSecret : handleOpenBook}
              className={`mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-slate-950 transition hover:scale-[1.02] ${
                isRithi ? 'bg-amber-300' : 'bg-teal-300'
              }`}
            >
              {isRithi ? <LockOpen className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
              {isRithi
                ? palaceDoorOpen
                  ? 'Reveal Palace Secret'
                  : 'Open Secret Palace Door'
                : bookOpened
                  ? 'Read Opened Book'
                  : 'Open Enchanted Book'}
            </button>
          </div>
        </section>

        {/* LEVEL 05 OVERLAY (Secret Treasure / Hidden Room) */}
        <section className="flex h-[108vh] flex-col items-start justify-center px-5 sm:px-12">
          <div className="pointer-events-auto max-w-md rounded-3xl border border-white/12 bg-black/55 p-5 backdrop-blur-md sm:p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-300">
              Level 05 · {levels[4].title}
            </p>
            <h2 className={`${isRithi ? 'font-display' : 'font-krithi'} mt-1.5 text-3xl font-semibold text-white`}>
              {levels[4].title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {isRithi
                ? 'Tap the treasure chest on the pedestal to unlock the golden light and reveal your special surprise.'
                : 'Welcome to the unlocked star-chamber. Tap the wax-sealed magical letter floating in the moonlight.'}
            </p>
            <button
              type="button"
              onClick={isRithi ? handleOpenTreasure : handleOpenHiddenLetter}
              className={`mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-slate-950 transition hover:scale-[1.02] ${
                isRithi ? 'bg-gradient-to-r from-amber-300 to-pink-300' : 'bg-gradient-to-r from-teal-300 to-violet-300'
              }`}
            >
              <Gift className="h-4 w-4" />
              {isRithi ? 'Unlock Treasure Chest' : 'Unfold Magical Letter'}
            </button>
          </div>
        </section>

        {/* LEVEL 06 OVERLAY (Grand Celebration + Gate to Level 07) */}
        <section className="flex h-[106vh] flex-col items-center justify-end px-4 pb-24 sm:pb-16">
          <div className="pointer-events-auto w-full max-w-xl rounded-3xl border border-white/15 bg-black/60 p-6 text-center backdrop-blur-xl sm:p-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200">
              Level 06 · Grand Celebration
            </p>
            <h2
              className={`${
                isRithi ? 'font-display' : 'font-krithi'
              } mt-2 text-[clamp(2rem,5vw,3.4rem)] font-bold leading-[1.05] text-white`}
            >
              {content.celebrationHeadline}
            </h2>
            <p className="mt-2 text-sm text-slate-200 sm:text-base">{content.celebrationSubtext}</p>

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleToggleCandles}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/20"
              >
                <Flame className="h-4 w-4 text-amber-300" />
                {candlesLit ? 'Make a Wish (Blow Candles)' : 'Relight Candles'}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.setMode('slideshow');
                  setStage('level07');
                }}
                className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-xl transition hover:scale-[1.03] ${
                  isRithi
                    ? 'bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200'
                    : 'bg-gradient-to-r from-teal-300 via-sky-200 to-violet-300'
                }`}
              >
                <Heart className="h-4 w-4" />
                Enter Level 07: Our Memories
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Clear Camera Swoop Pill if focused */}
      {focusOverride && (
        <div className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2">
          <button
            type="button"
            onClick={() => setFocusOverride(null)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/20 bg-black/80 px-5 py-2 text-xs font-medium text-white backdrop-blur-md"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Return Camera to Scroll Path
          </button>
        </div>
      )}

      {/* Level 03 Editable Artifact Message Modal */}
      <AnimatePresence>
        {selectedArtifact && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
            onClick={() => setSelectedArtifact(null)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0c1020] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                    {selectedArtifact.subtitle}
                  </p>
                  <h3 className={`${isRithi ? 'font-display' : 'font-krithi'} mt-1 text-2xl font-semibold text-white`}>
                    {selectedArtifact.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedArtifact(null)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {editingText ? (
                <textarea
                  rows={4}
                  value={
                    content.artifacts.find((a) => a.id === selectedArtifact.id)?.message ||
                    selectedArtifact.message
                  }
                  onChange={(e) =>
                    updateArtifactMessage(universe, selectedArtifact.id, e.target.value)
                  }
                  className="mt-4 w-full rounded-xl border border-white/15 bg-black/40 p-3 text-sm leading-relaxed text-white focus:border-white/40 focus:outline-none"
                />
              ) : (
                <p className="mt-4 text-base leading-relaxed text-slate-200">
                  {content.artifacts.find((a) => a.id === selectedArtifact.id)?.message ||
                    selectedArtifact.message}
                </p>
              )}

              <div className="mt-5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setEditingText((v) => !v)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {editingText ? 'Done Editing' : 'Edit Message'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedArtifact(null)}
                  className="min-h-[40px] rounded-full bg-white px-5 py-1.5 text-xs font-semibold text-slate-950"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Level 04/05 Editable Secret Reveal Modal */}
      <AnimatePresence>
        {secretModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
            onClick={() => {
              setSecretModal(null);
              setFocusOverride(null);
            }}
          >
            <motion.div
              initial={{ scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-amber-300/25 bg-[#0e1022] p-6 shadow-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300">
                    {secretModal === 'treasureOrHiddenLetter'
                      ? isRithi
                        ? 'Golden Treasure Revealed'
                        : 'Sealed Chamber Letter'
                      : isRithi
                        ? 'Memory Palace Alcove'
                        : 'Secret Library Chapter'}
                  </p>
                  <h3 className={`${isRithi ? 'font-display' : 'font-krithi'} mt-1 text-2xl font-semibold text-white`}>
                    A Special Note for {isRithi ? 'Rithi' : 'Krithi'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSecretModal(null);
                    setFocusOverride(null);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <textarea
                rows={4}
                value={content[secretModal]}
                onChange={(e) => updateSecretMessage(universe, secretModal, e.target.value)}
                className="mt-4 w-full rounded-xl border border-white/15 bg-black/40 p-3.5 text-base leading-relaxed text-slate-100 focus:border-amber-300/50 focus:outline-none"
              />
              <p className="mt-2 text-xs text-slate-400">
                You can customize this message directly — changes save automatically on your device.
              </p>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSecretModal(null);
                    setFocusOverride(null);
                  }}
                  className="min-h-[42px] rounded-full bg-white px-6 py-2 text-xs font-semibold text-slate-950"
                >
                  Continue Journey
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo Lightbox */}
      <AnimatePresence>
        {lightboxPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-md"
            onClick={() => setLightboxPhoto(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Close photograph"
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxPhoto.dataUrl}
              alt={lightboxPhoto.caption}
              className="max-h-[76dvh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <p className="mt-4 max-w-xl text-center text-sm text-slate-200 sm:text-base">
              {lightboxPhoto.caption}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
