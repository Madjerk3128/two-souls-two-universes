import React, { Suspense, lazy } from 'react';
import { ExperienceProvider, useExperienceStore } from './state/useExperienceStore';
import { OpeningUniverse } from './components/opening/OpeningUniverse';
import { PhotoStudio } from './components/photo/PhotoStudio';

const UniverseExperience = lazy(() =>
  import('./components/universe/UniverseExperience').then((m) => ({
    default: m.UniverseExperience,
  })),
);

const Level07Memories = lazy(() =>
  import('./components/gallery/Level07Memories').then((m) => ({
    default: m.Level07Memories,
  })),
);

const StageFallback: React.FC = () => (
  <div className="flex h-[100dvh] w-full items-center justify-center bg-[#050711] text-slate-200">
    <div className="flex flex-col items-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-pink-300 border-t-transparent" />
      <span className="font-mono text-xs uppercase tracking-[0.2em]">Loading Universe...</span>
    </div>
  </div>
);

const ExperienceRouter: React.FC = () => {
  const { stage, openPhotoStudioModal, setOpenPhotoStudioModal } = useExperienceStore();

  return (
    <main className="min-h-[100dvh] w-full bg-[#050711]">
      {stage === 'opening' && <OpeningUniverse />}
      {stage === 'photo-studio' && <PhotoStudio />}
      {stage === 'universe' && (
        <Suspense fallback={<StageFallback />}>
          <UniverseExperience />
        </Suspense>
      )}
      {stage === 'level07' && (
        <Suspense fallback={<StageFallback />}>
          <Level07Memories />
        </Suspense>
      )}

      {openPhotoStudioModal && (
        <PhotoStudio isModal onClose={() => setOpenPhotoStudioModal(false)} />
      )}
    </main>
  );
};

export function App() {
  return (
    <ExperienceProvider>
      <ExperienceRouter />
    </ExperienceProvider>
  );
}

export default App;
