import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/figtree';
import '@fontsource-variable/gabarito';
import './styles/tokens.css';
import './styles/base.css';
import './styles/controls.css';
import './styles/forms.css';
import './styles/overlays.css';
import './styles/dock.css';
import './styles/cards.css';
import './styles/home.css';
import './styles/calendar.css';
import './styles/focus.css';
import './styles/screens.css';
import { App } from './App.jsx';
import { StoreProvider } from './data/StoreContext.jsx';
import { ErrorBoundary } from './ui/ErrorBoundary.jsx';
import { UIProvider } from './ui/UIContext.jsx';

// Pide al navegador que no borre los datos si al móvil le falta espacio.
navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <StoreProvider>
        <UIProvider>
          <App />
        </UIProvider>
      </StoreProvider>
    </ErrorBoundary>
  </StrictMode>,
);
