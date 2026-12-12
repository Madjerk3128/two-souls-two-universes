import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles, Stars } from '@react-three/drei';
import { AnimatePresence, motion } from 'framer-motion';
import * as THREE from 'three';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  Music,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PhotoItem } from '../../types/experience';
import { useExperienceStore } from '../../state/useExperienceStore';
import { SharedPhotoFrame } from '../../three/SharedPhotoFrame';
import { VolumetricBeam3D } from '../../three/SharedEffects';
import { createSkyDomeMaterial } from '../../three/shaders';
import { getMarbleTextures } from '../../three/proceduralPBR';
import { soundEngine } from '../../audio/SoundEngine';

type Level07View = 'gallery' | 'slideshow' | 'heart-finale';

const Gallery3DScene: React.FC<{
  mode: 'gallery' | 'heart-finale';
  photos: PhotoItem[];
  isRithi: boolean;
  onSelectPhoto: (photo: PhotoItem) => void;
}> = ({ mode, photos, isRithi, onSelectPhoto }) => {
  const { camera, size } = useThree();
  const isPortrait = size.width < size.height;
  const carouselRef = useRef<THREE.Group>(null);
  const marble = useMemo(() => getMarbleTextures(isRithi ? 'rose' : 'moon'), [isRithi]);

  const skyMat = useMemo(
    () =>
      isRithi
        ? createSkyDomeMaterial('#150826', '#3d1552', '#701a4b')
        : createSkyDomeMaterial('#061024', '#0f2854', '#0d5e66'),
    [isRithi],
  );

  useEffect(() => () => skyMat.dispose(), [skyMat]);

  useEffect(() => {
    if (mode === 'gallery') {
      camera.position.set(0, 2.5, isPortrait ? 13.8 : 11.8);
      camera.lookAt(0, 1.5, 0);
    } else {
      camera.position.set(0, 1.2, isPortrait ? 11.5 : 8.5);
      camera.lookAt(0, 1.6, 0);
    }
  }, [mode, camera, isPortrait]);

  const heartSlots = useMemo(() => {
    const total = Math.max(10, photos.length);
    return Array.from({ length: total }).map((_, idx) => {
      const t = (idx / total) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy =
        13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return {
        photo: photos[idx % photos.length],
        pos: [hx * 0.27, hy * 0.27 + 2.2, Math.sin(idx * 1.3) * 0.65] as [number, number, number],
        rot: [0, -hx * 0.015, 0] as [number, number, number],
      };
    });
  }, [photos]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    skyMat.uniforms.uTime.value = t;
    if (mode === 'gallery' && carouselRef.current) {
      carouselRef.current.rotation.y += delta * 0.14;
    }
    if (mode === 'heart-finale') {
      const targetZ = isPortrait ? 21.5 : 17.5;
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, Math.min(1, delta * 0.35));
      camera.position.x = Math.sin(t * 0.15) * 1.2;
      camera.position.y = 1.4 + Math.cos(t * 0.18) * 0.35;
      camera.lookAt(0, 1.4, 0);
    }
  });

  const frameColor = isRithi ? '#f5c26b' : '#7dd3fc';
  const accentColor = isRithi ? '#f472b6' : '#2dd4bf';

  return (
    <>
      <ambientLight intensity={0.78} />
      <directionalLight position={[8, 14, 10]} intensity={1.1} color="#fff7ed" />
      <pointLight position={[0, 4.5, 4]} color={accentColor} intensity={2.4} distance={26} />

      <mesh material={skyMat} scale={130}>
        <sphereGeometry args={[1, 28, 28]} />
      </mesh>
      <Stars radius={65} depth={45} count={2400} factor={3.2} fade speed={0.35} />

      {mode === 'gallery' ? (
        <>
          <OrbitControls
            enablePan={false}
            enableZoom
            minDistance={6.5}
            maxDistance={18}
            maxPolarAngle={Math.PI * 0.58}
            minPolarAngle={Math.PI * 0.28}
          />

          {/* Celestial Veined-Marble Pavilion Floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0]} receiveShadow>
            <circleGeometry args={[14.5, 48]} />
            <meshStandardMaterial
              map={marble.map}
              normalMap={marble.normalMap}
              roughnessMap={marble.roughnessMap}
              metalness={0.55}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[0, -1.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[10.5, 0.08, 12, 64]} />
            <meshStandardMaterial color={frameColor} metalness={0.88} roughness={0.2} />
          </mesh>

          {/* Colonnade Memory Pavilion Pillars + Volumetric Light Shafts (offset away from center camera sightline) */}
          {Array.from({ length: 8 }).map((_, i) => {
            const ang = ((i + 0.5) / 8) * Math.PI * 2;
            const px = Math.sin(ang) * 10.6;
            const pz = Math.cos(ang) * 10.6;
            return (
              <group key={`col-${i}`} position={[px, 2.2, pz]}>
                <mesh>
                  <cylinderGeometry args={[0.22, 0.28, 7.6, 16]} />
                  <meshStandardMaterial map={marble.map} normalMap={marble.normalMap} roughness={0.32} />
                </mesh>
                <mesh position={[0, 3.8, 0]}>
                  <sphereGeometry args={[0.32, 12, 12]} />
                  <meshStandardMaterial color={frameColor} emissive={frameColor} emissiveIntensity={0.6} />
                </mesh>
              </group>
            );
          })}

          <VolumetricBeam3D
            position={[0, 6.2, 0]}
            radiusTop={2.2}
            radiusBottom={6.8}
            height={14}
            color={accentColor}
            opacity={0.14}
          />

          {/* Curved Memory Wall */}
          {photos.slice(0, 5).map((photo, idx) => {
            const ang = ((idx - 2) / 4) * Math.PI * 0.55;
            const r = 8.4;
            return (
              <SharedPhotoFrame
                key={`wall-${photo.id}-${idx}`}
                photo={photo}
                position={[Math.sin(ang) * r, 2.3, -Math.cos(ang) * r + 1.5]}
                rotation={[0, -ang, 0]}
                scale={1.15}
                frameColor={frameColor}
                accentColor={accentColor}
                floatPhase={idx * 0.8}
                onSelect={onSelectPhoto}
              />
            );
          })}

          {/* Rotating Central 3D Carousel */}
          <group ref={carouselRef} position={[0, 0.9, 0.5]}>
            {photos.map((photo, idx) => {
              const ang = (idx / photos.length) * Math.PI * 2;
              const r = Math.min(4.8, Math.max(2.6, photos.length * 0.65));
              return (
                <SharedPhotoFrame
                  key={`carousel-${photo.id}-${idx}`}
                  photo={photo}
                  position={[Math.sin(ang) * r, (idx % 2) * 0.6, Math.cos(ang) * r]}
                  rotation={[0, ang, 0]}
                  scale={0.9}
                  frameColor={frameColor}
                  accentColor={accentColor}
                  floatSpeed={0.9}
                  floatPhase={idx * 1.1}
                  onSelect={onSelectPhoto}
                />
              );
            })}
          </group>

          <Sparkles count={85} scale={[16, 8, 16]} size={2.6} color={frameColor} speed={0.3} />
        </>
      ) : (
        <>
          {heartSlots.map((slot, idx) => (
            <SharedPhotoFrame
              key={`heart-${slot.photo.id}-${idx}`}
              photo={slot.photo}
              position={slot.pos}
              rotation={slot.rot}
              scale={0.56}
              frameColor={frameColor}
              accentColor={accentColor}
              floatSpeed={0.6}
              floatPhase={idx * 0.45}
              onSelect={onSelectPhoto}
            />
          ))}
          <Sparkles count={150} scale={[14, 12, 8]} size={3.4} color={accentColor} speed={0.45} />
          <Sparkles count={90} scale={[12, 10, 6]} size={2.8} color={frameColor} speed={0.35} />
        </>
      )}
    </>
  );
};

