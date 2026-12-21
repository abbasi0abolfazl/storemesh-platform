import React from 'react';
import ReactDOM from 'react-dom/client';
import '../styles/index.css';
import { SenderApp } from './SenderApp';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SenderApp />
  </React.StrictMode>,
);
