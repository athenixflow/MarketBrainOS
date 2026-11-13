
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import './index.css';
import App from './App';
import './i18n/loader';
import { setActiveLanguage } from './i18n/core';
import { URL_LANG } from './i18n/react';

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

// /de/… is German from the first paint: load its dictionary before rendering, so neither a visitor nor
// the prerender snapshot ever sees an English flash. A plain address is English and renders at once.
if (URL_LANG) setActiveLanguage(URL_LANG).finally(render);
else render();
