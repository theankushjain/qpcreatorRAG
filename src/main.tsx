import { StrictMode } from 'react';
import { logSEOStatus } from './utils/seoConfig';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initAnalytics } from './utils/analytics';

// Unregister service worker to prevent ad script blocking
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => {
    for (const registration of registrations) {
      registration.unregister();
    }
  });
}

// Hide initial loader when React is ready
const hideInitialLoader = () => {
  const loader = document.getElementById('initial-loader');
  if (loader) {
    loader.classList.add('hide');
    setTimeout(() => loader.remove(), 300);
  }
};

import { HelmetProvider } from 'react-helmet-async';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>
);

// Hide loader after render
hideInitialLoader();
logSEOStatus('SEO enabled');

// Initialize Google Analytics (deferred to not block rendering)
setTimeout(() => {
  initAnalytics();
}, 1000);

