import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ExperienceProvider, useExperienceStore } from './state/useExperienceStore';
import { OpeningUniverse } from './components/opening/OpeningUniverse';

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

const AdminPortal = lazy(() =>
  import('./components/admin/AdminPortal').then((m) => ({
    default: m.AdminPortal,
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
  const { stage, selectUniverse, setStage } = useExperienceStore();
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => typeof window !== 'undefined' && window.location.hash.startsWith('#/admin'),
  );

  useEffect(() => {
    const syncHash = () => {
      const h = window.location.hash;
      if (h.startsWith('#/admin')) {
        setIsAdminRoute(true);
      } else {
        setIsAdminRoute(false);
        if (h === '#rithi') {
          selectUniverse('rithi');
          setStage('universe');
        } else if (h === '#krithi') {
          selectUniverse('krithi');
          setStage('universe');
        }
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [selectUniverse, setStage]);

  if (isAdminRoute) {
    return (
      <Suspense fallback={<StageFallback />}>
        <AdminPortal
          onExitToPublic={() => {
            window.location.hash = '';
            setIsAdminRoute(false);
          }}
        />
      </Suspense>
    );
  }

  return (
    <main className="min-h-[100dvh] w-full bg-[#050711]">
      {stage === 'opening' && <OpeningUniverse />}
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
