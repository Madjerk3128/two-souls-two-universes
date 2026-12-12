import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Cloud,
  ExternalLink,
  ImagePlus,
  Lock,
  LogOut,
  Music,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { PhotoItem, UniverseContent, UniverseId } from '../../types/experience';
import { useExperienceStore } from '../../state/useExperienceStore';
import {
  loginAdmin,
  logoutAdmin,
  saveUniverseToFirestore,
  subscribeAuth,
  uploadAudioToCloudinary,
  uploadImageToCloudinary,
} from '../../services/firebaseSync';
import { processPhotoLocally } from '../../utils/photoProcessor';

type StepKey = 'step1' | 'step2' | 'step3' | 'step4' | 'step5' | 'step6' | 'step7';

const STEP_LABELS: { key: StepKey; label: string; desc: string }[] = [
  { key: 'step1', label: 'Level 01 · Arrival', desc: 'First Hero Photo & Welcome Headline' },
  { key: 'step2', label: 'Level 02 · Memories', desc: 'Uploaded Memory Photos & Your Message' },
  { key: 'step3', label: 'Level 03 · 5 Keepsakes', desc: '5 Interactive 3D Object Birthday Notes' },
  { key: 'step4', label: 'Level 04 · Palace / Library', desc: 'Secret Alcove / Chapter & Photo' },
  { key: 'step5', label: 'Level 05 · Secret Reveal', desc: 'Treasure Chest / Wax-Sealed Letter' },
  { key: 'step6', label: 'Level 06 · Celebration', desc: 'Birthday Cake Plaque & Final Wish' },
  { key: 'step7', label: 'Level 07 · Gallery & Song', desc: 'Final Slideshow Photos & Dedicated Song' },
];

