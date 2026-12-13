import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary';
import { reportError } from './lib/errors';
import './index.css';

window.addEventListener('error', (e) => reportError(e.error ?? e.message, 'window.onerror'));
window.addEventListener('unhandledrejection', (e) => reportError(e.reason, 'unhandledrejection'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
