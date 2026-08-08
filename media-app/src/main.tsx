import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { MediaProvider } from 'media-react';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MediaProvider cacheTtlMs={300000}>
      <App />
    </MediaProvider>
  </React.StrictMode>
);