export const AdminPortal: React.FC<{ onExitToPublic?: () => void }> = ({ onExitToPublic }) => {
  const { contentByUniverse, setUniverseContent } = useExperienceStore();

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [localMode, setLocalMode] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Two completely separate tabs for Rithi & Krithi inside Admin Portal
  const [activeTab, setActiveTab] = useState<UniverseId>('rithi');
  const [activeStep, setActiveStep] = useState<StepKey>('step1');
  const [drafts, setDrafts] = useState<Record<UniverseId, UniverseContent>>(contentByUniverse);

  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const heroInputRef = useRef<HTMLInputElement>(null);
  const memInputRef = useRef<HTMLInputElement>(null);
  const level07InputRef = useRef<HTMLInputElement>(null);
  const palaceInputRef = useRef<HTMLInputElement>(null);
  const songInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDrafts(contentByUniverse);
  }, [contentByUniverse]);

  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3600);
  };

  const current = drafts[activeTab];
  const isRithi = activeTab === 'rithi';

  const patchCurrent = (updater: (prev: UniverseContent) => UniverseContent) => {
    setDrafts((prev) => {
      const updated = updater(prev[activeTab]);
      setUniverseContent(activeTab, updated);
      return { ...prev, [activeTab]: updated };
    });
  };

  const uploadSinglePhoto = async (file: File, caption = ''): Promise<PhotoItem> => {
    try {
      return await uploadImageToCloudinary(file, caption || 'A special moment held in time.');
    } catch {
      // Fallback to crisp local processing if offline / Cloudinary unreachable
      return await processPhotoLocally(file, 0);
    }
  };

  const handleHeroUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setBusyMsg('Uploading Level 01 Hero Photo to cloud...');
    try {
      const item = await uploadSinglePhoto(file, 'Opening Hero Memory');
      patchCurrent((p) => ({ ...p, heroPhoto: item }));
      showToast('Level 01 Hero Photo updated!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleMultiUpload = async (
    files: FileList | null,
    targetField: 'memoryPhotos' | 'level07Photos',
  ) => {
    if (!files || files.length === 0) return;
    setBusyMsg(`Uploading ${files.length} photo(s)...`);
    try {
      const items: PhotoItem[] = [];
      for (let i = 0; i < files.length; i++) {
        items.push(await uploadSinglePhoto(files[i], 'Some moments become memories forever.'));
      }
      patchCurrent((p) => ({
        ...p,
        [targetField]: [...p[targetField], ...items],
      }));
      showToast(`Added ${items.length} photo(s) to ${targetField === 'memoryPhotos' ? 'Level 02' : 'Level 07'}!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload error');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleSongUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setBusyMsg(`Uploading ${isRithi ? "Rithi's" : "Krithi's"} Level 07 song...`);
    try {
      const { url, name } = await uploadAudioToCloudinary(file);
      patchCurrent((p) => ({
        ...p,
        level07SongUrl: url,
        level07SongTitle: name.replace(/\.[^.]+$/, ''),
      }));
      showToast(`Uploaded ${isRithi ? "Rithi's" : "Krithi's"} Level 07 song!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Audio upload failed (paste a direct MP3 URL or verify connection)');
    } finally {
      setBusyMsg(null);
    }
  };

  const handlePublish = async () => {
    setBusyMsg(`Saving & publishing ${isRithi ? "Rithi's" : "Krithi's"} universe live...`);
    try {
      setUniverseContent(activeTab, current);
      if (user) {
        await saveUniverseToFirestore(activeTab, current);
        showToast(`Published ${isRithi ? "Rithi's" : "Krithi's"} updates live to Firebase!`);
      } else {
        showToast(`Saved ${isRithi ? "Rithi's" : "Krithi's"} updates locally (sign in with Firebase to sync globally)!`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save to Firestore');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await loginAdmin(email.trim(), password);
      showToast('Welcome to Two Souls Creator Studio!');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid credentials');
    }
  };

  const moveItem = (
    field: 'memoryPhotos' | 'level07Photos',
    index: number,
    dir: -1 | 1,
  ) => {
    patchCurrent((p) => {
      const list = [...p[field]];
      const target = index + dir;
      if (target < 0 || target >= list.length) return p;
      const [item] = list.splice(index, 1);
      list.splice(target, 0, item);
      return { ...p, [field]: list };
    });
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#090612] text-slate-200">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-pink-400 border-t-transparent" />
          <p className="font-mono text-xs uppercase tracking-[0.2em]">Verifying Creator Session...</p>
        </div>
      </div>
    );
  }

  if (!user && !localMode) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#090612] px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-pink-300/20 bg-[#140b1f] p-7 shadow-2xl">
          <div className="mb-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-pink-300">
              <Lock className="h-3.5 w-3.5" />
              Creator Admin Studio
            </span>
            {onExitToPublic && (
              <button
                type="button"
                onClick={onExitToPublic}
                className="text-xs text-slate-400 hover:text-white"
              >
                Public Site ↗
              </button>
            )}
          </div>

          <h1 className="font-display text-3xl font-semibold text-white">
            Two Souls, Two Universes
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            Sign in with your Secret Garden Firebase admin account to upload photos, type messages, and set Level 7 songs live across all devices.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-pink-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-pink-400 focus:outline-none"
              />
            </div>

            {authError && (
              <p className="rounded-xl border border-rose-400/30 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-full bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200 text-sm font-semibold text-slate-950 transition hover:scale-[1.01]"
            >
              Sign In to Admin Studio
            </button>
          </form>

          <div className="mt-5 border-t border-white/10 pt-4 text-center">
            <button
              type="button"
              onClick={() => setLocalMode(true)}
              className="text-xs text-slate-300 underline underline-offset-4 hover:text-white"
            >
              Or edit in Local Preview Mode (same browser only)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const publicUrl = `${window.location.origin}${window.location.pathname.replace(/admin\.html$/, '')}`;

  return (
    <div className="min-h-[100dvh] bg-[#080612] text-slate-100">
      {/* Hidden File Inputs */}
      <input
        ref={heroInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          void handleHeroUpload(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={memInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          void handleMultiUpload(e.target.files, 'memoryPhotos');
          e.target.value = '';
        }}
      />
      <input
        ref={level07InputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          void handleMultiUpload(e.target.files, 'level07Photos');
          e.target.value = '';
        }}
      />
      <input
        ref={palaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file) {
            setBusyMsg('Uploading photo...');
            try {
              const item = await uploadSinglePhoto(file, 'Secret Chapter Memory');
              patchCurrent((p) => ({ ...p, palacePhoto: item }));
              showToast('Level 04 Photo updated!');
            } finally {
              setBusyMsg(null);
            }
          }
          e.target.value = '';
        }}
      />
      <input
        ref={songInputRef}
        type="file"
        accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/aac,.mp3,.wav,.m4a,.ogg"
        className="hidden"
        onChange={(e) => {
          void handleSongUpload(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0d0818]/90 px-4 py-3 backdrop-blur-xl sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {onExitToPublic && (
              <button
                type="button"
                onClick={onExitToPublic}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 text-xs text-slate-200 hover:bg-white/10"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Public View
              </button>
            )}
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">
                Two Souls · Admin Studio
              </h1>
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                {user ? `Live Firebase Sync (${user.email})` : 'Local Preview Sync Mode'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`${publicUrl}#${activeTab}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-medium text-white hover:bg-white/10"
            >
              Preview {isRithi ? 'Rithi' : 'Krithi'} Live
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={handlePublish}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 text-xs font-semibold text-slate-950 shadow-lg transition hover:scale-[1.02] ${
                isRithi
                  ? 'bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200'
                  : 'bg-gradient-to-r from-teal-300 via-sky-200 to-violet-300'
              }`}
            >
              <Save className="h-4 w-4" />
              Save &amp; Publish {isRithi ? 'Rithi' : 'Krithi'}
            </button>

            {user && (
              <button
                type="button"
                onClick={() => void logoutAdmin()}
                aria-label="Log out"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Separate Tabs: RITHI ✨ | KRITHI 🌸 */}
        <div className="mx-auto mt-4 flex max-w-6xl gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('rithi')}
            className={`flex-1 rounded-2xl border px-4 py-3 text-sm font-semibold transition sm:flex-none sm:px-8 ${
              activeTab === 'rithi'
                ? 'border-pink-400/60 bg-pink-500/20 text-pink-100 shadow-[0_0_24px_rgba(244,114,182,0.2)]'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
            }`}
          >
            RITHI ✨ Tab
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('krithi')}
            className={`flex-1 rounded-2xl border px-4 py-3 text-sm font-semibold transition sm:flex-none sm:px-8 ${
              activeTab === 'krithi'
                ? 'border-teal-400/60 bg-teal-500/20 text-teal-100 shadow-[0_0_24px_rgba(45,212,191,0.2)]'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
            }`}
          >
            KRITHI 🌸 Tab
          </button>
        </div>
      </header>

      {/* Main Editor Body */}
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[260px_1fr]">
        {/* Left Step Selector */}
        <aside className="flex flex-row gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
          {STEP_LABELS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setActiveStep(s.key)}
              className={`shrink-0 rounded-2xl border px-4 py-3 text-left transition ${
                activeStep === s.key
                  ? isRithi
                    ? 'border-pink-300/50 bg-pink-500/15 text-white'
                    : 'border-teal-300/50 bg-teal-500/15 text-white'
                  : 'border-white/10 bg-white/[0.02] text-slate-400 hover:bg-white/[0.05]'
              }`}
            >
              <div className="text-xs font-semibold">{s.label}</div>
              <div className="mt-0.5 hidden text-[11px] text-slate-400 lg:block">{s.desc}</div>
            </button>
          ))}
        </aside>

        {/* Active Step Form */}
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          {activeStep === 'step1' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Step 1 — Level 01 Opening &amp; First Photo ({isRithi ? 'Rithi' : 'Krithi'})
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  This first photograph &amp; welcome message appear immediately when {isRithi ? 'Rithi' : 'Krithi'} opens her universe on Level 01.
                </p>
              </div>

              {/* Hero Photo Upload Card */}
              <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm font-medium text-white">Level 01 First Hero Photo</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => heroInputRef.current?.click()}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white px-4 text-xs font-semibold text-slate-950"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {current.heroPhoto ? 'Replace Photo' : 'Upload First Photo'}
                    </button>
                    {current.heroPhoto && (
                      <button
                        type="button"
                        onClick={() => patchCurrent((p) => ({ ...p, heroPhoto: null }))}
                        className="inline-flex h-10 items-center gap-1 rounded-full border border-rose-400/30 bg-rose-950/30 px-3 text-xs text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {current.heroPhoto ? (
                  <div className="mt-4 flex flex-col items-center gap-3 rounded-xl bg-black/50 p-4 sm:flex-row">
                    <img
                      src={current.heroPhoto.dataUrl}
                      alt="Hero memory preview"
                      className="max-h-52 max-w-xs rounded-lg object-contain"
                    />
                    <div className="flex-1 text-xs text-slate-300">
                      <p className="font-medium text-white">Displayed on Level 01 3D Pedestal</p>
                      <input
                        type="text"
                        value={current.heroPhoto.caption}
                        onChange={(e) =>
                          patchCurrent((p) =>
                            p.heroPhoto
                              ? { ...p, heroPhoto: { ...p.heroPhoto, caption: e.target.value } }
                              : p,
                          )
                        }
                        placeholder="Caption for first photo..."
                        className="mt-2 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-400">
                    No first hero photo uploaded yet — click Upload First Photo above.
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-slate-300">Opening Headline</span>
                  <input
                    type="text"
                    value={current.openingHeadline}
                    onChange={(e) =>
                      patchCurrent((p) => ({ ...p, openingHeadline: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-300">Arrival Sub-message</span>
                  <input
                    type="text"
                    value={current.openingSubtext}
                    onChange={(e) =>
                      patchCurrent((p) => ({ ...p, openingSubtext: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white"
                  />
                </label>
              </div>
            </div>
          )}

          {activeStep === 'step2' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-white">
                    Step 2 — Level 02 Memories &amp; Message
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Upload the photos and custom message that appear in Level 02&apos;s 3D floating frames &amp; rotating memory cube.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => memInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-slate-950"
                >
                  <ImagePlus className="h-4 w-4" />
                  Add Level 02 Photos
                </button>
              </div>

              <div className="grid gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-slate-300">Level 02 Section Title</span>
                  <input
                    type="text"
                    value={current.level02Title}
                    onChange={(e) => patchCurrent((p) => ({ ...p, level02Title: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-300">
                    Level 02 Custom Message (Shown in Level 02 — Read-Only for {isRithi ? 'Rithi' : 'Krithi'})
                  </span>
                  <textarea
                    rows={3}
                    value={current.level02Message}
                    onChange={(e) => patchCurrent((p) => ({ ...p, level02Message: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 p-3 text-sm text-white"
                  />
                </label>
              </div>

              <PhotoListEditor
                photos={current.memoryPhotos}
                onReorder={(idx, dir) => moveItem('memoryPhotos', idx, dir)}
                onCaptionChange={(id, caption) =>
                  patchCurrent((p) => ({
                    ...p,
                    memoryPhotos: p.memoryPhotos.map((m) => (m.id === id ? { ...m, caption } : m)),
                  }))
                }
                onReplace={async (id, file) => {
                  setBusyMsg('Replacing photo...');
                  try {
                    const replacement = await uploadSinglePhoto(file);
                    patchCurrent((p) => ({
                      ...p,
                      memoryPhotos: p.memoryPhotos.map((m) =>
                        m.id === id ? { ...replacement, caption: m.caption } : m,
                      ),
                    }));
                  } finally {
                    setBusyMsg(null);
                  }
                }}
                onRemove={(id) =>
                  patchCurrent((p) => ({
                    ...p,
                    memoryPhotos: p.memoryPhotos.filter((m) => m.id !== id),
                  }))
                }
              />
            </div>
          )}

          {activeStep === 'step3' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Step 3 — Level 03 Five Interactive 3D Keepsakes
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Personalize each of the 5 glowing 3D objects {isRithi ? 'Rithi' : 'Krithi'} taps in Level 03.
                </p>
              </div>

              {current.artifacts.map((art, idx) => (
                <div key={art.id} className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={art.title}
                      onChange={(e) =>
                        patchCurrent((p) => ({
                          ...p,
                          artifacts: p.artifacts.map((a, i) =>
                            i === idx ? { ...a, title: e.target.value } : a,
                          ),
                        }))
                      }
                      className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm font-medium text-white"
                    />
                    <input
                      type="text"
                      value={art.subtitle}
                      onChange={(e) =>
                        patchCurrent((p) => ({
                          ...p,
                          artifacts: p.artifacts.map((a, i) =>
                            i === idx ? { ...a, subtitle: e.target.value } : a,
                          ),
                        }))
                      }
                      className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-slate-300"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={art.message}
                    onChange={(e) =>
                      patchCurrent((p) => ({
                        ...p,
                        artifacts: p.artifacts.map((a, i) =>
                          i === idx ? { ...a, message: e.target.value } : a,
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-white/15 bg-black/40 p-2.5 text-sm text-white"
                  />
                </div>
              ))}
            </div>
          )}

          {activeStep === 'step4' && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-semibold text-white">
                Step 4 — Level 04 {isRithi ? 'Memory Palace' : 'Secret Library'}
              </h2>
              <label className="block">
                <span className="text-xs font-medium text-slate-300">
                  Secret {isRithi ? 'Palace Door' : 'Library Book'} Reveal Message
                </span>
                <textarea
                  rows={4}
                  value={current.palaceOrLibrarySecret}
                  onChange={(e) =>
                    patchCurrent((p) => ({ ...p, palaceOrLibrarySecret: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 p-3 text-sm text-white"
                />
              </label>

              <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-200">
                    Optional Level 04 Featured Photo
                  </span>
                  <button
                    type="button"
                    onClick={() => palaceInputRef.current?.click()}
                    className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-slate-950"
                  >
                    {current.palacePhoto ? 'Change Photo' : 'Upload Photo'}
                  </button>
                </div>
                {current.palacePhoto && (
                  <div className="mt-3 flex items-center gap-3">
                    <img
                      src={current.palacePhoto.dataUrl}
                      alt="Level 04 memory"
                      className="h-24 rounded-lg object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => patchCurrent((p) => ({ ...p, palacePhoto: null }))}
                      className="text-xs text-rose-300 underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeStep === 'step5' && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-semibold text-white">
                Step 5 — Level 05 {isRithi ? 'Secret Treasure Chest' : 'Hidden Room Letter'}
              </h2>
              <label className="block">
                <span className="text-xs font-medium text-slate-300">
                  Special Birthday Surprise Message
                </span>
                <textarea
                  rows={5}
                  value={current.treasureOrHiddenLetter}
                  onChange={(e) =>
                    patchCurrent((p) => ({ ...p, treasureOrHiddenLetter: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 p-3 text-sm text-white"
                />
              </label>
            </div>
          )}

          {activeStep === 'step6' && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-semibold text-white">
                Step 6 — Level 06 Grand Celebration
              </h2>
              <label className="block">
                <span className="text-xs font-medium text-slate-300">Celebration Headline</span>
                <input
                  type="text"
                  value={current.celebrationHeadline}
                  onChange={(e) =>
                    patchCurrent((p) => ({ ...p, celebrationHeadline: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-300">Birthday Wish Subtitle</span>
                <textarea
                  rows={3}
                  value={current.celebrationSubtext}
                  onChange={(e) =>
                    patchCurrent((p) => ({ ...p, celebrationSubtext: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 p-3 text-sm text-white"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-300">3D Cake Fondant Plaque Text</span>
                <input
                  type="text"
                  value={current.cakePlaque}
                  onChange={(e) => patchCurrent((p) => ({ ...p, cakePlaque: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white"
                />
              </label>
            </div>
          )}

          {activeStep === 'step7' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Step 7 — Level 07 Memories &amp; Dedicated Song ({isRithi ? 'Rithi' : 'Krithi'})
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Upload a unique song specifically for {isRithi ? "Rithi's" : "Krithi's"} Level 07 gallery &amp; slideshow, plus extra final gallery photographs.
                </p>
              </div>

              {/* Dedicated Song Uploader */}
              <div className="rounded-2xl border border-amber-300/25 bg-amber-950/15 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Music className="h-5 w-5 text-amber-300" />
                    <span className="text-sm font-semibold text-white">
                      Level 07 Dedicated Song ({isRithi ? 'Rithi' : 'Krithi'})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => songInputRef.current?.click()}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-amber-300 px-5 text-xs font-semibold text-slate-950"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload MP3 / Audio Song
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs text-slate-300">Song Title (shown subtly in Level 07)</span>
                    <input
                      type="text"
                      value={current.level07SongTitle}
                      onChange={(e) =>
                        patchCurrent((p) => ({ ...p, level07SongTitle: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-300">Audio URL (auto-filled after upload)</span>
                    <input
                      type="url"
                      value={current.level07SongUrl}
                      onChange={(e) =>
                        patchCurrent((p) => ({ ...p, level07SongUrl: e.target.value }))
                      }
                      placeholder="https://res.cloudinary.com/..."
                      className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs text-slate-300">Start At (seconds, 0 = beginning)</span>
                    <input
                      type="number"
                      min={0}
                      value={current.level07SongStartSec}
                      onChange={(e) =>
                        patchCurrent((p) => ({
                          ...p,
                          level07SongStartSec: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-300">Loop End At (seconds, 0 = full track)</span>
                    <input
                      type="number"
                      min={0}
                      value={current.level07SongEndSec}
                      onChange={(e) =>
                        patchCurrent((p) => ({
                          ...p,
                          level07SongEndSec: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                    />
                  </label>
                </div>

                {current.level07SongUrl && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <audio controls src={current.level07SongUrl} className="h-10 flex-1 min-w-[220px]" />
                    <button
                      type="button"
                      onClick={() => patchCurrent((p) => ({ ...p, level07SongUrl: '' }))}
                      className="text-xs text-rose-300 underline"
                    >
                      Remove Song
                    </button>
                  </div>
                )}
              </div>

              {/* Level 07 Extra Gallery Photos */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Level 07 Gallery &amp; Slideshow Photos
                  </h3>
                  <p className="text-xs text-slate-400">
                    All Step 1 &amp; Step 2 photos automatically join Level 07, plus any extra photos you add here.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => level07InputRef.current?.click()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-slate-950"
                >
                  <ImagePlus className="h-4 w-4" />
                  Add Level 07 Photos
                </button>
              </div>

              <PhotoListEditor
                photos={current.level07Photos}
                onReorder={(idx, dir) => moveItem('level07Photos', idx, dir)}
                onCaptionChange={(id, caption) =>
                  patchCurrent((p) => ({
                    ...p,
                    level07Photos: p.level07Photos.map((m) =>
                      m.id === id ? { ...m, caption } : m,
                    ),
                  }))
                }
                onReplace={async (id, file) => {
                  setBusyMsg('Replacing photo...');
                  try {
                    const replacement = await uploadSinglePhoto(file);
                    patchCurrent((p) => ({
                      ...p,
                      level07Photos: p.level07Photos.map((m) =>
                        m.id === id ? { ...replacement, caption: m.caption } : m,
                      ),
                    }));
                  } finally {
                    setBusyMsg(null);
                  }
                }}
                onRemove={(id) =>
                  patchCurrent((p) => ({
                    ...p,
                    level07Photos: p.level07Photos.filter((m) => m.id !== id),
                  }))
                }
              />

              <div className="grid gap-3 pt-2">
                <label className="block">
                  <span className="text-xs text-slate-300">Heart Finale Top Line</span>
                  <input
                    type="text"
                    value={current.level07ClosingLine1}
                    onChange={(e) =>
                      patchCurrent((p) => ({ ...p, level07ClosingLine1: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-300">Heart Finale Main Message</span>
                  <input
                    type="text"
                    value={current.level07ClosingLine2}
                    onChange={(e) =>
                      patchCurrent((p) => ({ ...p, level07ClosingLine2: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-300">Closing Signoff</span>
                  <input
                    type="text"
                    value={current.level07ClosingSignoff}
                    onChange={(e) =>
                      patchCurrent((p) => ({ ...p, level07ClosingSignoff: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </label>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Busy / Toast Notifications */}
      {(busyMsg || toast) && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full border border-white/15 bg-[#120b1c]/95 px-5 py-3 text-xs font-medium text-white shadow-2xl backdrop-blur-xl">
          {busyMsg ? (
            <>
              <Sparkles className="h-4 w-4 animate-spin text-pink-300" />
              <span>{busyMsg}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>{toast}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

interface PhotoListEditorProps {
  photos: PhotoItem[];
  onReorder: (index: number, dir: -1 | 1) => void;
  onCaptionChange: (id: string, caption: string) => void;
  onReplace: (id: string, file: File) => void;
  onRemove: (id: string) => void;
}

const PhotoListEditor: React.FC<PhotoListEditorProps> = ({
  photos,
  onReorder,
  onCaptionChange,
  onReplace,
  onRemove,
}) => {
  const replaceRef = useRef<HTMLInputElement>(null);
  const [targetId, setTargetId] = useState<string | null>(null);

  if (photos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-6 text-center text-xs text-slate-400">
        No photographs uploaded for this section yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <input
        ref={replaceRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && targetId) onReplace(targetId, f);
          e.target.value = '';
          setTargetId(null);
        }}
      />

      {photos.map((photo, idx) => (
        <div
          key={photo.id}
          className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-black/35 p-3 sm:flex-row sm:items-center"
        >
          <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black/60 sm:w-32">
            <img
              src={photo.dataUrl}
              alt={photo.caption}
              className="max-h-full max-w-full object-contain"
            />
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Photo #{idx + 1}</span>
              <span>{photo.width} × {photo.height}</span>
            </div>
            <input
              type="text"
              value={photo.caption}
              onChange={(e) => onCaptionChange(photo.id, e.target.value)}
              placeholder="Write a heartfelt caption..."
              className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onReorder(idx, -1)}
              aria-label="Move photo up"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={idx === photos.length - 1}
              onClick={() => onReorder(idx, 1)}
              aria-label="Move photo down"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 disabled:opacity-30"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetId(photo.id);
                replaceRef.current?.click();
              }}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 text-xs text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Replace
            </button>
            <button
              type="button"
              onClick={() => onRemove(photo.id)}
              aria-label="Remove photo"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-rose-400/20 bg-rose-950/30 text-rose-200"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
