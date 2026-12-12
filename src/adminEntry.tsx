import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ExperienceProvider } from './state/useExperienceStore';
import { AdminPortal } from './components/admin/AdminPortal';
import './index.css';

createRoot(document.getElementById('admin-root')!).render(
  <StrictMode>
    <ExperienceProvider>
      <AdminPortal
        onExitToPublic={() => {
          window.location.href = './';
        }}
      />
    </ExperienceProvider>
  </StrictMode>,
);
