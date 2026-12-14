import React from 'react';
import ReactDOM from 'react-dom/client';
import '../styles/index.css';
import { AuthProvider } from '../core/auth';
import { isLocalTestHost } from '../core/env';
import { ScaleProvider } from '../core/scale';
import { WebApp } from './WebApp';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider storageKey="storemesh_web_token" defaultDeviceId={isLocalTestHost() ? 'LOCAL-WEB-01' : ''}>
      <ScaleProvider>
        <WebApp />
      </ScaleProvider>
    </AuthProvider>
  </React.StrictMode>,
);
