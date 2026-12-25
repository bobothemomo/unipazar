import '@fontsource-variable/inter/index.css';
import './style.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { changeLang, enterDemo, getState } from './store';

const query = new URLSearchParams(location.search);
const lang = query.get('lang');
// The page that embeds the demo can choose the language.
if ((lang === 'tr' || lang === 'en') && getState().lang !== lang) changeLang(lang);
if (query.has('demo') && !getState().signedIn) enterDemo();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
