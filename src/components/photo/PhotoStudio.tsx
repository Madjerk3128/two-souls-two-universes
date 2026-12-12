import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useExperienceStore } from '../../state/useExperienceStore';
import { soundEngine } from '../../audio/SoundEngine';

interface PhotoStudioProps {
  isModal?: boolean;
  onClose?: () => void;
}

export const PhotoStudio: React.FC<PhotoStudioProps> = ({ isModal = false, onClose }) => {
  const {
    universe,
    photosByUniverse,
    addPhotos,
    replacePhoto,
    removePhoto,
    reorderPhoto,
    updatePhotoCaption,
    clearUploadedPhotos,
    setStage,
  } = useExperienceStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const uploadedPhotos = photosByUniverse[universe].filter((p) => !p.isPlaceholder);
  const isRithi = universe === 'rithi';

  const handleFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setProcessing(true);
    setErrors([]);
    const errs = await addPhotos(files);
    if (errs.length > 0) setErrors(errs);
    setProcessing(false);
  };

  const handleReplacePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && replacingId) {
      setProcessing(true);
      try {
        await replacePhoto(replacingId, file);
      } catch (err) {
        setErrors([err instanceof Error ? err.message : 'Unable to replace image']);
      }
      setProcessing(false);
    }
    setReplacingId(null);
    e.target.value = '';
  };

  const enterUniverse = () => {
    soundEngine.unlock();
    soundEngine.playPortalEnter(universe);
    if (isModal && onClose) {
      onClose();
    } else {
      setStage('universe');
    }
  };

  return (
    <div
      className={`min-h-[100dvh] w-full overflow-y-auto px-4 py-8 sm:px-6 sm:py-12 ${
        isModal ? 'fixed inset-0 z-50 bg-[#050711]/95 backdrop-blur-xl' : 'relative bg-[#050711]'
      }`}
    >
      {/* Subtle universe aura */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-45"
        style={{
          background: isRithi
            ? 'radial-gradient(circle at 20% 15%, rgba(244,114,182,0.22), transparent 50%), radial-gradient(circle at 80% 80%, rgba(245,194,107,0.16), transparent 55%)'
            : 'radial-gradient(circle at 20% 15%, rgba(45,212,191,0.2), transparent 50%), radial-gradient(circle at 80% 80%, rgba(196,181,253,0.18), transparent 55%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto max-w-5xl"
      >
        {/* Top bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          {!isModal ? (
            <button
              type="button"
              onClick={() => setStage('opening')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Portals
            </button>
          ) : (
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-slate-300">
              Memory Studio — {isRithi ? 'Rithi' : 'Krithi'}
            </span>
          )}

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-950/35 px-3.5 py-1.5 text-xs text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>100% Local &amp; Private — Photos stay on your device</span>
          </div>
        </div>

        {/* Heading */}
        <div className="mb-8 max-w-3xl">
          <h1
            className={`${
              isRithi ? 'font-display' : 'font-krithi'
            } text-[clamp(1.75rem,4.5vw,3.15rem)] font-semibold leading-[1.1] text-white`}
          >
            LET&apos;S FILL THIS LITTLE UNIVERSE WITH YOUR MEMORIES.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            Add photographs for {isRithi ? "Rithi's" : "Krithi's"} floating 3D frames, memory walls, palace &amp; library displays, birthday celebration, and final slideshow. Original aspect ratios and faces are preserved without filters or external uploads.
          </p>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-10 ${
            isDragging
              ? isRithi
                ? 'border-pink-400 bg-pink-500/10'
                : 'border-teal-400 bg-teal-500/10'
              : 'border-white/15 bg-white/[0.03] hover:border-white/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleReplacePick}
          />

          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5">
            <Upload className="h-5 w-5 text-slate-100" />
          </div>
          <p className="text-base font-medium text-white">
            {processing ? 'Preparing your photos locally...' : 'Drop photographs here or choose from your device'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Supports JPG, JPEG, PNG, WEBP — stored locally in browser memory only
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={processing}
            className={`mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:scale-[1.02] active:scale-[0.98] ${
              isRithi
                ? 'bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200'
                : 'bg-gradient-to-r from-teal-300 via-cyan-200 to-violet-300'
            }`}
          >
            <ImagePlus className="h-4 w-4" />
            Select Photographs
          </button>
        </div>

        {errors.length > 0 && (
          <div className="mt-4 rounded-xl border border-rose-400/35 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
            {errors.map((err, i) => (
              <p key={i}>{err}</p>
            ))}
          </div>
        )}

        {/* Uploaded Photos Grid */}
        {uploadedPhotos.length > 0 && (
          <div className="mt-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-white">
                Selected Memories ({uploadedPhotos.length})
              </h2>
              <button
                type="button"
                onClick={clearUploadedPhotos}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-400/25 bg-rose-950/30 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-900/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove All
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {uploadedPhotos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-3"
                >
                  {/* Aspect-ratio safe preview */}
                  <div className="relative flex h-48 w-full items-center justify-center overflow-hidden rounded-xl bg-black/50">
                    <img
                      src={photo.dataUrl}
                      alt={photo.caption || `Memory ${idx + 1}`}
                      className="max-h-full max-w-full object-contain"
                    />
                    <span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-0.5 font-mono text-[11px] text-slate-200">
                      #{idx + 1}
                    </span>
                  </div>

                  {/* Caption editor */}
                  <label className="mt-3 block">
                    <span className="sr-only">Caption for memory {idx + 1}</span>
                    <input
                      type="text"
                      value={photo.caption}
                      onChange={(e) => updatePhotoCaption(photo.id, e.target.value)}
                      placeholder="Add a caption..."
                      className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-white/35 focus:outline-none"
                    />
                  </label>

                  {/* Controls */}
                  <div className="mt-3 flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => reorderPhoto(photo.id, -1)}
                        disabled={idx === 0}
                        aria-label="Move photo earlier"
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 disabled:opacity-30"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderPhoto(photo.id, 1)}
                        disabled={idx === uploadedPhotos.length - 1}
                        aria-label="Move photo later"
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 disabled:opacity-30"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setReplacingId(photo.id);
                          replaceInputRef.current?.click();
                        }}
                        aria-label="Replace photograph"
                        className="inline-flex h-10 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs text-slate-200 transition hover:bg-white/10"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => removePhoto(photo.id)}
                        aria-label="Remove photograph"
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-rose-400/20 bg-rose-950/30 text-rose-200 transition hover:bg-rose-900/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Privacy Notice + Primary CTAs */}
        <div className="mt-8 flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-slate-400 sm:max-w-md">
            <strong className="text-slate-200">Privacy note:</strong> Photos are stored only inside this browser&apos;s local IndexedDB storage and rendered directly on your GPU. You can remove or clear them anytime.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            {uploadedPhotos.length === 0 && (
              <button
                type="button"
                onClick={enterUniverse}
                className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-100 transition hover:bg-white/10"
              >
                Continue without photos
              </button>
            )}
            <button
              type="button"
              onClick={enterUniverse}
              className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold text-slate-950 shadow-lg transition hover:scale-[1.02] active:scale-[0.98] ${
                isRithi
                  ? 'bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200'
                  : 'bg-gradient-to-r from-teal-300 via-sky-200 to-violet-300'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              {isModal
                ? 'Return to Universe'
                : uploadedPhotos.length > 0
                  ? `Enter ${isRithi ? "Rithi's" : "Krithi's"} Universe`
                  : `Enter ${isRithi ? "Rithi's" : "Krithi's"} Universe`}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
