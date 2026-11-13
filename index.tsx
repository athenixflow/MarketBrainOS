
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import './index.css';
import App from './App';
import './i18n/loader';
import { setActiveLanguage } from './i18n/core';
import { readStoredLanguage } from './i18n/react';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const render = () => {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </React.StrictMode>
  );
};

// Start in the language this browser last used, so a German user does not see an English flash while
// the profile loads. English (the default) needs no dictionary and renders at once.
const stored = readStoredLanguage();
if (stored && stored !== 'en') setActiveLanguage(stored).finally(render);
else render();