export const Level07Memories: React.FC = () => {
  const {
    universe,
    contentByUniverse,
    level07Photos,
    setStage,
    selectUniverse,
    isMobile,
    muted,
    toggleMute,
  } = useExperienceStore();

  const content = contentByUniverse[universe];
  const isRithi = universe === 'rithi';
  const [view, setView] = useState<Level07View>('gallery');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [slideIndex, setSlideIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const SLIDE_MS = 4500;

  // Start the creator-configured dedicated Level 7 song for this universe (Rithi vs Krithi)!
  useEffect(() => {
    soundEngine.setMode('slideshow');
    soundEngine.playCustomSong(
      content.level07SongUrl,
      content.level07SongStartSec,
      content.level07SongEndSec,
    );
    return () => {
      soundEngine.stopCustomSong();
    };
  }, [content.level07SongUrl, content.level07SongStartSec, content.level07SongEndSec]);

  useEffect(() => {
    if (view !== 'slideshow' || !playing || level07Photos.length === 0) return;

    const start = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, (elapsed / SLIDE_MS) * 100);
      setProgress(pct);

      if (elapsed >= SLIDE_MS) {
        if (slideIndex >= level07Photos.length - 1) {
          setProgress(100);
          setView('heart-finale');
        } else {
          setSlideIndex((prev) => prev + 1);
          setProgress(0);
        }
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [view, playing, slideIndex, level07Photos.length]);

  const startSlideshow = () => {
    soundEngine.unlock();
    soundEngine.setMode('slideshow');
    soundEngine.playCustomSong(
      content.level07SongUrl,
      content.level07SongStartSec,
      content.level07SongEndSec,
    );
    setSlideIndex(0);
    setProgress(0);
    setPlaying(true);
    setView('slideshow');
  };

  const currentSlide = level07Photos[slideIndex] || level07Photos[0];
  const lightboxPhoto = lightboxIndex !== null ? level07Photos[lightboxIndex] : null;

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-hidden bg-[#050711]"
      onPointerDown={() => soundEngine.unlock()}
    >
      {view !== 'slideshow' && (
        <div className="fixed inset-0 z-0 h-[100dvh] w-full">
          <Canvas
            dpr={isMobile ? [1, 1.5] : [1, 2]}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <Gallery3DScene
              mode={view === 'heart-finale' ? 'heart-finale' : 'gallery'}
              photos={level07Photos}
              isRithi={isRithi}
              onSelectPhoto={(photo) => {
                const idx = level07Photos.findIndex((p) => p.id === photo.id);
                setLightboxIndex(idx >= 0 ? idx : 0);
              }}
            />
          </Canvas>
        </div>
      )}

      {/* Clean Recipient Header (No Edit Photos button!) */}
      {view !== 'slideshow' && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-8">
          <button
            type="button"
            onClick={() => {
              soundEngine.setMode(universe);
              setStage('universe');
            }}
            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-xs font-medium text-white backdrop-blur-md hover:bg-black/80"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to World
          </button>

          <div className="pointer-events-auto flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-black/60 px-3.5 py-2 text-xs text-slate-200 backdrop-blur-md sm:flex">
              <Music className="h-3.5 w-3.5 text-amber-300" />
              <span>{content.level07SongTitle || (isRithi ? "Rithi's Song" : "Krithi's Song")}</span>
            </div>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </header>
      )}

      {/* GALLERY OVERLAY (PART A) */}
      {view === 'gallery' && (
        <>
          <div className="pointer-events-none fixed inset-x-0 top-20 z-10 px-4 text-center sm:top-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/90">
              AND FINALLY...
            </p>
            <h1
              className={`${
                isRithi ? 'font-display' : 'font-krithi'
              } mx-auto mt-1 max-w-2xl text-[clamp(1.65rem,4.2vw,3rem)] font-semibold leading-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]`}
            >
              A LITTLE COLLECTION OF OUR BEAUTIFUL MEMORIES.
            </h1>
          </div>

          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex flex-col items-center gap-3 px-4">
            <p className="text-center text-xs text-slate-300/90">
              Drag to orbit · Tap any 3D frame to view fullscreen
            </p>
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startSlideshow}
                className={`inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-slate-950 shadow-xl transition hover:scale-[1.03] ${
                  isRithi
                    ? 'bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200'
                    : 'bg-gradient-to-r from-teal-300 via-sky-200 to-violet-300'
                }`}
              >
                <Play className="h-4 w-4 fill-current" />
                Start Automatic Slideshow
              </button>

              <button
                type="button"
                onClick={() => setView('heart-finale')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/20 bg-black/65 px-5 py-3 text-sm font-medium text-white backdrop-blur-md transition hover:bg-black/85"
              >
                <Heart className="h-4 w-4 text-pink-300" />
                View 3D Heart Reveal
              </button>
            </div>
          </div>
        </>
      )}

      {/* AUTOMATIC CINEMATIC SLIDESHOW (PART B, C, D) */}
      {view === 'slideshow' && currentSlide && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between bg-[#050711]">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src={currentSlide.dataUrl}
              alt=""
              className="h-full w-full scale-125 object-cover opacity-25 blur-3xl transition-opacity duration-1000"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/35 to-black/85" />
          </div>

          <div className="relative z-10 flex items-center justify-between px-4 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-300">
                {slideIndex + 1} / {level07Photos.length}
              </span>
              <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-3 py-1 text-xs text-slate-300 sm:inline-flex">
                <Music className="h-3 w-3 text-amber-300" />
                {content.level07SongTitle}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setView('gallery')}
                aria-label="Exit slideshow"
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-4 text-xs font-medium text-white backdrop-blur-md"
              >
                <X className="h-4 w-4" />
                Exit
              </button>
            </div>
          </div>

          <div className="relative z-10 flex flex-1 items-center justify-center overflow-hidden px-4 py-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentSlide.id}-${slideIndex}`}
                initial={{ opacity: 0, scale: slideIndex % 2 === 0 ? 0.96 : 1.07 }}
                animate={{ opacity: 1, scale: slideIndex % 2 === 0 ? 1.05 : 0.99 }}
                exit={{ opacity: 0 }}
                transition={{
                  opacity: { duration: 0.85, ease: 'easeInOut' },
                  scale: { duration: 4.5, ease: 'linear' },
                }}
                className="flex max-h-[64dvh] max-w-[92vw] items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-black/45 p-2 shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
              >
                <img
                  src={currentSlide.dataUrl}
                  alt={currentSlide.caption}
                  className="max-h-[60dvh] max-w-[88vw] rounded-xl object-contain"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Read-only Caption + Progress + Controls */}
          <div className="relative z-10 mx-auto w-full max-w-2xl px-4 pb-6 pt-2">
            <p
              className={`${
                isRithi ? 'font-display' : 'font-krithi'
              } mb-3 text-center text-xl text-white sm:text-2xl`}
            >
              {currentSlide.caption}
            </p>

            <div className="mb-4 h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className={`h-full transition-[width] duration-75 ${
                  isRithi ? 'bg-pink-300' : 'bg-teal-300'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setSlideIndex((prev) => Math.max(0, prev - 1));
                  setProgress(0);
                }}
                disabled={slideIndex === 0}
                aria-label="Previous photograph"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white disabled:opacity-35"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-slate-950"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {playing ? 'Pause' : 'Play'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (slideIndex >= level07Photos.length - 1) {
                    setView('heart-finale');
                  } else {
                    setSlideIndex((prev) => prev + 1);
                    setProgress(0);
                  }
                }}
                aria-label="Next photograph"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSlideIndex(0);
                  setProgress(0);
                  setPlaying(true);
                }}
                aria-label="Replay slideshow"
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 text-xs text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FINAL HEART COMPOSITION OVERLAY (PART E) */}
      {view === 'heart-finale' && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, delay: 0.4 }}
          className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex flex-col items-center px-4 text-center"
        >
          <div className="pointer-events-auto max-w-2xl rounded-3xl border border-white/15 bg-black/70 px-6 py-6 backdrop-blur-xl sm:px-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200">
              {content.level07ClosingLine1}
            </p>
            <h2
              className={`${
                isRithi ? 'font-display' : 'font-krithi'
              } mt-2 text-[clamp(1.45rem,4vw,2.4rem)] font-semibold leading-snug text-white`}
            >
              {content.level07ClosingLine2}
            </h2>
            <p className="mt-2 text-sm text-slate-200 sm:text-base">
              {content.level07ClosingSignoff}
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setView('gallery')}
                className="min-h-[44px] rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/20"
              >
                Return to 3D Gallery
              </button>
              <button
                type="button"
                onClick={startSlideshow}
                className="min-h-[44px] rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/20"
              >
                Replay Slideshow
              </button>
              <button
                type="button"
                onClick={() => {
                  const other = isRithi ? 'krithi' : 'rithi';
                  selectUniverse(other);
                  setStage('universe');
                }}
                className={`min-h-[44px] rounded-full px-5 py-2 text-xs font-semibold text-slate-950 ${
                  isRithi ? 'bg-teal-300' : 'bg-pink-300'
                }`}
              >
                Visit {isRithi ? "Krithi's" : "Rithi's"} Universe
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {lightboxPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-md"
            onClick={() => setLightboxIndex(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 sm:gap-5" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev - 1 + level07Photos.length) % level07Photos.length,
                  )
                }
                aria-label="Previous photo"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <img
                src={lightboxPhoto.dataUrl}
                alt={lightboxPhoto.caption}
                className="max-h-[72dvh] max-w-[76vw] rounded-xl object-contain"
              />

              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev + 1) % level07Photos.length,
                  )
                }
                aria-label="Next photo"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 max-w-xl text-center text-sm text-slate-200 sm:text-base">
              {lightboxPhoto.caption}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
