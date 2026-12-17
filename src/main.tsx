import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';
import { shouldShowInstallFirst } from './lib/platform.ts';
import { InstallFirstScreen } from './screens/InstallFirstScreen.tsx';

// Offline support: cache the app files; new versions install themselves.
registerSW({ immediate: true });

// In a Safari tab on iPhone the app isn't loaded at all (so nothing is saved there).
const App = lazy(() => import('./App.tsx'));
const installFirst = shouldShowInstallFirst();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {installFirst ? (
      <InstallFirstScreen />
    ) : (
      <Suspense fallback={null}>
        <App />
      </Suspense>
    )}
  </StrictMode>,
);
